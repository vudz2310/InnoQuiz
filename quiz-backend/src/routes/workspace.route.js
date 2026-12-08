import express from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { prisma } from '../config/DB.js';
import ApiError from '../utils/ApiError.js';
import { workspaceService as service } from '../services/workspace.service.js';
import { requestPasswordReset } from '../services/passwordRecovery.service.js';
import rateLimit from 'express-rate-limit';
export const workspaceRoute = express.Router();
workspaceRoute.use(authMiddleware.authenticationUser, async (req, res, next) => {
    try {
        const actor = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, email: true, role: true, status: true } });
        if (!actor || actor.status !== 'ACTIVE' || !['ADMIN', 'TEACHER'].includes(actor.role))
            throw new ApiError(403, 'Tài khoản không có quyền truy cập.');
        req.user = actor;
        next();
    }
    catch (e) {
        next(e);
    }
});
const meta = req => ({ ip: req.ip, userAgent: req.get('user-agent') });
const run = fn => async (req, res, next) => { try {
    res.json({ success: true, data: await fn(req) });
}
catch (e) {
    if (e.code === 'P2002')
        return next(new ApiError(409, 'Mã đã tồn tại.'));
    if (e.code === 'P2025')
        return next(new ApiError(404, 'Không tìm thấy dữ liệu.'));
    next(e);
} };
workspaceRoute.get('/faculties', run(r => service.faculties(r.user, r.query)));
workspaceRoute.get('/major-options', run(r => service.majorOptions(r.user)));
workspaceRoute.post('/faculties', run(r => service.saveFaculty(r.user, null, r.body, meta(r))));
workspaceRoute.put('/faculties/:id', run(r => service.saveFaculty(r.user, r.params.id, r.body, meta(r))));
workspaceRoute.delete('/faculties/:id', run(r => service.deleteFaculty(r.user, r.params.id, meta(r))));
workspaceRoute.get('/users', run(r => service.users(r.user, r.query)));
workspaceRoute.patch('/users/:id', run(r => service.updateUser(r.user, r.params.id, r.body, meta(r))));
workspaceRoute.post('/users/:id/reset-email', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), run(async (r) => {
    if (r.user.role !== 'ADMIN')
        throw new ApiError(403, 'Chỉ quản trị viên được thực hiện.');
    const target = await prisma.user.findUnique({ where: { id: r.params.id }, select: { email: true } });
    if (!target)
        throw new ApiError(404, 'Không tìm thấy tài khoản.');
    const result = await requestPasswordReset(target.email);
    await prisma.adminAuditLog.create({ data: { adminId: r.user.id, adminEmail: r.user.email, action: 'ACCOUNT_RESET_EMAIL', targetType: 'User', targetId: r.params.id, ipAddress: r.ip || 'unknown', userAgent: r.get('user-agent') || null } });
    return result;
}));
workspaceRoute.get('/questions', run(r => service.questions(r.user, r.query)));
workspaceRoute.patch('/questions/:id', run(r => service.editQuestion(r.user, r.params.id, r.body, meta(r))));
workspaceRoute.delete('/questions/:id', run(r => service.deleteQuestion(r.user, r.params.id, meta(r))));
workspaceRoute.get('/practice-bank', run(r => service.quizzes(r.user, r.query)));
workspaceRoute.get('/subjects', run(r => service.subjects(r.user, r.query)));
workspaceRoute.get('/submissions', run(r => service.submissions(r.user, r.query)));
workspaceRoute.get('/submissions/:id', run(r => service.submission(r.user, r.params.id)));
workspaceRoute.patch('/submissions/:id/review', run(r => service.review(r.user, r.params.id, r.body, meta(r))));
workspaceRoute.get('/analytics', run(r => service.analytics(r.user, r.query)));
workspaceRoute.get('/reports/export', async (req, res, next) => { try {
    res.type('text/csv; charset=utf-8').attachment('quiz-results.csv').send(await service.exportReport(req.user, req.query));
}
catch (e) {
    next(e);
} });
