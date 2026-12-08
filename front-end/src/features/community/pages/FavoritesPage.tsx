import { Heart, ArrowRight, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { communityApi } from '../../../services/api/Community.api';
import type { Quiz } from '../../../types/quiz.types';
import { QuizCard } from '../../quizzes/components/QuizCard';
import { useFavorites } from '../useFavorites';

export default function FavoritesPage() {
  const { ids, loading: idsLoading, error: idsError } = useFavorites();
  const [items, setItems] = useState<Quiz[]>([]), [page, setPage] = useState(1), [total, setTotal] = useState(0);
  const [loadedKey, setLoadedKey] = useState(''), [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const requestKey = `${page}:${ids.join(",")}:${revision}`;
  const loading = loadedKey !== requestKey;
  useEffect(() => {
    let active = true;
    communityApi.favorites(page).then(result => { if (active) { setError(''); setItems(result.items); setTotal(result.total); } }).catch(() => { if (active) setError('Không thể tải đề thi yêu thích. Vui lòng thử lại.'); }).finally(() => { if (active) setLoadedKey(requestKey); });
    return () => { active = false; };
  }, [page, ids, revision, requestKey]);
  return <section className="supplemental-page community-page">
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="flex items-center gap-3"><Heart size={24} className="text-indigo-600 dark:text-indigo-400 shrink-0" />Đề thi yêu thích</h1><p className="ui-muted mt-2">Các đề thi bạn đã lưu và hiện có quyền truy cập.</p></div>
      <Link to="/explore" className="ui-button">Khám phá kho đề <ArrowRight size={16} /></Link>
    </header>
    {!loading && (error || idsError) && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3"><p>{error || idsError}</p><button type="button" className="ui-button" onClick={() => setRevision(value => value + 1)}><RefreshCw size={16} />Thử lại</button></div>}
    {loading || idsLoading ? <p role="status">Đang tải đề thi yêu thích…</p> : error ? null : !items.length ? <div className="ui-empty"><Heart size={32} className="mx-auto mb-3 text-indigo-400" /><h2 className="text-base font-semibold text-slate-900 dark:text-white">Chưa có đề thi yêu thích</h2><p className="ui-muted mt-2 mb-5">Nhấn biểu tượng trái tim trên đề thi để lưu và tìm lại tại đây.</p><Link to="/explore" className="ui-primary">Tìm đề thi phù hợp <ArrowRight size={16} /></Link></div> : <><div className="ui-toolbar mb-5"><p className="ui-muted">{total} đề thi đã lưu</p></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(quiz => <QuizCard key={quiz.id} quiz={quiz} />)}</div></>}
    {!error && total > 0 && <nav className="mt-7" aria-label="Phân trang yêu thích"><button className="ui-button" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}><ChevronLeft size={16} />Trang trước</button><span className="ui-muted">Trang {page} / {Math.max(1, Math.ceil(total / 12))}</span><button className="ui-button" disabled={page * 12 >= total || loading} onClick={() => setPage(page + 1)}>Trang sau<ChevronRight size={16} /></button></nav>}
  </section>;
}
