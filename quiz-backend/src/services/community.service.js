import { prisma } from '../config/DB.js';
import ApiError from '../utils/ApiError.js';

const statuses = ['PROPOSED', 'PLANNED', 'IN_PROGRESS', 'DONE', 'DECLINED'];
function text(value, label, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max)
    throw new ApiError(400, `${label} không hợp lệ (tối đa ${max} ký tự)`);
  return value.trim();
}
function paging(query = {}) {
  const page = Number(query.page ?? 1), limit = Number(query.limit ?? 20);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50)
    throw new ApiError(400, 'Phân trang không hợp lệ');
  return { page, limit, skip: (page - 1) * limit };
}
export function createCommunityService(db = prisma) {
  async function admin(userId) {
    const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (user?.role !== 'ADMIN') throw new ApiError(403, 'Chỉ quản trị viên được phép thực hiện');
  }
  async function visibleQuizzes(userId) {
    const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, majorId: true } });
    if (!user) throw new ApiError(401, 'Vui lòng đăng nhập');
    return { status: 'PUBLISHED', ...(!['ADMIN', 'TEACHER'].includes(user.role) && { OR: [
      { majorScope: 'ALL_MAJORS' }, { authorId: userId },
      ...(user.majorId ? [{ quizMajors: { some: { majorId: user.majorId } } }] : []),
    ] }) };
  }
  return {
    async favorites(userId, query) {
      const { page, limit, skip } = paging(query);
      const where = { userId, quiz: await visibleQuizzes(userId) };
      const [rows, total] = await Promise.all([
        db.favorite.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, select: { quiz: { select: {
          id: true, title: true, description: true, coverUrl: true, status: true, timeLimit: true, createdAt: true,
          category: { select: { id: true, name: true, slug: true } }, author: { select: { id: true, name: true, avatar: true } },
          _count: { select: { questions: true, attempts: true } },
        } } } }), db.favorite.count({ where }),
      ]);
      return { items: rows.map(row => row.quiz), total, page, limit };
    },
    async favoriteIds(userId) {
      return (await db.favorite.findMany({ where: { userId, quiz: await visibleQuizzes(userId) }, select: { quizId: true } })).map(row => row.quizId);
    },
    async favorite(userId, quizId, enabled) {
      if (enabled) {
        const quiz = await db.quiz.findFirst({ where: { id: quizId, ...await visibleQuizzes(userId) }, select: { id: true } });
        if (!quiz) throw new ApiError(404, 'Không tìm thấy đề thi có thể truy cập');
        await db.favorite.createMany({ data: { userId, quizId }, skipDuplicates: true });
      } else await db.favorite.deleteMany({ where: { userId, quizId } });
      return { favorited: enabled };
    },
    async features(userId, query = {}) {
      const { page, limit, skip } = paging(query);
      if (query.status && !statuses.includes(query.status)) throw new ApiError(400, 'Trạng thái không hợp lệ');
      const where = query.status ? { status: query.status } : {};
      const [rows, total] = await Promise.all([db.featureRequest.findMany({ where, skip, take: limit,
        orderBy: [{ votes: { _count: 'desc' } }, { createdAt: 'desc' }],
        select: { id: true, title: true, description: true, status: true, createdAt: true,
          _count: { select: { votes: true } }, votes: { where: { userId: userId || '__anonymous__' }, select: { id: true } } },
      }), db.featureRequest.count({ where })]);
      return { items: rows.map(({ _count, votes, ...row }) => ({ ...row, votes: _count.votes, voted: votes.length > 0 })), total, page, limit };
    },
    async createFeature(userId, body = {}) {
      return db.featureRequest.create({ data: { userId, title: text(body.title, 'Tiêu đề', 160), description: text(body.description, 'Mô tả', 4000) } });
    },
    async vote(userId, featureRequestId, enabled) {
      if (!await db.featureRequest.findUnique({ where: { id: featureRequestId }, select: { id: true } })) throw new ApiError(404, 'Không tìm thấy đề xuất');
      // The unique constraint and skipDuplicates make concurrent repeated votes idempotent.
      if (enabled) await db.featureVote.createMany({ data: { userId, featureRequestId }, skipDuplicates: true });
      else await db.featureVote.deleteMany({ where: { userId, featureRequestId } });
      return { voted: enabled, votes: await db.featureVote.count({ where: { featureRequestId } }) };
    },
    async setFeatureStatus(userId, id, status) {
      await admin(userId);
      if (!statuses.includes(status)) throw new ApiError(400, 'Trạng thái không hợp lệ');
      if (!await db.featureRequest.findUnique({ where: { id }, select: { id: true } })) throw new ApiError(404, 'Không tìm thấy đề xuất');
      return db.featureRequest.update({ where: { id }, data: { status } });
    },
    async contact(body = {}) {
      const data = { fullName: text(body.fullName, 'Họ tên', 120), phone: text(body.phone, 'Số điện thoại', 30),
        subject: text(body.course, 'Chủ đề', 160), message: text(body.note, 'Nội dung', 4000) };
      if (!/^[+\d\s().-]{8,30}$/.test(data.phone)) throw new ApiError(400, 'Số điện thoại không hợp lệ');
      return db.supportMessage.create({ data });
    },
    async supportMessages(userId, query) {
      await admin(userId);
      const { page, limit, skip } = paging(query);
      const [items, total] = await Promise.all([db.supportMessage.findMany({ skip, take: limit, orderBy: { createdAt: 'desc' } }), db.supportMessage.count()]);
      return { items, total, page, limit };
    },
    async resolveSupport(userId, id, resolved) {
      await admin(userId);
      if (typeof resolved !== 'boolean') throw new ApiError(400, 'Trạng thái không hợp lệ');
      if (!await db.supportMessage.findUnique({ where: { id }, select: { id: true } })) throw new ApiError(404, 'Không tìm thấy tin nhắn');
      return db.supportMessage.update({ where: { id }, data: { resolved } });
    },
  };
}
export const communityService = createCommunityService();
