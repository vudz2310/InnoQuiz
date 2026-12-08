import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Trophy } from "lucide-react";
import { petApi } from "../../services/api/Pet.api";
import type { PetLeaderboard as LeaderboardData } from "./pet.types";
import PetPortrait from "./PetPortrait";

export default function PetLeaderboard() {
  const [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<{
    page: number;
    retry: number;
    data: LeaderboardData | null;
    error: boolean;
  } | null>(null);
  useEffect(() => {
    let disposed = false;
    petApi
      .leaderboard(page)
      .then((data) => {
        if (!disposed) setResponse({ page, retry, data, error: false });
      })
      .catch(() => {
        if (!disposed) setResponse({ page, retry, data: null, error: true });
      });
    return () => {
      disposed = true;
    };
  }, [page, retry]);
  const current =
    response?.page === page && response.retry === retry ? response : null;
  if (!current)
    return (
      <p role="status" className="flex items-center gap-2 py-16">
        <Loader2 className="animate-spin" size={20} /> Đang tải bảng xếp hạng…
      </p>
    );
  if (current.error || !current.data)
    return (
      <div role="alert" className="py-12">
        <p>Chưa tải được bảng xếp hạng.</p>
        <button
          type="button"
          onClick={() => setRetry((v) => v + 1)}
          className="mt-3 min-h-11 rounded-xl border px-4 font-semibold"
        >
          Thử lại
        </button>
      </div>
    );
  const data = current.data;
  return (
    <section aria-label="Bảng xếp hạng người nuôi pet" className="py-5">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold">Cùng nhau chăm học</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Xếp hạng theo tổng XP của tất cả pet. Bằng XP, cùng thứ hạng.
          </p>
        </div>
        <Trophy className="hidden text-amber-500 sm:block" size={36} />
      </div>
      {data.me && (
        <p className="mb-5 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
          Bạn đang ở <strong>hạng {data.me.rank}</strong> với{" "}
          <strong>{data.me.xp.toLocaleString("vi-VN")} XP</strong>. Mỗi câu đúng
          đều có ý nghĩa.
        </p>
      )}
      {!data.items.length ? (
        <p className="py-10 text-center text-slate-500">
          Chưa có người nuôi pet. Hãy trở thành người đầu tiên!
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">
              Bảng xếp hạng pet, {data.total} người tham gia
            </caption>
            <thead className="bg-slate-50 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th scope="col" className="p-4">
                  Hạng
                </th>
                <th scope="col" className="p-4">
                  Người nuôi
                </th>
                <th scope="col" className="p-4 text-right">
                  Tổng XP
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((row) => (
                <tr
                  key={row.id}
                  className={`border-t border-slate-100 dark:border-slate-800 ${row.isMe ? "bg-indigo-50/60 dark:bg-indigo-950/40" : ""}`}
                >
                  <td className="p-4 font-bold tabular-nums">{row.rank}</td>
                  <th scope="row" className="px-2 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      <PetPortrait
                        species={row.species ?? "owl"}
                        className="h-12 w-12 shrink-0"
                      />
                      <span className="max-w-40 break-words">
                        {row.name}
                        {row.isMe && (
                          <span className="ml-1 text-xs text-indigo-600 dark:text-indigo-300">
                            (bạn)
                          </span>
                        )}
                      </span>
                    </div>
                  </th>
                  <td className="whitespace-nowrap p-4 text-right font-bold tabular-nums">
                    {row.xp.toLocaleString("vi-VN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-5 flex items-center justify-between gap-3 text-sm">
        <span className="text-slate-500 dark:text-slate-400">
          {data.total} người nuôi · Trang {page}/{Math.max(1, data.totalPages)}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Trang xếp hạng trước"
            disabled={page <= 1}
            onClick={() => setPage((v) => v - 1)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-40"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-label="Trang xếp hạng tiếp theo"
            disabled={page >= data.totalPages}
            onClick={() => setPage((v) => v + 1)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-40"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
