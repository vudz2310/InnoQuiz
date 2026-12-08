import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store';
import { communityApi } from '../../services/api/Community.api';

interface FavoriteState { ids: string[]; loading: boolean; error: string }
const empty: FavoriteState = { ids: [], loading: false, error: '' };
const pending: FavoriteState = { ids: [], loading: true, error: '' };
const states = new Map<string, FavoriteState>();
const requests = new Set<string>();
const subscribers = new Set<() => void>();
function publish(userId: string, state: FavoriteState) { states.set(userId, state); subscribers.forEach(listener => listener()); }
export function useFavorites() {
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const subscribe = useCallback((listener: () => void) => { subscribers.add(listener); return () => { subscribers.delete(listener); }; }, []);
  const snapshot = useCallback(() => userId ? states.get(userId) || pending : empty, [userId]);
  const state = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    if (!userId) { states.clear(); requests.clear(); return; }
    if (requests.has(userId)) return;
    requests.add(userId);
    communityApi.favoriteIds().then(ids => publish(userId, { ids, loading: false, error: '' })).catch(() => {
      requests.delete(userId); publish(userId, { ids: [], loading: false, error: 'Không thể tải danh sách yêu thích.' });
    });
  }, [userId]);
  async function toggle(id: string) {
    if (!userId) throw new Error('Vui lòng đăng nhập để lưu đề thi.');
    const next = !(states.get(userId)?.ids || []).includes(id);
    await communityApi.favorite(id, next);
    const previous = states.get(userId)?.ids || [];
    publish(userId, { ids: next ? [...new Set([...previous, id])] : previous.filter(value => value !== id), loading: false, error: '' });
  }
  return { ...state, toggle, authenticated: Boolean(userId) };
}
