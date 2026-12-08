import React, { useState, useMemo } from "react";
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  X,
  Sparkles,
  ArrowRight,
  BookOpen,
  Plus,
  Trash2,
  Copy,
} from "lucide-react";
import type { Subject, Major } from "../../../types/academic.interface";
import { subjectApi } from "../../../services/api/Subject.api";
import { useNotification } from "../../../components/Notification";

interface ImportSubjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  existingSubjects: Subject[];
  availableMajors: Major[];
}

interface QuickSubjectRow {
  id: string;
  code: string;
  name: string;
  credits: number;
  majorId: string;
  status: "ACTIVE" | "INACTIVE";
}

export const ImportSubjectsModal: React.FC<ImportSubjectsModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  existingSubjects,
  availableMajors,
}) => {
  const { showSuccess, showError, showWarning } = useNotification();

  const [activeTab, setActiveTab] = useState<"TABLE" | "PASTE">("TABLE");
  const [updateExisting, setUpdateExisting] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Tab 1: Nhập bảng tương tác
  const [rows, setRows] = useState<QuickSubjectRow[]>([
    {
      id: "row-1",
      code: "CSDL",
      name: "Cơ sở dữ liệu",
      credits: 3,
      majorId: availableMajors[0]?.id || "",
      status: "ACTIVE",
    },
    {
      id: "row-2",
      code: "CTDL",
      name: "Cấu trúc dữ liệu và giải thuật",
      credits: 3,
      majorId: availableMajors[0]?.id || "",
      status: "ACTIVE",
    },
  ]);

  // Tab 2: Dán văn bản CSV / nhiều dòng
  const [rawText, setRawText] = useState<string>("");

  // Map mã môn đã tồn tại để tra cứu nhanh O(1)
  const existingCodesSet = useMemo(() => {
    return new Set(existingSubjects.map((s) => s.code.toUpperCase().trim()));
  }, [existingSubjects]);

  // Map mã ngành -> Major ID
  const majorCodeMap = useMemo(() => {
    const map = new Map<string, string>();
    availableMajors.forEach((m) => {
      map.set(m.code.toUpperCase().trim(), m.id);
      map.set(m.name.toLowerCase().trim(), m.id);
      map.set(m.id, m.id);
    });
    return map;
  }, [availableMajors]);

  // Thêm dòng mới vào bảng
  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}-${prev.length + 1}`,
        code: "",
        name: "",
        credits: 3,
        majorId: availableMajors[0]?.id || "",
        status: "ACTIVE",
      },
    ]);
  };

  // Cập nhật dòng
  const handleUpdateRow = <K extends keyof QuickSubjectRow>(
    index: number,
    field: K,
    value: QuickSubjectRow[K]
  ) => {
    setRows((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  // Xóa dòng
  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) {
      showWarning("Không thể xóa", "Cần giữ lại ít nhất 1 dòng môn học!");
      return;
    }
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Phân tích văn bản dán từ Excel / CSV
  const parsedFromText = useMemo(() => {
    if (!rawText.trim()) return [];
    const lines = rawText.split("\n");
    const result: Array<{
      code: string;
      name: string;
      credits: number;
      majorId: string;
      status: "ACTIVE" | "INACTIVE";
      isDuplicate: boolean;
    }> = [];

    lines.forEach((line) => {
      const cleanLine = line.trim();
      if (!cleanLine) return;

      // Hỗ trợ phân cách bằng dấu phẩy (,), tab (\t) hoặc chấm phẩy (;)
      const parts = cleanLine.includes("\t")
        ? cleanLine.split("\t")
        : cleanLine.includes(";")
        ? cleanLine.split(";")
        : cleanLine.split(",");

      const code = (parts[0] || "").trim().toUpperCase();
      const name = (parts[1] || "").trim();
      const credits = parseInt(parts[2]?.trim() || "3", 10) || 3;
      const majorRaw = (parts[3] || "").trim().toUpperCase();

      let majorId = "";
      if (majorRaw && majorCodeMap.has(majorRaw)) {
        majorId = majorCodeMap.get(majorRaw) || "";
      }

      if (name) {
        result.push({
          code: code || `MH${result.length + 1}`,
          name,
          credits,
          majorId,
          status: "ACTIVE",
          isDuplicate: existingCodesSet.has(code),
        });
      }
    });

    return result;
  }, [rawText, existingCodesSet, majorCodeMap]);

  // Áp dụng văn bản đã dán vào bảng
  const handleApplyPastedText = () => {
    if (parsedFromText.length === 0) {
      showWarning("Không có dữ liệu", "Vui lòng nhập hoặc dán danh sách môn học hợp lệ!");
      return;
    }

    const newRows: QuickSubjectRow[] = parsedFromText.map((item, idx) => ({
      id: `pasted-${Date.now()}-${idx}`,
      code: item.code,
      name: item.name,
      credits: item.credits,
      majorId: item.majorId,
      status: item.status,
    }));

    setRows(newRows);
    setActiveTab("TABLE");
    showSuccess("Đã nhận diện", `Đã trích xuất ${newRows.length} môn học vào bảng chỉnh sửa.`);
  };

  // Thực hiện submit nhập hàng loạt
  const handleSubmit = async () => {
    // Lấy dữ liệu từ tab tương ứng
    const itemsToSubmit = rows.filter((r) => r.name.trim().length > 0);

    if (itemsToSubmit.length === 0) {
      showWarning("Thiếu thông tin", "Vui lòng nhập ít nhất 1 môn học có tên hợp lệ!");
      return;
    }

    // Kiểm tra mã môn
    for (let i = 0; i < itemsToSubmit.length; i++) {
      const item = itemsToSubmit[i];
      if (!item.name.trim()) {
        showWarning("Thiếu tên môn học", `Dòng số ${i + 1} chưa có tên môn học!`);
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        items: itemsToSubmit.map((r) => ({
          code: r.code ? r.code.trim().toUpperCase() : undefined,
          name: r.name.trim(),
          credits: r.credits || 3,
          majorId: r.majorId || undefined,
          status: r.status,
        })),
        updateExisting,
      };

      const res = await subjectApi.bulkImportSubjects(payload);
      showSuccess(
        "Nhập môn học thành công!",
        `Đã tạo mới ${res.created} môn học${
          res.updated > 0 ? `, cập nhật ${res.updated} môn` : ""
        }${res.skipped > 0 ? `, bỏ qua ${res.skipped} môn trùng` : ""}.`
      );

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { message?: string } } };
      showError(
        "Lỗi nhập môn học",
        apiError.response?.data?.message || "Đã xảy ra lỗi trong quá trình lưu môn học."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                Nhập Môn Học Nhanh Hàng Loạt
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                  HUBT Batch
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Thêm nhiều môn học cùng lúc hoặc dán trực tiếp danh sách từ Excel, Word, Google Sheets.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 py-3 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("TABLE")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "TABLE"
                  ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Bảng danh sách ({rows.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("PASTE")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "PASTE"
                  ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Dán văn bản từ Excel</span>
            </button>
          </div>

          {activeTab === "TABLE" && (
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm dòng
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === "TABLE" ? (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 w-12 text-center">STT</th>
                      <th className="py-2.5 px-3 w-36">Mã học phần</th>
                      <th className="py-2.5 px-3">Tên môn học (*)</th>
                      <th className="py-2.5 px-3 w-28">Số tín chỉ</th>
                      <th className="py-2.5 px-3 w-48">Chuyên ngành</th>
                      <th className="py-2.5 px-3 w-16 text-center">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.map((row, idx) => {
                      const isDuplicate = existingCodesSet.has(row.code.toUpperCase().trim());
                      return (
                        <tr
                          key={row.id}
                          className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors"
                        >
                          <td className="py-2.5 px-3 text-center text-slate-400 font-medium">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              value={row.code}
                              onChange={(e) => handleUpdateRow(idx, "code", e.target.value.toUpperCase())}
                              placeholder="VD: CSDL"
                              className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold uppercase focus:outline-none focus:ring-1 ${
                                isDuplicate
                                  ? "border-amber-400 bg-amber-50/40 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300"
                                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                              }`}
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="text"
                              value={row.name}
                              onChange={(e) => handleUpdateRow(idx, "name", e.target.value)}
                              placeholder="VD: Cơ sở dữ liệu"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-indigo-500"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <input
                              type="number"
                              min={1}
                              max={10}
                              value={row.credits}
                              onChange={(e) =>
                                handleUpdateRow(idx, "credits", parseInt(e.target.value, 10) || 3)
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs text-center font-bold focus:outline-none focus:border-indigo-500"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <select
                              value={row.majorId}
                              onChange={(e) => handleUpdateRow(idx, "majorId", e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-indigo-500"
                            >
                              <option value="">(Đại cương / Toàn trường)</option>
                              {availableMajors.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.code} - {m.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(idx)}
                              className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Tổng cộng: <strong className="text-slate-900 dark:text-white">{rows.length} môn học</strong>
                </span>
                <span className="text-[11px] text-slate-400">
                  (*) Nhập mã môn học để hệ thống tự động kiểm tra trùng lặp.
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 text-xs text-indigo-900 dark:text-indigo-300 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Hướng dẫn dán dữ liệu:
                </div>
                <p>
                  Mỗi dòng là 1 môn học. Định dạng:{" "}
                  <code className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60 font-mono font-bold">
                    Mã môn, Tên môn, Số tín chỉ, Mã ngành
                  </code>
                </p>
                <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                  Ví dụ: <code>CSDL, Cơ sở dữ liệu, 3, CNTT</code> hoặc <code>TCC, Toán cao cấp A1, 3, </code> (để trống mã ngành nếu là môn đại cương).
                </p>
              </div>

              <div>
                <textarea
                  rows={8}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={`CSDL, Cơ sở dữ liệu, 3, CNTT\nCTDL, Cấu trúc dữ liệu và giải thuật, 3, CNTT\nWEB, Lập trình ứng dụng Web, 3, KTPM\nNLKT, Nguyên lý kế toán, 3, KT\nTCC, Toán cao cấp A1, 3, `}
                  className="w-full p-4 text-xs font-mono rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              {parsedFromText.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-xs flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Nhận diện được: <strong className="text-indigo-600 dark:text-indigo-400">{parsedFromText.length} môn học</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleApplyPastedText}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <span>Chuyển vào Bảng chỉnh sửa</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Option xử lý trùng */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Xử lý khi phát hiện môn học đã tồn tại trong hệ thống:</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs ml-6">
              <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="subject_duplicate_strategy"
                  checked={!updateExisting}
                  onChange={() => setUpdateExisting(false)}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span>Bỏ qua môn trùng (chỉ tạo các môn mới chưa có)</span>
              </label>

              <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="subject_duplicate_strategy"
                  checked={updateExisting}
                  onChange={() => setUpdateExisting(true)}
                  className="text-indigo-600 focus:ring-indigo-500"
                />
                <span>Cập nhật lại thông tin (tên, tín chỉ, ngành) cho môn trùng</span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Dự kiến lưu: <strong className="text-slate-900 dark:text-white font-bold">{rows.length} môn học</strong>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || rows.length === 0}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? "Đang lưu môn học..." : `Lưu ${rows.length} môn học`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
