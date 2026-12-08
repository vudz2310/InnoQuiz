import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Users, ListChecks, Library, BookOpen, ClipboardCheck, BarChart3, ChartNoAxesCombined, FileSpreadsheet, Plus, Search, RefreshCw, Download, Upload, Pencil, Trash2, Inbox, LoaderCircle, X, Save, Mail, ChevronLeft, ChevronRight } from 'lucide-react';
import { workspaceApi, type Analytics, type WorkspaceData, type WorkspaceRow, type WorkspaceSection } from './workspace.api';
const titles: Record<WorkspaceSection, string> = { faculties: 'Quản lý khoa', users: 'Tài khoản và phân quyền', questions: 'Ngân hàng câu hỏi', 'practice-bank': 'Kho ôn luyện', subjects: 'Môn học phụ trách', submissions: 'Bài làm sinh viên', 'class-analytics': 'Thống kê lớp', 'question-analytics': 'Thống kê câu hỏi', reports: 'Báo cáo kết quả' };
const descriptions: Record<WorkspaceSection, string> = {
    faculties: 'Quản lý thông tin khoa, viện và các ngành trực thuộc.',
    users: 'Tra cứu tài khoản, cập nhật vai trò và quản lý quyền truy cập.',
    questions: 'Tra cứu, chỉnh sửa và biên soạn câu hỏi trong phạm vi quản lý.',
    'practice-bank': 'Tổng hợp đề ôn luyện theo môn học và theo dõi lượt làm bài.',
    subjects: 'Theo dõi các môn học, đề thi và ngân hàng câu hỏi bạn phụ trách.',
    submissions: 'Xem bài làm chi tiết, phúc khảo và xuất bảng điểm sinh viên.',
    'class-analytics': 'So sánh kết quả và phân bố điểm từ các bài làm đã hoàn thành.',
    'question-analytics': 'Đánh giá tỷ lệ trả lời đúng và độ phân biệt của từng câu hỏi.',
    reports: 'Tổng hợp kết quả theo lớp, môn học và xuất báo cáo bảng điểm.',
};
const sectionIcons = { faculties: Building2, users: Users, questions: ListChecks, 'practice-bank': Library, subjects: BookOpen, submissions: ClipboardCheck, 'class-analytics': BarChart3, 'question-analytics': ChartNoAxesCombined, reports: FileSpreadsheet };
const labels: Record<string, string> = { ACTIVE: 'Đang hoạt động', INACTIVE: 'Ngừng hoạt động', BLOCKED: 'Đã khóa', STUDENT: 'Sinh viên', USER: 'Sinh viên', TEACHER: 'Giảng viên', ADMIN: 'Quản trị viên', DRAFT: 'Bản nháp', PUBLISHED: 'Đã công bố', ARCHIVED: 'Đã lưu trữ', COMPLETED: 'Đã nộp', IN_PROGRESS: 'Đang làm bài', ABANDONED: 'Đã bỏ dở', EXPIRED: 'Hết thời gian', CANCELLED: 'Đã hủy' };
const statusLabel = (status?: string) => status ? labels[status] || status : '';
const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const buttonClass = 'ui-button inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800';
const primaryClass = 'ui-primary inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50';
const panelClass = 'ui-panel rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]';
function StatusBadge({ status }: { status?: string }) {
    if (!status) return null;
    const tone = ['ACTIVE', 'COMPLETED', 'PUBLISHED'].includes(status) ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : ['BLOCKED', 'CANCELLED'].includes(status) ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' : status === 'IN_PROGRESS' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
    return <span className={`ui-badge inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{statusLabel(status)}</span>;
}
function EmptyState({ children }: { children: React.ReactNode }) {
    return <div className="ui-empty flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center dark:border-slate-700 dark:bg-[#111827]"><Inbox aria-hidden="true" className="h-9 w-9 text-slate-400"/><p className="font-medium text-slate-700 dark:text-slate-200">{children}</p><p className="ui-muted max-w-md text-sm text-slate-500 dark:text-slate-400">Thử thay đổi từ khóa hoặc quay lại sau khi có dữ liệu mới.</p></div>;
}
function message(error: unknown) { const e = error as {
    response?: {
        data?: {
            message?: string;
        };
    };
}; return e.response?.data?.message || 'Không thể thực hiện. Vui lòng thử lại.'; }
export function WorkspacePage({ section }: {
    section: WorkspaceSection;
}) { return <WorkspaceContent key={section} section={section}/>; }
function WorkspaceContent({ section }: {
    section: WorkspaceSection;
}) {
    const SectionIcon = sectionIcons[section];
    const editorRef = useRef<HTMLElement>(null), detailRef = useRef<HTMLElement>(null);
    const [data, setData] = useState<WorkspaceData | null>(null), [analytics, setAnalytics] = useState<Analytics | null>(null);
    const [search, setSearch] = useState(''), [query, setQuery] = useState(''), [page, setPage] = useState(1), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
    const [editing, setEditing] = useState<WorkspaceRow | null>(null), [detail, setDetail] = useState<WorkspaceRow | null>(null);
    useEffect(() => {
        const target = editing ? editorRef.current : detail ? detailRef.current : null;
        if (!target) return;
        target.scrollIntoView({ behavior: 'instant', block: 'start' });
        target.focus({ preventScroll: true });
    }, [editing, detail]);
    const [majorOptions, setMajorOptions] = useState<Awaited<ReturnType<typeof workspaceApi.majorOptions>>>([]), [majorIds, setMajorIds] = useState<string[]>([]);
    const [faculty, setFaculty] = useState({ code: '', name: '', description: '', status: 'ACTIVE' }), [content, setContent] = useState(''), [explanation, setExplanation] = useState(''), [role, setRole] = useState('STUDENT'), [status, setStatus] = useState('ACTIVE'), [points, setPoints] = useState(''), [reason, setReason] = useState('');
    const isAnalytics = ['class-analytics', 'question-analytics', 'reports'].includes(section);
    const load = useCallback(async () => { setLoading(true); setError(''); try {
        if (isAnalytics)
            setAnalytics(await workspaceApi.analytics(query));
        else
            setData(await workspaceApi.list(section, query, page));
    }
    catch (e) {
        setError(message(e));
    }
    finally {
        setLoading(false);
    } }, [section, query, page, isAnalytics]);
    useEffect(() => {
        let active = true;
        const request = isAnalytics ? workspaceApi.analytics(query) : workspaceApi.list(section, query, page);
        request.then(result => { if (!active)
            return; if (isAnalytics)
            setAnalytics(result as Analytics);
        else
            setData(result as WorkspaceData); setError(''); }).catch(e => { if (active)
            setError(message(e)); }).finally(() => { if (active)
            setLoading(false); });
        return () => { active = false; };
    }, [section, query, page, isAnalytics]);
    async function act(action: () => Promise<unknown>, success = 'Đã lưu thay đổi.') { setBusy(true); setError(''); setNotice(''); try {
        await action();
        setEditing(null);
        setNotice(success);
        await load();
        return true;
    }
    catch (e) {
        setError(message(e));
        return false;
    }
    finally {
        setBusy(false);
    } }
    function edit(row: WorkspaceRow) { setDetail(null); setEditing(row); setFaculty({ code: row.code || '', name: row.name || '', description: row.description || '', status: row.status || 'ACTIVE' }); setContent(row.content || ''); setExplanation(row.explanation || ''); setRole(row.role === 'USER' ? 'STUDENT' : row.role || 'STUDENT'); setStatus(row.status || 'ACTIVE'); setMajorIds(row.majors?.map(m => m.id) || []); if (section === 'faculties')
        void workspaceApi.majorOptions().then(setMajorOptions).catch(e => setError(message(e))); }
    async function showDetail(id: string) { setBusy(true); setError(''); try {
        const result = await workspaceApi.detail(id);
        setEditing(null); setDetail(result);
        setPoints(String(result.pointsEarned ?? 0));
        setReason('');
    }
    catch (e) {
        setError(message(e));
    }
    finally {
        setBusy(false);
    } }
    return <div className="supplemental-page workspace-page space-y-6 text-slate-900 dark:text-slate-100">
    <header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl"><SectionIcon aria-hidden="true" className="h-6 w-6 shrink-0 text-indigo-600 dark:text-indigo-400"/>{titles[section]}</h1><p className="mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{descriptions[section]}</p></div><div className="flex flex-wrap gap-2">{section === 'faculties' && <button className={primaryClass} onClick={() => edit({ id: '' })}><Plus aria-hidden="true" className="h-4 w-4"/>Thêm khoa</button>}{['questions', 'practice-bank'].includes(section) && <><Link className={primaryClass} to="/create-quiz"><Plus aria-hidden="true" className="h-4 w-4"/>Tạo đề / câu hỏi</Link><Link className={buttonClass} to="/converter"><Upload aria-hidden="true" className="h-4 w-4"/>Nhập / xuất câu hỏi</Link></>}{['submissions', 'reports', 'class-analytics'].includes(section) && <button disabled={busy} className={primaryClass} onClick={() => void act(() => workspaceApi.export(query), 'Đã xuất bảng điểm CSV (mở bằng Excel).')}><Download aria-hidden="true" className="h-4 w-4"/>Xuất bảng điểm CSV</button>}</div></header>
    <form className={`${panelClass} ui-toolbar flex flex-wrap items-center gap-3 p-4`} onSubmit={e => { e.preventDefault(); if (page === 1 && query === search.trim()) { void load(); } else { setLoading(true); setPage(1); setQuery(search.trim()); } }}><label className="sr-only" htmlFor="workspace-search">Tìm kiếm</label><div className="relative min-w-0 flex-1 basis-64"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input id="workspace-search" className={`${inputClass} pl-9`} value={search} onChange={e => setSearch(e.target.value)} placeholder={isAnalytics ? 'Tìm theo đề thi, tên hoặc email sinh viên' : 'Nhập từ khóa tìm kiếm...'}/></div><button className={buttonClass}>Tìm kiếm</button><button type="button" disabled={loading} className={buttonClass} onClick={() => void load()}><RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}/>Tải lại</button></form>
    {error && !editing && !detail && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800 dark:bg-red-950 dark:text-red-200">{error}</p>}{notice && <p role="status" className="rounded-lg bg-green-50 p-4 text-green-800 dark:bg-green-950 dark:text-green-200">{notice}</p>}
    {loading ? <div role="status" className={`${panelClass} flex items-center justify-center gap-3 p-10 text-sm text-slate-500 dark:text-slate-400`}><LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin"/>Đang tải dữ liệu...</div> : isAnalytics && analytics ? <>
      <div className="grid gap-4 sm:grid-cols-2"><div className={`${panelClass} p-5`}><p>Lượt làm bài đã hoàn thành</p><strong className="mt-2 block text-2xl font-semibold tabular-nums">{analytics.totalAttempts}</strong></div><div className={`${panelClass} p-5`}><p>Điểm trung bình</p><strong className="mt-2 block text-2xl font-semibold tabular-nums">{analytics.averageScore ?? 'Chưa có dữ liệu'}</strong></div></div>
      {section === 'question-analytics' ? <><p className="text-sm text-slate-500">Độ phân biệt = tỷ lệ đúng nhóm điểm ≥75 trừ nhóm điểm &lt;50; chỉ hiển thị khi cả hai nhóm có dữ liệu.</p><div className={`${panelClass} overflow-x-auto`}><table className="w-full text-left text-sm tabular-nums [&_th]:whitespace-nowrap [&_th]:bg-slate-50 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium [&_th]:text-slate-600 [&_td]:px-4 [&_td]:py-4 dark:[&_th]:bg-slate-900 dark:[&_th]:text-slate-300"><thead><tr><th className="p-3">Câu hỏi</th><th>Số phản hồi</th><th>Đúng / Sai / Trống</th><th>Tỷ lệ đúng</th><th>Độ phân biệt</th></tr></thead><tbody>{analytics.questions.map(q => <tr className="border-t border-slate-200 dark:border-slate-700" key={q.id}><td className="p-3 max-w-lg whitespace-pre-wrap">{q.content}</td><td>{q.responses}</td><td>{q.correct} / {q.wrong} / {q.unanswered}</td><td>{q.accuracy}%</td><td>{q.discrimination ?? 'Chưa đủ dữ liệu'}</td></tr>)}</tbody></table></div>{!analytics.questions.length && <EmptyState>Chưa có câu trả lời đã chấm</EmptyState>}</> : <>{(section === 'reports' ? [['Theo lớp', analytics.classes], ['Theo môn học', analytics.subjects]] : [['Theo lớp', analytics.classes]]).map(([label, groups]) => <section key={String(label)}><h2 className="mb-3 text-lg font-semibold">{String(label)}</h2><div className={`${panelClass} overflow-x-auto`}><table className="w-full text-left text-sm tabular-nums [&_th]:whitespace-nowrap [&_th]:bg-slate-50 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium [&_th]:text-slate-600 [&_td]:px-4 [&_td]:py-4 dark:[&_th]:bg-slate-900 dark:[&_th]:text-slate-300"><thead><tr><th className="p-3">Tên</th><th>Sinh viên</th><th>Lượt nộp</th><th>Điểm TB</th><th>Đạt ≥50</th><th>Phổ điểm 0–19 / 20–39 / 40–59 / 60–79 / 80–100</th></tr></thead><tbody>{(groups as Analytics['classes']).map(g => <tr className="border-t border-slate-200 dark:border-slate-700" key={g.id}><td className="p-3">{g.name}</td><td>{g.students}</td><td>{g.attempts}</td><td>{g.averageScore}</td><td>{g.passed} / {g.attempts}</td><td>{g.distribution.join(' / ')}</td></tr>)}</tbody></table></div>{!(groups as Analytics['classes']).length && <EmptyState>Chưa có bài làm hoàn thành</EmptyState>}</section>)}</>}
    </> : data ? <><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium text-slate-600 dark:text-slate-300">{data.total} kết quả{query && <span className="font-normal"> cho “{query}”</span>}</p>{query && <button className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400" onClick={() => { setLoading(true); setSearch(''); setQuery(''); setPage(1); }}>Xóa tìm kiếm</button>}</div><div className="space-y-3">{data.items.map(row => <article className={`${panelClass} p-4 sm:p-5`} key={row.id}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><h2 className="font-semibold whitespace-pre-wrap break-words">{row.name || row.title || row.content || row.user?.name || row.email}</h2>{section === 'users' && <p className="mt-1 text-sm">{row.email} · {statusLabel(row.role)}</p>}{row.code && <p className="text-sm">{row.code}</p>}{row.quiz && <p className="mt-1 text-sm text-slate-500">{row.quiz.title}{row.quiz.category && ` · ${row.quiz.category.name}`}</p>}{section === 'submissions' && <p className="mt-2 text-sm">{row.user?.name || row.user?.email} · {row.score}/100 · {row.pointsEarned}/{row.totalPoints} điểm</p>}{row._count && section === 'practice-bank' && <p className="mt-2 text-sm">{row._count.questions} câu hỏi · {row._count.attempts} lượt làm</p>}</div>
      <div className="flex flex-wrap items-center gap-2"><StatusBadge status={row.status}/>{['faculties', 'users', 'questions'].includes(section) && <button disabled={busy} className={buttonClass} onClick={() => edit(row)}><Pencil aria-hidden="true" className="h-4 w-4"/>Chỉnh sửa</button>}{['faculties', 'questions'].includes(section) && <button disabled={busy} className={buttonClass} onClick={() => { if (window.confirm('Xóa mục này? Thao tác chỉ được phép khi không ảnh hưởng dữ liệu đã sử dụng.'))
                void act(() => workspaceApi.remove(section, row.id), 'Đã xóa.'); }}><Trash2 aria-hidden="true" className="h-4 w-4 text-red-500"/>Xóa</button>}{section === 'users' && <button disabled={busy} className={buttonClass} onClick={() => void act(() => workspaceApi.resetEmail(row.id), 'Đã yêu cầu gửi email khôi phục cho tài khoản đủ điều kiện.')}><Mail aria-hidden="true" className="h-4 w-4"/>Gửi email khôi phục</button>}{section === 'questions' && <Link className={buttonClass} to={`/quiz/${row.quiz?.id}/edit`}>Mở trình biên soạn đề</Link>}{section === 'practice-bank' && <Link className={buttonClass} to={`/quiz/${row.id}`}>Xem đề</Link>}{section === 'submissions' && <button disabled={busy} className={buttonClass} onClick={() => void showDetail(row.id)}>Chi tiết / phúc khảo</button>}</div></div>
      {row.majors && <div className="mt-3 space-y-1 text-sm">{row.majors.length ? row.majors.map(m => <p key={m.id}>{m.code} — {m.name} · {m._count.students} tài khoản · {m._count.classes} lớp</p>) : <p>Chưa có ngành thuộc khoa này.</p>}</div>}{row.quizzes && <ul className="mt-3 space-y-2 text-sm">{row.quizzes.length ? row.quizzes.map(q => <li key={q.id}><Link className="text-indigo-600 underline dark:text-indigo-300" to={`/quiz/${q.id}`}>{q.title}</Link> · {statusLabel(q.status)} · {q._count.questions} câu hỏi · {q._count.attempts} lượt làm</li>) : <li>Chưa có đề thi do bạn phụ trách trong môn này.</li>}</ul>}
    </article>)}</div>{!data.items.length && <EmptyState>{query ? 'Không tìm thấy kết quả phù hợp' : 'Chưa có dữ liệu trong danh sách này'}</EmptyState>}<nav aria-label="Phân trang" className={`${panelClass} flex flex-wrap items-center justify-between gap-3 p-4`}><button disabled={page <= 1 || loading} className={buttonClass} onClick={() => { setLoading(true); setPage(p => p - 1); }}><ChevronLeft aria-hidden="true" className="h-4 w-4"/>Trang trước</button><span>Trang {data.page} / {data.totalPages}</span><button disabled={page >= data.totalPages || loading} className={buttonClass} onClick={() => { setLoading(true); setPage(p => p + 1); }}>Trang sau<ChevronRight aria-hidden="true" className="h-4 w-4"/></button></nav></> : null}
    {editing && <section ref={editorRef} tabIndex={-1} className={`${panelClass} scroll-mt-6 p-5 focus-visible:outline-2 focus-visible:outline-indigo-500 sm:p-6`} aria-labelledby="workspace-editor-title"><div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800"><h2 id="workspace-editor-title" className="flex items-center gap-2 text-lg font-semibold"><Pencil aria-hidden="true" className="h-5 w-5 text-indigo-500"/>{editing.id ? 'Chỉnh sửa thông tin' : 'Thêm khoa mới'}</h2><button type="button" className={buttonClass} onClick={() => setEditing(null)} aria-label="Đóng chỉnh sửa"><X aria-hidden="true" className="h-4 w-4"/></button></div>{error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">{error}</p>}<form className="space-y-4" onSubmit={e => { e.preventDefault(); void act(() => section === 'faculties' ? workspaceApi.save(section, editing.id || undefined, { ...faculty, majorIds }) : workspaceApi.patch(section, editing.id, section === 'users' ? { role, status } : { content, explanation })); }}>
      {section === 'faculties' ? <><label className="block">Mã khoa<input required maxLength={40} className={inputClass} value={faculty.code} onChange={e => setFaculty({ ...faculty, code: e.target.value })}/></label><label className="block">Tên khoa<input required maxLength={200} className={inputClass} value={faculty.name} onChange={e => setFaculty({ ...faculty, name: e.target.value })}/></label><label className="block">Mô tả<textarea maxLength={2000} className={inputClass} value={faculty.description} onChange={e => setFaculty({ ...faculty, description: e.target.value })}/></label><label className="block">Trạng thái<select className={inputClass} value={faculty.status} onChange={e => setFaculty({ ...faculty, status: e.target.value })}><option value="ACTIVE">Đang hoạt động</option><option value="INACTIVE">Ngừng hoạt động</option></select></label></> : section === 'users' ? <><p>{editing.email}</p><label className="block">Vai trò<select className={inputClass} value={role} onChange={e => setRole(e.target.value)}><option value="STUDENT">Sinh viên</option><option value="TEACHER">Giảng viên</option><option value="ADMIN">Quản trị viên</option></select></label><label className="block">Trạng thái<select className={inputClass} value={status} onChange={e => setStatus(e.target.value)}><option value="ACTIVE">Đang hoạt động</option><option value="BLOCKED">Đã khóa</option><option value="INACTIVE">Ngừng hoạt động</option></select></label></> : <><label className="block">Nội dung câu hỏi<textarea required className={inputClass} rows={5} value={content} onChange={e => setContent(e.target.value)}/></label><label className="block">Giải thích<textarea className={inputClass} rows={3} value={explanation} onChange={e => setExplanation(e.target.value)}/></label><p className="text-sm text-slate-500">Để thay đổi đáp án, mở trình biên soạn đề thi. Đề đã có lượt làm bài được bảo vệ.</p></>}
      {section === 'faculties' && <fieldset className="rounded-lg border p-3"><legend>Ngành trực thuộc</legend><p className="mb-2 text-sm text-slate-500">Chọn ngành để chuyển vào khoa này. Bỏ chọn để gỡ khỏi khoa.</p><div className="max-h-64 overflow-y-auto space-y-2">{majorOptions.map(m => <label className="flex gap-2 items-start" key={m.id}><input type="checkbox" checked={majorIds.includes(m.id)} onChange={e => setMajorIds(ids => e.target.checked ? [...ids, m.id] : ids.filter(id => id !== m.id))}/><span>{m.code} — {m.name}{m.faculty && m.facultyId !== editing.id ? ` (hiện thuộc ${m.faculty.name})` : ''}</span></label>)}</div></fieldset>}
      <div className="flex gap-2"><button disabled={busy} className={primaryClass}><Save aria-hidden="true" className="h-4 w-4"/>{busy ? 'Đang lưu...' : 'Lưu thay đổi'}</button><button type="button" className={buttonClass} onClick={() => setEditing(null)}>Hủy</button></div></form></section>}
    {detail && <section ref={detailRef} tabIndex={-1} className={`${panelClass} scroll-mt-6 p-5 focus-visible:outline-2 focus-visible:outline-indigo-500 sm:p-6`} aria-labelledby="workspace-detail-title"><div className="flex flex-wrap items-start justify-between gap-3"><h2 id="workspace-detail-title" className="flex max-w-3xl items-start gap-2 text-lg font-semibold"><ClipboardCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500"/>{detail.user?.name || detail.user?.email} — {detail.quiz?.title}</h2><button className={buttonClass} onClick={() => setDetail(null)}><X aria-hidden="true" className="h-4 w-4"/>Đóng chi tiết</button></div>{error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">{error}</p>}<div className="mt-4 flex flex-wrap items-center gap-3"><StatusBadge status={detail.status}/><p className="text-sm font-medium tabular-nums">{detail.score}/100 · {detail.pointsEarned}/{detail.totalPoints} điểm</p></div><ol className="my-5 space-y-4">{detail.answers?.map((a, i) => <li className="space-y-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800" key={a.id}><p className="font-medium">{i + 1}. {a.question?.content}</p><p>Đã chọn: {a.answer?.content || a.question?.answers.filter(v => a.selectedAnswerIds?.includes(v.id)).map(v => v.content).join('; ') || 'Không trả lời'}</p><p>Đáp án đúng: {a.question?.answers.filter(v => v.isCorrect).map(v => v.content).join('; ')}</p><p>{a.isCorrect ? 'Đúng' : 'Sai / chưa trả lời'} · {a.points} điểm</p></li>)}</ol>{detail.status === 'COMPLETED' && <form className="space-y-3 border-t pt-4" onSubmit={async (e) => { e.preventDefault(); const id = detail.id; if (await act(() => workspaceApi.patch('submissions', `${id}/review`, { pointsEarned: Number(points), reason }), 'Đã ghi nhận phúc khảo và lưu nhật ký.'))
        await showDetail(id); }}><h3 className="font-semibold">Phúc khảo tổng điểm</h3><p className="text-sm text-slate-500">Điều chỉnh tổng điểm; kết quả từng câu và XP thú cưng được giữ nguyên. Mọi thay đổi được lưu cùng lý do.</p><label className="block">Điểm đạt (0–{detail.totalPoints})<input type="number" required min={0} max={detail.totalPoints} step="0.01" className={inputClass} value={points} onChange={e => setPoints(e.target.value)}/></label><label className="block">Lý do<textarea required maxLength={2000} className={inputClass} value={reason} onChange={e => setReason(e.target.value)}/></label><button disabled={busy} className={primaryClass}><Save aria-hidden="true" className="h-4 w-4"/>{busy ? 'Đang lưu...' : 'Lưu phúc khảo'}</button></form>}<h3 className="mt-5 font-semibold">Lịch sử phúc khảo</h3>{detail.reviews?.length ? detail.reviews.map(r => <p className="mt-2 text-sm" key={r.id}>{new Date(r.createdAt).toLocaleString('vi-VN')} · {r.adminEmail} · {r.details.before.score} → {r.details.after.score} · {r.details.reason}</p>) : <p className="mt-2 text-sm">Chưa có phúc khảo.</p>}</section>}
  </div>;
}
