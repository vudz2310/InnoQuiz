import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Loader2, PawPrint, Trophy } from "lucide-react";
import DashboardLayout from "../../layouts/Dashboard";
import { petApi } from "../../services/api/Pet.api";
import { getPetProgress, refreshPets, usePetCollection } from "./petProgress";
import type { PetSpecies } from "./pet.types";
import PetPortrait from "./PetPortrait";
import PetLeaderboard from "./PetLeaderboard";

const PetScene = lazy(() => import("./PetScene"));
export default function PetsPage() {
  const { data, error, loading, reload } = usePetCollection();
  const [tab, setTab] = useState<"collection" | "leaderboard">("collection");
  const [preview, setPreview] = useState<PetSpecies | null>(null);
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [mutationError, setMutationError] = useState("");
  const active = data?.pets.find((p) => p.id === data.activePetId);
  const species = preview ?? active?.species ?? "owl";
  const shown = data?.pets.find((p) => p.species === species);
  const definition = data?.catalog.find((p) => p.id === species);
  async function choose(nextSpecies: PetSpecies) {
    if (!data || busy) return;
    setBusy(true);
    setMutationError("");
    setNotice("");
    try {
      let collection = data;
      let owned = collection.pets.find((p) => p.species === nextSpecies);
      if (!owned) {
        collection = await petApi.adopt(nextSpecies);
        owned = collection.pets.find((p) => p.species === nextSpecies);
      }
      if (!owned) throw new Error("Pet chưa sẵn sàng");
      await petApi.select(owned.id);
      setPreview(nextSpecies);
      refreshPets();
      setNotice(
        "Đã chọn bạn đồng hành. Pet sẽ nhận XP trong các bài mới bạn bắt đầu.",
      );
    } catch {
      setMutationError(
        "Chưa chọn được pet. Bạn hãy thử lại, tiến độ hiện tại vẫn được giữ.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-6 lg:px-8">
        <header className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Nhà của những người bạn
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">
              Chọn một người bạn. Nuôi lớn bằng tri thức. Cùng nhau tiến xa hơn
              mỗi ngày.
            </p>
          </div>
          {data && (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Cả nhà đã tích lũy{" "}
              <strong className="text-lg text-indigo-600 dark:text-indigo-300">
                {data.totalXp.toLocaleString("vi-VN")} XP
              </strong>
            </p>
          )}
        </header>
        <nav
          aria-label="Khu vực pet"
          className="mb-6 flex gap-2 border-b border-slate-200 pb-3 dark:border-slate-800"
        >
          <button
            type="button"
            aria-pressed={tab === "collection"}
            onClick={() => setTab("collection")}
            className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold ${tab === "collection" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
          >
            <PawPrint size={18} /> Pet của tôi
          </button>
          <button
            type="button"
            aria-pressed={tab === "leaderboard"}
            onClick={() => setTab("leaderboard")}
            className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold ${tab === "leaderboard" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
          >
            <Trophy size={18} /> Bảng xếp hạng
          </button>
        </nav>
        {tab === "leaderboard" ? (
          <PetLeaderboard />
        ) : loading ? (
          <p role="status" className="flex items-center gap-2 py-20">
            <Loader2 className="animate-spin" size={20} /> Đang mở cửa nhà pet…
          </p>
        ) : error || !data ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:bg-amber-950 dark:text-amber-100"
          >
            <h2 className="font-bold">Chưa kết nối được với nhà pet</h2>
            <p className="mt-2">{error ?? "Dữ liệu pet chưa sẵn sàng."}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 min-h-11 rounded-xl border border-current px-4 font-semibold"
            >
              Thử tải lại
            </button>
          </div>
        ) : (
          <>
            <section
              aria-label="Bạn đồng hành"
              className="relative mb-9 flex flex-col items-center gap-2 overflow-hidden rounded-2xl bg-[#f5f3ff] px-5 py-7 dark:bg-[#17182e] sm:flex-row sm:gap-8 sm:px-10"
            >
              <div className="relative shrink-0">
                <div className="absolute inset-8 rounded-full bg-white/70 dark:bg-indigo-950/40" />
                <Suspense
                  fallback={
                    <PetPortrait
                      species={species}
                      className="relative h-64 w-64"
                    />
                  }
                >
                  <PetScene
                    key={species}
                    species={species}
                    stage={shown?.stage ?? 0}
                    large
                  />
                </Suspense>
              </div>
              <div className="relative w-full max-w-lg pb-2">
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200">
                  {shown?.id === data.activePetId ? (
                    <>
                      <Check size={14} /> Đang đồng hành
                    </>
                  ) : (
                    "Đang xem trước"
                  )}
                </div>
                <h2 className="text-3xl font-extrabold sm:text-4xl">
                  {definition?.name}
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {definition?.description}
                </p>
                <div className="mt-6 flex justify-between gap-3 text-sm font-semibold">
                  <span>
                    Cấp {shown?.level ?? 1} · {shown?.xp ?? 0} XP
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {shown
                      ? shown.nextLevelXp
                        ? `Cấp tiếp: ${shown.nextLevelXp} XP`
                        : "Đã trưởng thành"
                      : "Chờ bạn đón về"}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Tiến độ trưởng thành"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(getPetProgress(shown?.xp ?? 0))}
                  className="mt-3 h-3 overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-700"
                >
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${getPetProgress(shown?.xp ?? 0)}%` }}
                  />
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Mỗi câu đúng +{data.xpPerCorrect} XP. Thi thử nhận XP sau khi
                  nộp bài. Đổi pet vẫn giữ nguyên tiến độ.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {shown?.id === data.activePetId ? (
                    <Link
                      to="/explore?mode=PRACTICE"
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700"
                    >
                      Ôn tập nuôi pet <ArrowRight size={17} />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => choose(species)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white disabled:opacity-60"
                    >
                      {busy && <Loader2 size={16} className="animate-spin" />}
                      {shown ? "Chọn làm bạn đồng hành" : "Đón pet về nhà"}
                    </button>
                  )}
                  <Link
                    to="/explore?mode=MOCK_EXAM"
                    className="inline-flex min-h-11 items-center rounded-xl border border-indigo-200 px-4 text-sm font-semibold text-indigo-700 dark:border-indigo-700 dark:text-indigo-200"
                  >
                    Thi thử
                  </Link>
                </div>
              </div>
            </section>
            <p
              role="status"
              className="mb-3 text-sm text-emerald-700 dark:text-emerald-300"
            >
              {notice}
            </p>
            {mutationError && (
              <p
                role="alert"
                className="mb-4 text-sm text-red-700 dark:text-red-300"
              >
                {mutationError}
              </p>
            )}
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-bold">Bạn muốn học cùng ai?</h2>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Đã đón {data.pets.length}/{data.catalog.length} người bạn
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {data.catalog.map((item) => {
                const owned = data.pets.find((p) => p.species === item.id),
                  selected = owned?.id === data.activePetId;
                return (
                  <article
                    key={item.id}
                    className={`overflow-hidden rounded-2xl border p-3 ${species === item.id ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30" : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"}`}
                  >
                    <button
                      type="button"
                      aria-label={`Xem ${item.name}`}
                      aria-pressed={species === item.id}
                      onClick={() => setPreview(item.id)}
                      className="w-full rounded-xl text-left"
                    >
                      <PetPortrait
                        species={item.id}
                        className="mx-auto h-24 w-24"
                      />
                      <h3 className="mt-2 text-sm font-bold">{item.name}</h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {owned
                          ? `Cấp ${owned.level} · ${owned.xp} XP`
                          : "Chưa đón về"}
                      </p>
                    </button>
                    <button
                      type="button"
                      disabled={busy || selected}
                      onClick={() => choose(item.id)}
                      className={`mt-3 flex min-h-11 w-full items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold disabled:cursor-default ${selected ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-100" : "bg-slate-100 text-slate-700 hover:bg-indigo-100 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200"}`}
                    >
                      {selected ? (
                        <>
                          <Check size={14} /> Đang nuôi
                        </>
                      ) : owned ? (
                        "Chọn pet"
                      ) : (
                        "Đón về"
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
            <p className="mt-6 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Mốc trưởng thành: 100 XP nhận khăn, 300 XP nhận kính, 700 XP nhận
              mũ học giả. Bạn đồng hành của bài đang làm được giữ cố định đến
              hết phiên.
            </p>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
