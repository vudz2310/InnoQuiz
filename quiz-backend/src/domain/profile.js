import ApiError from '../utils/ApiError.js';

export function profileUpdateFields(payload) {
  if (payload.email !== undefined) {
    throw new ApiError(400, 'Email đăng nhập không thể đổi trong hồ sơ. Vui lòng liên hệ quản trị viên.', [], 'EMAIL_CHANGE_NOT_SUPPORTED');
  }
  return Object.fromEntries(['name', 'avatar', 'studentCode', 'majorId', 'classId'].filter(field => payload[field] !== undefined).map(field => [field, payload[field]]));
}
