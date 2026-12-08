import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Loader2,
  Users,
  RefreshCw,
  ClipboardList,
  DoorOpen,
  BookOpen,
  Plus,
  QrCode,
} from "lucide-react";
import type { RootState } from "../../store";
import DashboardLayout from "../../layouts/Dashboard";
import { activityApi } from "../../services/api/Activity.api";
import type {
  StudyClass,
  LearningActivity,
  ActivityMonitor,
  ActivityQuizOption,
  ActivityClassOption,
} from "../../services/api/Activity.api";
import type { ExamMode } from "../../types/attempt.types";

import { SearchableSelect } from "../../components/ui/searchable-select";
import { DateTimeField } from "../../components/ui/date-time-field";
import RoomShare from "./RoomShare";
import { toIsoDateTime } from "./roomSharing";

const field =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900";
const button =
  "ui-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50";
const message = (error: unknown) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data
    ?.message || (error instanceof Error ? error.message : "Không thực hiện được thao tác. Vui lòng thử lại.");
const initialForm = {
  title: "",
  quizId: "",
  classId: "",
  mode: "TEST" as ExamMode,
  duration: "30",
  maxAttempts: "1",
  startAt: "",
  dueAt: "",
  showAnswers: false,
  showAnswersAt: "",
};

function Monitor({ id, onClose }: { id: string; onClose: () => void }) {
  const [data, setData] = useState<ActivityMonitor | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () =>
      activityApi
        .monitor(id)
        .then((value) => {
          if (alive) {
            setData(value);
            setError("");
          }
        })
        .catch((e) => {
          if (alive) setError(message(e));
        });
    void load();
    const timer = setInterval(load, 15000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [id, revision]);
  return (
    <section
      className="mt-6 rounded-2xl border border-indigo-200 p-5 dark:border-indigo-800"
      aria-label="Theo dõi hoạt động"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">
          Theo dõi: {data?.activity.title ?? "Đang tải…"}
        </h2>
        <button type="button" className="min-h-11 px-3" onClick={onClose}>
          Đóng theo dõi
        </button>
      </div>
      <p className="my-3 text-sm text-slate-500">
        Cập nhật mỗi 15 giây. Cảnh báo chuyển tab chỉ mang tính tham khảo, không
        tự kết luận vi phạm.
      </p>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      {!data && !error && (
        <p role="status" className="ui-muted py-5">
          Đang tải phiên làm bài…
        </p>
      )}
      <div className="ui-table-scroll">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th className="p-3">Sinh viên</th>
              <th>Trạng thái</th>
              <th>Đã lưu</th>
              <th>Điểm</th>
              <th>Cảnh báo</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((item) => (
              <tr key={item.id} className="border-t dark:border-slate-700">
                <td className="p-3">
                  {item.user.name}
                  <br />
                  <span className="text-xs text-slate-500">
                    {item.user.studentCode}
                  </span>
                </td>
                <td>
                  <span className="ui-status">
                    {{
                      IN_PROGRESS: "Đang làm",
                      COMPLETED: "Đã nộp",
                      EXPIRED: "Hết giờ",
                      ABANDONED: "Đã dừng",
                      CANCELLED: "Đã hủy",
                    }[item.status] ?? item.status}
                  </span>
                </td>
                <td>
                  {item._count.answers}/{item.totalQuestions}
                </td>
                <td>{item.status === "COMPLETED" ? `${item.score}%` : "—"}</td>
                <td>{item.violations.length}</td>
                <td>
                  {["IN_PROGRESS", "EXPIRED"].includes(item.status) && (
                    <button
                      type="button"
                      disabled={busy}
                      className="min-h-11 text-indigo-600"
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await activityApi.forceSubmit(item.id);
                          setRevision((v) => v + 1);
                        } catch (e) {
                          setError(message(e));
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Nộp đáp án đã lưu
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && !data.items.length && (
        <p className="py-6 text-slate-500">Chưa có phiên làm bài.</p>
      )}
    </section>
  );
}
export default function ActivityPage({
  kind = "rooms",
  history = false,
  embedded = false,
}: {
  kind?: "rooms" | "assignments" | "classes" | "all";
  history?: boolean;
  embedded?: boolean;
}) {
  const user = useSelector((state: RootState) => state.auth.user),
    staff = ["ADMIN", "TEACHER"].includes(user?.role ?? "");
  const navigate = useNavigate();
  const [revision, setRevision] = useState(0),
    [page, setPage] = useState(1);
  const [resource, setResource] = useState<{
    key: string;
    classes: StudyClass[];
    classOptions: ActivityClassOption[];
    items: LearningActivity[];
    quizzes: ActivityQuizOption[];
    totalPages: number;
    error: string;
  } | null>(null);
  const key = `${user?.id}:${user?.role}:${kind}:${history}:${page}:${revision}`;
  const [searchParams] = useSearchParams();
  const [share, setShare] = useState<LearningActivity | null>(null);
  const [code, setCode] = useState(searchParams.get("code")?.trim().toUpperCase() ?? ""),
    [className, setClassName] = useState(""),
    [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [monitor, setMonitor] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
      activityApi.classes(),
      kind === "classes"
        ? Promise.resolve({ items: [] as LearningActivity[], totalPages: 1 })
        : activityApi.list({
            kind,
            status: history ? "history" : "active",
            page,
          }),
      staff
        ? activityApi.quizOptions()
        : Promise.resolve([] as ActivityQuizOption[]),
      staff
        ? activityApi.classOptions()
        : Promise.resolve([] as ActivityClassOption[]),
    ])
      .then(([classes, list, quizzes, classOptions]) => {
        if (alive)
          setResource({
            key,
            classes,
            classOptions,
            items: list.items,
            quizzes,
            totalPages: list.totalPages,
            error: "",
          });
      })
      .catch((e) => {
        if (alive)
          setResource({
            key,
            classes: [],
            classOptions: [],
            items: [],
            quizzes: [],
            totalPages: 1,
            error: message(e),
          });
      });
    return () => {
      alive = false;
    };
  }, [key, kind, history, page, staff]);
  const current = resource?.key === key ? resource : null;
  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      setRevision((v) => v + 1);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function start(item: LearningActivity) {
    const existing = item.attempts?.find(
      (attempt) => attempt.status === "IN_PROGRESS",
    );
    if (existing) {
      navigate(`/quiz/${item.quizId}/take/${existing.id}`);
      return;
    }
    await run(async () => {
      const attempt = await activityApi.start(item.id);
      navigate(`/quiz/${item.quizId}/take/${attempt.sessionId}`, {
        state: { attempt },
      });
    }, "");
  }
  const title =
    kind === "all"
      ? "Tất cả hoạt động"
      : kind === "classes"
        ? "Lớp học tập"
        : kind === "assignments"
          ? "Bài kiểm tra & bài tập"
          : history
            ? "Lịch sử phòng thi"
            : "Phòng thi trực tuyến";
  const content = (
    <div
      className={
        embedded
          ? "supplemental-page activity-page space-y-6"
          : "supplemental-page activity-page activity-standalone space-y-6"
      }
    >
      <header className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1>
            {kind === "classes" ? (
              <Users aria-hidden="true" />
            ) : kind === "assignments" ? (
              <ClipboardList aria-hidden="true" />
            ) : (
              <DoorOpen aria-hidden="true" />
            )}
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {staff
              ? "Tổ chức học tập, giao bài và theo dõi các phiên làm bài thực tế."
              : "Tham gia bằng mã lớp hoặc mã hoạt động do giảng viên cung cấp."}
          </p>
        </div>
        <button
          type="button"
          aria-label="Tải lại hoạt động"
          onClick={() => setRevision((v) => v + 1)}
          className="flex h-11 w-11 items-center justify-center rounded-xl border"
        >
          <RefreshCw size={18} />
        </button>
      </header>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl bg-red-50 p-4 text-red-700 dark:bg-red-950 dark:text-red-200"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-emerald-50 p-4 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
        >
          {notice}
        </p>
      )}
      {!staff && (
        <form
          className="ui-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            void run(
              async () => {
                if (kind === "classes") await activityApi.joinClass(code);
                else {
                  const item = await activityApi.join(code);
                  const active = item.attempts?.find(attempt => attempt.status === 'IN_PROGRESS');
                  if (active) navigate(`/quiz/${item.quizId}/take/${active.id}`);
                  else {
                    const attempt = await activityApi.start(item.id);
                    navigate(`/quiz/${item.quizId}/take/${attempt.sessionId}`, { state: { attempt } });
                  }
                }
                setCode("");
              },
              kind === "classes" ? "Đã tham gia lớp." : "",
            );
          }}
        >
          <label className="min-w-48 flex-1 text-sm font-semibold">
            {kind === "classes" ? "Mã lớp" : "Mã phòng / bài tập"}
            <input
              required
              maxLength={30}
              placeholder={
                kind === "classes"
                  ? "Nhập mã lớp từ giảng viên"
                  : "Nhập mã phòng hoặc bài tập"
              }
              autoCapitalize="characters"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className={`${field} mt-2`}
            />
          </label>
          <button disabled={busy} className={button}>
            Tham gia
          </button>
        </form>
      )}
      {share && <RoomShare key={share.id} room={share} onClose={()=>setShare(null)}/>}
      {!current ? (
        <p role="status" className="flex items-center gap-2 py-10">
          <Loader2 className="animate-spin" size={20} />
          Đang tải…
        </p>
      ) : current.error ? (
        <div role="alert">
          <p>{current.error}</p>
          <button className={button} onClick={() => setRevision((v) => v + 1)}>
            Thử lại
          </button>
        </div>
      ) : (
        <>
          {staff && !history && (
            <details className="mb-6 rounded-2xl border p-4 dark:border-slate-700">
              <summary className="py-2">
                <Plus
                  className="mr-2 inline-block h-4 w-4"
                  aria-hidden="true"
                />
                {kind === "classes"
                  ? "Tạo lớp học tập"
                  : kind === "rooms"
                    ? "Tạo phòng thi"
                    : "Giao bài mới"}
              </summary>
              {kind === "classes" ? (
                <form
                  className="mt-4 space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void run(async () => {
                      await activityApi.createClass(className);
                      setClassName("");
                    }, "Đã tạo lớp. Chia sẻ mã lớp để sinh viên tham gia.");
                  }}
                >
                  <label className="block text-sm">
                    Tên lớp
                    <input
                      className={`${field} mt-2`}
                      required
                      maxLength={200}
                      value={className}
                      onChange={(event) => setClassName(event.target.value)}
                    />
                  </label>
                  <button className={button} disabled={busy}>
                    Tạo lớp
                  </button>
                </form>
              ) : (
                <form
                  className="mt-4 grid gap-4 sm:grid-cols-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void run(async () => {
                      if (!form.quizId) throw new Error("Vui lòng chọn đề thi trước khi tạo phòng.");
                      const created = await activityApi.create({
                        title: form.title,
                        quizId: form.quizId,
                        classId: form.classId.startsWith("study:")
                          ? form.classId.slice(6)
                          : null,
                        academicClassId: form.classId.startsWith("academic:")
                          ? form.classId.slice(9)
                          : null,
                        mode: kind === "rooms" ? "MOCK_EXAM" : form.mode,
                        duration: form.duration
                          ? Number(form.duration) * 60
                          : null,
                        maxAttempts: Number(form.maxAttempts),
                        startAt: toIsoDateTime(form.startAt),
                        dueAt: toIsoDateTime(form.dueAt),
                        showAnswers: form.showAnswers,
                        showAnswersAt: toIsoDateTime(form.showAnswersAt),
                      });
                      setShare(created);
                      setForm(initialForm);
                    }, "Đã tạo hoạt động.");
                  }}
                >
                  <p className="text-sm text-slate-500 sm:col-span-2">
                    Dùng đề ở trạng thái bản nháp nếu cần giữ kín đáp án; đề đã
                    xuất bản vẫn được dùng để ôn tập công khai.
                  </p>
                  <label className="text-sm">
                    Tên hoạt động
                    <input
                      className={`${field} mt-2`}
                      required
                      value={form.title}
                      maxLength={200}
                      onChange={(e) =>
                        setForm({ ...form, title: e.target.value })
                      }
                    />
                  </label>
                  <SearchableSelect label="Đề thi" required placeholder="Chọn đề thi có câu hỏi" searchPlaceholder="Tìm tên đề thi..." value={form.quizId} onChange={quizId=>setForm({...form,quizId})} allowClear={false} options={current.quizzes.map(q=>({value:q.id,label:q.title,subLabel:q.status==='DRAFT'?'Bản nháp · đáp án riêng tư':'Đã xuất bản',count:q._count.questions}))}/>
                  <div className="space-y-2"><SearchableSelect label="Lớp sinh viên" placeholder="Không gán lớp" value={form.classId} onChange={classId=>setForm({...form,classId})} allowClear={false} options={[{value:'',label:'Không gán lớp',subLabel:'Sinh viên đã đăng nhập có mã đều được tham gia',badge:'Mở'},...current.classOptions.map(c=>({value:`${c.kind==='ACADEMIC'?'academic':'study'}:${c.id}`,label:c.name,subLabel:c.kind==='ACADEMIC'?'Lớp đào tạo':'Lớp học tập',badge:c.code}))]}/><p className="ui-muted">{form.classId?'Chỉ sinh viên thuộc lớp được chọn mới có thể vào phòng.':'Không bắt buộc chọn lớp. Chia sẻ mã hoặc QR để mời sinh viên.'}</p></div>
                  {kind === "assignments" && <SearchableSelect label="Hình thức" value={form.mode} onChange={mode=>setForm({...form,mode:mode as ExamMode})} allowClear={false} options={[{value:'TEST',label:'Kiểm tra'},{value:'ASSIGNMENT',label:'Bài tập'}]}/>}
                  <label className="text-sm">
                    Thời gian làm (phút)
                    <input
                      type="number"
                      className={`${field} mt-2`}
                      min={1}
                      max={1440}
                      value={form.duration}
                      onChange={(e) =>
                        setForm({ ...form, duration: e.target.value })
                      }
                    />
                  </label>
                  <label className="text-sm">
                    Số lần làm tối đa
                    <input
                      required
                      type="number"
                      min={1}
                      max={100}
                      className={`${field} mt-2`}
                      value={form.maxAttempts}
                      onChange={(e) =>
                        setForm({ ...form, maxAttempts: e.target.value })
                      }
                    />
                  </label>
                  <DateTimeField label="Mở từ" value={form.startAt} onChange={startAt=>setForm({...form,startAt})} description="Để trống để mở ngay. Giờ địa phương, định dạng 24 giờ."/>
                  <DateTimeField label="Hạn nộp" value={form.dueAt} min={form.startAt} onChange={dueAt=>setForm({...form,dueAt})} description="Để trống nếu không giới hạn ngày nộp."/>
                  <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={form.showAnswers} onChange={e=>setForm({...form,showAnswers:e.target.checked})}/>Công bố điểm và đáp án sau khi nộp</label>
                  {form.showAnswers && <DateTimeField label="Thời điểm công bố kết quả" value={form.showAnswersAt} onChange={showAnswersAt=>setForm({...form,showAnswersAt})} description="Để trống để công bố ngay sau khi nộp."/>}
                  <button
                    className={button}
                    disabled={busy || !current.quizzes.length}
                  >
                    Tạo hoạt động
                  </button>
                  {!current.quizzes.length && (
                    <Link
                      to="/create-quiz"
                      className="py-3 text-sm text-indigo-600"
                    >
                      Tạo đề thi trước
                    </Link>
                  )}
                </form>
              )}
            </details>
          )}
          {kind === "classes" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {current.classes.map((item) => (
                <section key={item.id} className="activity-card">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <Users className="text-indigo-500" aria-hidden="true" />
                    <span className="ui-badge">Lớp học tập</span>
                  </div>
                  <h2 className="text-lg font-bold">{item.name}</h2>
                  <p className="mt-2 text-sm">
                    Giảng viên: {item.teacher?.name}
                  </p>
                  {staff && (
                    <p className="mt-2 select-all text-sm">
                      Mã lớp: <strong>{item.code}</strong>
                    </p>
                  )}
                  <p className="mt-3 text-sm text-slate-500">
                    {item._count.members} thành viên · {item._count.activities}{" "}
                    hoạt động
                  </p>
                </section>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {current.items.map((item) => (
                <section key={item.id} className="activity-card">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap gap-2">
                        <span className="ui-badge">
                          {item.mode === "MOCK_EXAM"
                            ? "Thi thử"
                            : item.mode === "TEST"
                              ? "Kiểm tra"
                              : "Bài tập"}
                        </span>
                        <span className="ui-status">
                          {item.status === "OPEN"
                            ? "Đang mở"
                            : item.status === "CLOSED"
                              ? "Đã đóng"
                              : "Bản nháp"}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold">{item.title}</h2>
                      <p className="mt-2 text-sm text-slate-500">
                        {item.academicClass?.name ?? item.studyClass?.name ?? "Hoạt động mở"} ·{" "}
                        {item.mode === "MOCK_EXAM"
                          ? "Thi thử"
                          : item.mode === "TEST"
                            ? "Kiểm tra"
                            : "Bài tập"}{" "}
                        · {item.quiz?._count.questions ?? 0} câu
                      </p>
                      <p className="mt-2 text-sm">
                        {item.duration
                          ? `${Math.round(item.duration / 60)} phút`
                          : "Không giới hạn thời gian"}{" "}
                        · Tối đa {item.maxAttempts} lần
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {item.startAt
                          ? `Mở: ${new Date(item.startAt).toLocaleString("vi-VN")}`
                          : "Mở ngay"}
                        {item.dueAt
                          ? ` · Hạn: ${new Date(item.dueAt).toLocaleString("vi-VN")}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {staff ? (
                        <>
                          <button type="button" onClick={()=>setShare(item)}><QrCode className="h-4 w-4"/>Mã & QR</button>
                          <button type="button" disabled={busy} onClick={()=>run(()=>activityApi.publication(item.id,!(item.showAnswers && (!item.showAnswersAt || new Date(item.showAnswersAt) <= new Date()))),item.showAnswers && (!item.showAnswersAt || new Date(item.showAnswersAt) <= new Date())?'Đã ẩn điểm và đáp án.':'Đã công bố điểm và đáp án.')}>
                            {item.showAnswers && (!item.showAnswersAt || new Date(item.showAnswersAt) <= new Date()) ? 'Ẩn kết quả' : 'Công bố kết quả'}
                          </button>
                          <span className="ui-code select-all">
                            Mã: {item.code}
                          </span>
                          <button
                            className={button}
                            onClick={() => setMonitor(item.id)}
                          >
                            Theo dõi
                          </button>
                          <button
                            type="button"
                            className="min-h-11 rounded-xl border px-3 text-sm"
                            disabled={busy}
                            onClick={() =>
                              run(
                                () =>
                                  activityApi.status(
                                    item.id,
                                    item.status === "OPEN" ? "CLOSED" : "OPEN",
                                  ),
                                "Đã cập nhật trạng thái.",
                              )
                            }
                          >
                            {item.status === "OPEN"
                              ? "Đóng hoạt động"
                              : "Mở lại"}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className={button}
                            disabled={busy || item.status !== "OPEN"}
                            onClick={() => start(item)}
                          >
                            {item.attempts?.some(
                              (attempt) => attempt.status === "IN_PROGRESS",
                            )
                              ? "Tiếp tục làm"
                              : "Bắt đầu"}
                          </button>
                          {item.attempts
                            ?.filter(
                              (attempt) => attempt.status === "COMPLETED",
                            )
                            .map((attempt) => (
                              <Link
                                key={attempt.id}
                                to={`/quiz/${item.quizId}/result/${attempt.id}`}
                                className="min-h-11 px-3 py-3 text-sm text-indigo-600"
                              >
                                {attempt.resultsReleased === false ? "Đã nộp · Chờ công bố" : `Kết quả ${attempt.score}%`}
                              </Link>
                            ))}
                        </>
                      )}
                    </div>
                  </div>
                </section>
              ))}
            </div>
          )}
          {(kind === "classes"
            ? !current.classes.length
            : !current.items.length) && (
            <div className="ui-empty">
              <BookOpen aria-hidden="true" />
              <h2>
                {kind === "classes" ? "Chưa có lớp học" : "Chưa có hoạt động"}
              </h2>
              <p>
                Danh sách sẽ hiển thị tại đây khi có{" "}
                {kind === "classes" ? "lớp học" : "hoạt động"} phù hợp.
              </p>
              <p>
                {staff
                  ? "Tạo mới bằng biểu mẫu phía trên để bắt đầu."
                  : "Nhập mã do giảng viên cung cấp để tham gia."}
              </p>
            </div>
          )}
          {kind !== "classes" && (
            <div className="ui-pagination" aria-label="Phân trang hoạt động">
              <button
                className="ui-button"
                disabled={page <= 1}
                onClick={() => setPage((v) => v - 1)}
              >
                Trang trước
              </button>
              <span className="text-sm">
                {page}/{Math.max(1, current.totalPages)}
              </span>
              <button
                className="ui-button"
                disabled={page >= current.totalPages}
                onClick={() => setPage((v) => v + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      )}
      {monitor && <Monitor id={monitor} onClose={() => setMonitor(null)} />}
    </div>
  );
  return embedded ? content : <DashboardLayout>{content}</DashboardLayout>;
}
