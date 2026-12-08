import { GraduationCap, Search, ArrowRight, Users, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { majorApi } from '../../../services/api/Major.api';
import type { Major } from '../../../types/academic.interface';

export default function MajorsPage() {
  const [items, setItems] = useState<Major[]>([]), [search, setSearch] = useState(''), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => { let active = true; majorApi.getPublicMajors().then(value => { if (active) { setItems(value); setError(''); } }).catch(() => { if (active) setError('Không thể tải danh sách ngành học.'); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [revision]);
  const filtered = items.filter(item => `${item.code} ${item.name}`.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')));
  return <section className="supplemental-page community-page">
    <header className="mb-8"><h1 className="flex items-center gap-3"><GraduationCap size={24} className="text-indigo-600 dark:text-indigo-400 shrink-0" />Ngành học</h1><p className="ui-muted mt-2 max-w-2xl">Khám phá các ngành đang hoạt động và tìm đề thi phù hợp. Quyền truy cập đề thi phụ thuộc ngành của tài khoản.</p></header>
    <div className="ui-toolbar mb-6"><label className="block w-full sm:max-w-md"><span className="block mb-2">Tìm ngành học</span><span className="relative block"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" /><input type="search" style={{ paddingLeft: 40, width: '100%' }} placeholder="Nhập tên hoặc mã ngành…" value={search} onChange={e => setSearch(e.target.value)} /></span></label>{!loading && !error && <p className="ui-muted text-sm">{filtered.length} ngành học</p>}</div>
    {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3"><p>{error}</p><button className="ui-button" onClick={() => setRevision(value => value + 1)}><RefreshCw size={16} />Thử lại</button></div>}
    {loading ? <p role="status">Đang tải ngành học…</p> : error ? null : !filtered.length ? <div className="ui-empty"><Search size={32} className="mx-auto mb-3 text-indigo-400" /><h2 className="text-base font-semibold text-slate-900 dark:text-white">{search ? 'Không tìm thấy ngành phù hợp' : 'Chưa có ngành học'}</h2><p className="ui-muted mt-2">{search ? 'Thử từ khóa khác hoặc xóa tìm kiếm để xem tất cả ngành.' : 'Danh sách ngành sẽ xuất hiện sau khi được quản trị viên cập nhật.'}</p>{search && <button className="ui-button mt-4" onClick={() => setSearch('')}>Xóa tìm kiếm</button>}</div> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(item => <article className="flex flex-col items-start gap-4" key={item.id}><span className="ui-badge">{item.code}</span><div className="flex-1"><h2 className="text-base font-semibold text-slate-900 dark:text-white">{item.name}</h2>{item.description && <p className="ui-muted mt-2 leading-7">{item.description}</p>}</div><p className="ui-muted inline-flex items-center gap-2 text-sm"><Users size={16} />{item.totalClasses ?? 0} lớp học</p><Link className="ui-button w-full justify-between" to={`/explore?majorId=${encodeURIComponent(item.id)}`}>Xem đề thi theo ngành<ArrowRight size={16} /></Link></article>)}</div>}
  </section>;
}
