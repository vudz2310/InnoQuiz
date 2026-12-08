import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { getPetProgress, usePetCollection } from "./petProgress";
import PetPortrait from "./PetPortrait";

const PetScene = lazy(() => import("./PetScene"));
export default function StudyPetCard({
  completed = false,
  earnedXp = 0,
  legacy = false,
  sessionPetId,
}: {
  completed?: boolean;
  earnedXp?: number;
  legacy?: boolean;
  sessionPetId?: string | null;
}) {
  const { data, error, loading, signedIn, reload } = usePetCollection();
  const [collapsed, setCollapsed] = useState(false);
  const active = data?.pets.find(
    (p) =>
      p.id === (completed && sessionPetId ? sessionPetId : data.activePetId),
  );
  const species = active?.species ?? "owl";
  const name =
    data?.catalog.find((p) => p.id === species)?.name ??
    "Bạn đồng hành học tập";
  return (
    <section
      aria-label="Pet học tập"
      className="mb-6 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 text-slate-900 dark:border-indigo-900 dark:bg-slate-900 dark:text-white sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">
          {signedIn ? "Pet của tôi" : "Học một chút, lớn thêm một chút"}
        </h2>
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Mở pet học tập" : "Thu gọn pet học tập"}
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900"
        >
          {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
        </button>
      </div>
      {!collapsed &&
        (loading ? (
          <p className="flex items-center gap-2 py-8 text-sm" role="status">
            <Loader2 className="animate-spin" size={18} /> Đang đón bạn đồng
            hành…
          </p>
        ) : error ? (
          <div role="alert" className="py-4">
            <p>{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-2 min-h-11 font-semibold text-indigo-700 dark:text-indigo-300"
            >
              Thử tải lại
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
            <Suspense
              fallback={<PetPortrait species={species} className="h-40 w-40" />}
            >
              <PetScene stage={active?.stage ?? 0} species={species} />
            </Suspense>
            <div className="w-full min-w-0 flex-1">
              <h3 className="text-xl font-extrabold">
                {signedIn ? name : "Chọn người bạn của riêng bạn"}
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {completed
                  ? earnedXp > 0
                    ? `Bạn đã nuôi pet thêm ${earnedXp} XP trong bài này. Mỗi câu đúng là một bước trưởng thành!`
                    : legacy
                      ? "Phiên này bắt đầu trước khi có pet. Bắt đầu bài mới để nhận XP cho bạn đồng hành."
                      : "Tiếp tục ôn tập và thi thử để giúp pet trưởng thành."
                  : "Cú, Mèo, Cáo, Thỏ, Gấu hay Rồng? Chọn một người bạn và cùng nhau chinh phục từng câu hỏi."}
              </p>
              {active && (
                <>
                  <div className="mt-4 flex justify-between gap-2 text-xs font-semibold">
                    <span>
                      Cấp {active.level} · {active.xp} XP
                    </span>
                    <span>
                      {active.nextLevelXp
                        ? `${active.nextLevelXp - active.xp} XP để lên cấp`
                        : "Đã trưởng thành"}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Tiến độ pet"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(getPetProgress(active.xp))}
                    className="mt-2 h-2 overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-700"
                  >
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${getPetProgress(active.xp)}%` }}
                    />
                  </div>
                </>
              )}
              <Link
                to={signedIn ? "/pets" : "/login"}
                className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700"
              >
                {signedIn
                  ? "Thăm nhà pet & bảng xếp hạng"
                  : "Đăng nhập để nuôi pet"}
              </Link>
            </div>
          </div>
        ))}
    </section>
  );
}
