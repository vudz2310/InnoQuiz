import { privateApi, publicApi } from '../../utils/axiosInstance';
import type { Quiz } from '../../types/quiz.types';

export interface CommunityPage<T> { items: T[]; total: number; page: number; limit: number }
export const FEATURE_STATUSES = { PROPOSED: 'Đề xuất', PLANNED: 'Đã lên kế hoạch', IN_PROGRESS: 'Đang thực hiện', DONE: 'Hoàn thành', DECLINED: 'Chưa triển khai' } as const;
export type FeatureStatus = keyof typeof FEATURE_STATUSES;
export interface FeatureRequest { id: string; title: string; description: string; status: FeatureStatus; votes: number; voted: boolean; createdAt: string }
export interface SupportMessage { id: string; fullName: string; phone: string; subject: string; message: string; resolved: boolean; createdAt: string }
export const communityApi = {
  async favorites(page = 1): Promise<CommunityPage<Quiz>> { return (await privateApi.get('/community/favorites', { params: { page, limit: 12 } })).data.data; },
  async favoriteIds(): Promise<string[]> { return (await privateApi.get('/community/favorites/ids')).data.data; },
  async favorite(id: string, enabled: boolean): Promise<void> { if (enabled) await privateApi.put(`/community/favorites/${id}`); else await privateApi.delete(`/community/favorites/${id}`); },
  async features(page = 1, status = '', authenticated = false): Promise<CommunityPage<FeatureRequest>> { return (await (authenticated ? privateApi : publicApi).get('/community/features', { params: { page, limit: 20, status: status || undefined } })).data.data; },
  async createFeature(title: string, description: string): Promise<void> { await privateApi.post('/community/features', { title, description }); },
  async vote(id: string, enabled: boolean): Promise<{ voted: boolean; votes: number }> { return (await (enabled ? privateApi.put(`/community/features/${id}/vote`) : privateApi.delete(`/community/features/${id}/vote`))).data.data; },
  async status(id: string, status: FeatureStatus): Promise<void> { await privateApi.patch(`/community/features/${id}/status`, { status }); },
  async contact(data: { fullName: string; phone: string; course: string; note: string }): Promise<{ id: string }> { return (await publicApi.post('/community/contact', data)).data.data; },
  async support(page = 1): Promise<CommunityPage<SupportMessage>> { return (await privateApi.get('/community/support', { params: { page, limit: 20 } })).data.data; },
  async resolve(id: string, resolved: boolean): Promise<void> { await privateApi.patch(`/community/support/${id}`, { resolved }); },
};
