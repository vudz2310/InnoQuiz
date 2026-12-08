import bcrypt from 'bcrypt';
import ApiError from '../utils/ApiError.js';

export async function changeAccountPassword(db, userId, newPassword, currentPassword) {
  if (!userId) throw new ApiError(401, 'Vui lòng đăng nhập.');
  if (typeof newPassword !== 'string' || newPassword.length < 8 || Buffer.byteLength(newPassword, 'utf8') > 72) throw new ApiError(400, 'Mật khẩu mới phải có ít nhất 8 ký tự và không quá 72 byte.');
  if (typeof currentPassword !== 'string' || !currentPassword || Buffer.byteLength(currentPassword, 'utf8') > 72) throw new ApiError(400, 'Vui lòng nhập mật khẩu hiện tại.');
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !await bcrypt.compare(currentPassword, user.password)) throw new ApiError(400, 'Mật khẩu hiện tại không chính xác.');
  const password = await bcrypt.hash(newPassword, 12);
  await db.$transaction(async tx => {
    await tx.user.update({ where: { id: userId }, data: { password } });
    await tx.userSession.deleteMany({ where: { userId } });
    await tx.passwordReset.deleteMany({ where: { userId } });
  });
  return { message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' };
}
