import { History, ArrowRight, ChevronLeft, ChevronRight, RefreshCw, ClipboardList, CheckCircle2, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { attemptApi } from '../../../services/api/Attempt.api';
import type { ExamMode, HistoryItem } from '../../../types/attempt.types';

const modes: Record<ExamMode, string> = { PRACTICE: 'Luyện tập', MOCK_EXAM: 'Thi thử', TEST: 'Bài kiểm tra', ASSIGNMENT: 'Bài tập', FLASHCARD: 'Thẻ ghi nhớ' };
const statuses: Record<string, string> = { COMPLETED: 'Đã hoàn thành', IN_PROGRESS: 'Đang làm', EXPIRED: 'Hết hạn', ABANDONED: 'Đã dừng', CANCELLED: 'Đã hủy' };
export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]), [page, setPage] = useState(1), [total, setTotal] = useState(0), [pages, setPages] = useState(1);
  const [mode, setMode] = useState<ExamMode | ''>(''), [loadedKey, setLoadedKey] = useState(''), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const requestKey = `${page}:${mode}:${revision}`;
  const loading = loadedKey !== requestKey;
  useEffect(() => {
    let active = true;
    attemptApi.getHistory({ page, limit: 15, mode: mode || undefined }).then(result => { if (active) { setError(''); setItems(result.items); setTotal(result.total); setPages(Math.max(1, result.totalPages)); } }).catch(() => { if (active) setError('Không thể tải lịch sử làm bài. Vui lòng thử lại.'); }).finally(() => { if (active) setLoadedKey(requestKey); });
    return () => { active = false; };
  }, [page, mode, revision, requestKey]);
  return <section className="supplemental-page community-page">
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4"><div><h1 className="flex items-center gap-3"><History size={24} className="text-indigo-600 dark:text-indigo-400 shrink-0" />Lịch sử làm bài</h1><p className="ui-muted mt-2">Xem lại kết quả hoặc tiếp tục lượt làm bài còn dang dở.</p></div><Link className="ui-button" to="/explore">Khám phá kho đề<ArrowRight size={16} /></Link></header>
    <div className="ui-toolbar mb-6"><label className="flex flex-wrap items-center gap-3">Chế độ<select value={mode} onChange={e => { setMode(e.target.value as ExamMode | ''); setPage(1); }}><option value="">Tất cả chế độ</option>{Object.entries(modes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>{!loading && !error && <p className="ui-muted text-sm">{total} lượt làm bài</p>}</div>
    {!loading && error ? <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3"><p>{error}</p><button className="ui-button" onClick={() => setRevision(value => value + 1)}><RefreshCw size={16} />Thử lại</button></div> : loading ? <p role="status">Đang tải lịch sử làm bài…</p> : !items.length ? <div className="ui-empty"><ClipboardList size={32} className="mx-auto mb-3 text-indigo-400" /><h2 className="text-base font-semibold text-slate-900 dark:text-white">Chưa có lượt làm bài trong mục này</h2><p className="ui-muted mt-2 mb-5">{mode ? 'Chọn chế độ khác hoặc bắt đầu một đề thi mới.' : 'Lượt làm bài và kết quả của bạn sẽ được lưu tại đây.'}</p><Link className="ui-primary" to="/explore">Chọn đề để luyện tập<ArrowRight size={16} /></Link></div> : <div className="space-y-4">{items.map(item => <article className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between" key={item.id}>
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2 mb-3"><span className="ui-badge">{item.mode ? modes[item.mode] : 'Làm bài'}</span><span className="ui-muted text-xs inline-flex items-center gap-1.5">{item.status === 'COMPLETED' && <CheckCircle2 size={14} className="text-emerald-600" />}{statuses[item.status] || 'Đã ghi nhận'}</span></div><h2 className="text-base font-semibold text-slate-900 dark:text-white break-words">{item.quiz?.title || 'Đề thi'}</h2><p className="ui-muted mt-2 text-sm leading-6">Bắt đầu: {new Date(item.startedAt).toLocaleString('vi-VN')}{item.finishedAt && <><br />Hoàn thành: {new Date(item.finishedAt).toLocaleString('vi-VN')}</>}</p></div>
      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-5">{item.status === 'COMPLETED' && item.resultsReleased !== false && <div className="sm:text-right"><p className="text-xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{Number.isFinite(item.score) ? `${item.score.toFixed(2)}%` : '—'}</p><p className="ui-muted text-xs mt-1">Đúng {item.correctAnswers}/{item.totalQuestions} câu</p></div>}{item.status === 'COMPLETED' ? <Link className="ui-button" to={`/quiz/${item.quizId}/result/${item.id}`}>{item.resultsReleased === false ? "Đã nộp · Chờ công bố" : "Xem kết quả"}<ArrowRight size={16} /></Link> : item.status === 'IN_PROGRESS' ? <Link className="ui-primary" to={`/quiz/${item.quizId}/take/${item.id}`}><Play size={16} />Tiếp tục làm bài</Link> : null}</div>
    </article>)}</div>}
    {!error && total > 0 && <nav className="mt-7" aria-label="Phân trang lịch sử"><button className="ui-button" disabled={page === 1 || loading} onClick={() => setPage(page - 1)}><ChevronLeft size={16} />Trang trước</button><span className="ui-muted">Trang {page} / {pages}</span><button className="ui-button" disabled={page >= pages || loading} onClick={() => setPage(page + 1)}>Trang sau<ChevronRight size={16} /></button></nav>}
  </section>;
}
