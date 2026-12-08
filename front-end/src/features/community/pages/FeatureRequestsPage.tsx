import { Lightbulb, Send, ThumbsUp, ChevronLeft, ChevronRight, RefreshCw, LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import type { RootState } from '../../../store';
import { communityApi, FEATURE_STATUSES, type FeatureRequest, type FeatureStatus } from '../../../services/api/Community.api';

export default function FeatureRequestsPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const [items, setItems] = useState<FeatureRequest[]>([]), [page, setPage] = useState(1), [total, setTotal] = useState(0);
  const [status, setStatus] = useState(''), [title, setTitle] = useState(''), [description, setDescription] = useState('');
  const [error, setError] = useState(''), [loadedKey, setLoadedKey] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const requestKey = `${page}:${status}:${user?.id || ""}:${revision}`;
  const loading = loadedKey !== requestKey;
  useEffect(() => {
    let active = true;
    communityApi.features(page, status, Boolean(user)).then(result => { if (active) { setError(''); setItems(result.items); setTotal(result.total); } }).catch(() => { if (active) setError('Không thể tải lộ trình tính năng.'); }).finally(() => { if (active) setLoadedKey(requestKey); });
    return () => { active = false; };
  }, [page, status, user, revision, requestKey]);
  async function action(callback: () => Promise<void>) { setBusy(true); setError(''); try { await callback(); setRevision(value => value + 1); } catch { setError('Không thể lưu thay đổi. Vui lòng thử lại.'); } finally { setBusy(false); } }
  return <section className="supplemental-page community-page">
    <header className="mb-8"><h1 className="flex items-center gap-3"><Lightbulb size={24} className="text-indigo-600 dark:text-indigo-400 shrink-0" />Đề xuất & lộ trình tính năng</h1><p className="ui-muted mt-2 max-w-2xl">Chia sẻ ý tưởng, bình chọn cho thay đổi bạn quan tâm và theo dõi tiến độ triển khai.</p></header>
    {user ? <form className="ui-panel mb-7 space-y-5" onSubmit={e => { e.preventDefault(); void action(async () => { await communityApi.createFeature(title, description); setTitle(''); setDescription(''); setPage(1); }); }}>
      <div><h2 className="text-base font-semibold text-slate-900 dark:text-white">Gửi ý tưởng của bạn</h2><p className="ui-muted mt-1 text-sm">Đề xuất hiển thị công khai. Không đưa thông tin cá nhân vào nội dung.</p></div>
      <label className="block">Tiêu đề<input className="mt-2" placeholder="Bạn muốn cải thiện điều gì?" required maxLength={160} value={title} onChange={e => setTitle(e.target.value)} /></label>
      <label className="block">Mô tả<textarea className="mt-2" placeholder="Mô tả nhu cầu và cách thay đổi này giúp bạn học tập tốt hơn…" required maxLength={4000} rows={3} value={description} onChange={e => setDescription(e.target.value)} /></label>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="ui-muted text-sm">{description.length}/4.000 ký tự</p><button disabled={busy} className="ui-primary"><Send size={16} />{busy ? 'Đang lưu…' : 'Gửi đề xuất'}</button></div>
    </form> : <div className="ui-panel mb-7 flex flex-wrap items-center justify-between gap-4"><p className="ui-muted">Đăng nhập để gửi ý tưởng và bình chọn. Bạn vẫn có thể xem lộ trình bên dưới.</p><Link className="ui-primary" to="/login"><LogIn size={16} />Đăng nhập</Link></div>}
    <div className="ui-toolbar mb-5"><label className="flex flex-wrap items-center gap-3">Trạng thái<select className="min-w-48" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="">Tất cả trạng thái</option>{Object.entries(FEATURE_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>{!loading && <p className="ui-muted text-sm">{total} đề xuất</p>}</div>
    {!loading && error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3"><p>{error}</p><button className="ui-button" onClick={() => setRevision(value => value + 1)}><RefreshCw size={16} />Thử lại</button></div>}
    {loading ? <p role="status">Đang tải lộ trình tính năng…</p> : !items.length ? !error && <div className="ui-empty"><Lightbulb size={32} className="mx-auto mb-3 text-indigo-400" /><h2 className="text-base font-semibold text-slate-900 dark:text-white">Chưa có đề xuất trong mục này</h2><p className="ui-muted mt-2">{status ? 'Thử chọn trạng thái khác để xem thêm ý tưởng.' : 'Hãy chia sẻ ý tưởng đầu tiên giúp Inno Quiz tốt hơn.'}</p>{status && <button className="ui-button mt-4" onClick={() => { setStatus(''); setPage(1); }}>Xem tất cả đề xuất</button>}</div> : <div className="space-y-4">{items.map(item => <article key={item.id} className="space-y-4">
      <div className="flex flex-wrap items-center gap-2"><span className="ui-badge">{FEATURE_STATUSES[item.status]}</span><span className="ui-muted text-xs">{new Date(item.createdAt).toLocaleDateString('vi-VN')}</span></div>
      <div><h2 className="text-base font-semibold text-slate-900 dark:text-white break-words">{item.title}</h2><p className="ui-muted whitespace-pre-wrap break-words mt-2 leading-7 max-w-prose">{item.description}</p></div>
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800"><div className="flex items-center gap-3">{user && <button className={item.voted ? 'ui-primary' : 'ui-button'} aria-pressed={item.voted} disabled={busy} onClick={() => void action(async () => { await communityApi.vote(item.id, !item.voted); })}><ThumbsUp size={16} />{item.voted ? 'Đã bình chọn' : 'Bình chọn'}</button>}<span className="ui-muted text-sm">{item.votes} bình chọn</span></div>
      {user?.role === 'ADMIN' && <label className="flex flex-wrap items-center gap-3 text-sm">Cập nhật trạng thái<select disabled={busy} value={item.status} onChange={e => void action(() => communityApi.status(item.id, e.target.value as FeatureStatus))}>{Object.entries(FEATURE_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}</div>
    </article>)}</div>}
    {total > 0 && <nav className="mt-7" aria-label="Phân trang đề xuất"><button className="ui-button" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}><ChevronLeft size={16} />Trang trước</button><span className="ui-muted">Trang {page} / {Math.max(1, Math.ceil(total / 20))}</span><button className="ui-button" disabled={page * 20 >= total || loading} onClick={() => setPage(page + 1)}>Trang sau<ChevronRight size={16} /></button></nav>}
  </section>;
}
