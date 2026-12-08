import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import ApiError from '../utils/ApiError.js';

const message = 'Nếu tài khoản hợp lệ, mã khôi phục đã được gửi đến email. Mã có hiệu lực trong 15 phút.';
const invalidToken = () => new ApiError(400, 'Mã khôi phục không hợp lệ hoặc đã hết hạn.', [], 'INVALID_RESET_TOKEN');
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');

export function createPasswordRecoveryService(db, mail) {
  return {
    async requestReset({ email }) {
      if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        throw new ApiError(400, 'Vui lòng nhập địa chỉ email hợp lệ.', [], 'INVALID_EMAIL');
      }
      if (mail.isConfigured && !mail.isConfigured()) {
        throw new ApiError(503, 'Dịch vụ email chưa sẵn sàng. Vui lòng thử lại sau.', [], 'EMAIL_UNAVAILABLE');
      }
      const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
      if (user?.emailVerified && user.status === 'ACTIVE') {
        const token = crypto.randomBytes(32).toString('hex');
        const data = { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 15 * 60 * 1000) };
        await db.passwordReset.upsert({ where: { userId: user.id }, create: data, update: data });
        try {
          await mail.sendPasswordResetEmail({ to: user.email, token });
        } catch {
          await db.passwordReset.deleteMany({ where: { userId: user.id, tokenHash: data.tokenHash } });
          // Keep account existence private even when delivery fails for one mailbox.
        }
      }
      return { message };
    },
    async resetPassword({ token, password }) {
      if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password, 'utf8') > 72) {
        throw new ApiError(400, 'Mật khẩu phải có ít nhất 6 ký tự và không quá 72 byte.', [], 'WEAK_PASSWORD');
      }
      if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw invalidToken();
      const tokenHash = hashToken(token);
      const passwordHash = await bcrypt.hash(password, 12);
      await db.$transaction(async tx => {
        const reset = await tx.passwordReset.findUnique({ where: { tokenHash }, include: { user: true } });
        if (!reset || reset.expiresAt <= new Date() || !reset.user.emailVerified || reset.user.status !== 'ACTIVE') throw invalidToken();
        const consumed = await tx.passwordReset.deleteMany({ where: { userId: reset.userId, tokenHash, expiresAt: { gt: new Date() } } });
        if (consumed.count !== 1) throw invalidToken();
        await tx.user.update({ where: { id: reset.userId }, data: { password: passwordHash } });
        await tx.userSession.deleteMany({ where: { userId: reset.userId } });
      });
      return { message: 'Đã đặt lại mật khẩu. Vui lòng đăng nhập bằng mật khẩu mới.' };
    },
  };
}

async function runtimeService() {
  const [{ prisma }, { mailService }] = await Promise.all([import('../config/DB.js'), import('./mail.service.js')]);
  return createPasswordRecoveryService(prisma, mailService);
}
export const passwordRecoveryService = {
  requestReset: async payload => (await runtimeService()).requestReset(payload),
  resetPassword: async payload => (await runtimeService()).resetPassword(payload),
};
export const requestPasswordReset = email => passwordRecoveryService.requestReset({ email });
