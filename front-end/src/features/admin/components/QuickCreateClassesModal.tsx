import React, { useState, useMemo, useEffect } from "react";
import {
  Zap,
  Plus,
  Trash2,
  Copy,
  Eye,
  CheckCircle2,
  AlertTriangle,
  X,
  Layers,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Filter,
} from "lucide-react";
import type { AcademicClass, Major } from "../../../types/academic.interface";
import { academicClassApi } from "../../../services/api/AcademicClass.api";
import { useNotification } from "../../../components/Notification";

interface QuickCreateClassesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  majors: Major[];
  existingClasses: AcademicClass[];
}

interface ClassConfigRow {
  id: string;
  majorId: string;
  cohort: string;
  count: number;
  codePrefix: string;
  namePrefix: string;
  useSameNameAsCode: boolean;
  startNumber: number;
  digits: number; // 2 -> 01, 02... | 1 -> 1, 2...
  status: "ACTIVE" | "INACTIVE";
  allowRegistration: boolean;
}

interface GeneratedClassItem {
  id: string;
  code: string;
  name: string;
  majorId: string;
  majorName: string;
  majorCode: string;
  cohort: string;
  status: "ACTIVE" | "INACTIVE";
  allowRegistration: boolean;
  isDuplicate: boolean;
}

const STANDARD_COHORTS = [
  "K32",
  "K31",
  "K30",
  "K29",
  "K28",
  "K27",
  "K26",
  "K25",
  "K24",
  "K23",
  "K22",
  "K21",
  "K20",
];

export const QuickCreateClassesModal: React.FC<QuickCreateClassesModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  majors,
  existingClasses,
}) => {
  const { showSuccess, showError, showWarning } = useNotification();

  // Danh sách các khóa khả dụng
  const cohortOptions = useMemo(() => {
    const existing = existingClasses
      .map((c) => c.cohort?.trim())
      .filter((c): c is string => Boolean(c && c.length > 0));
    const set = new Set<string>();
    existing.forEach((c) => set.add(c));
    STANDARD_COHORTS.forEach((c) => set.add(c));
    return Array.from(set).sort((a, b) => {
      const numA = parseInt(a.replace(/\D/g, ""), 10) || 0;
      const numB = parseInt(b.replace(/\D/g, ""), 10) || 0;
      return numB - numA;
    });
  }, [existingClasses]);

  // Set các mã lớp đã có trong hệ thống để tra cứu nhanh O(1)
  const existingCodesSet = useMemo(() => {
    return new Set(existingClasses.map((c) => c.code.toUpperCase().trim()));
  }, [existingClasses]);

  // Khởi tạo hàng cấu hình mặc định đầu tiên
  const initialRow = useMemo<ClassConfigRow>(() => {
    const defaultMajor = majors[0];
    const defaultCohort = cohortOptions[0] || "K28";
    const cohortNumber = defaultCohort.replace(/\D/g, "") || "28";
    const prefix = defaultMajor ? `${defaultMajor.code}${cohortNumber}.` : `PM${cohortNumber}.`;

    return {
      id: `row-${Date.now()}-1`,
      majorId: defaultMajor?.id || "",
      cohort: defaultCohort,
      count: 40,
      codePrefix: prefix,
      namePrefix: prefix,
      useSameNameAsCode: true,
      startNumber: 1,
      digits: 2,
      status: "ACTIVE",
      allowRegistration: true,
    };
  }, [majors, cohortOptions]);

  const [rows, setRows] = useState<ClassConfigRow[]>([initialRow]);
  const [activeTab, setActiveTab] = useState<"CONFIG" | "PREVIEW">("CONFIG");
  const [updateExisting, setUpdateExisting] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [previewFilter, setPreviewFilter] = useState<"ALL" | "VALID" | "DUPLICATE">("ALL");
  const [previewSearch, setPreviewSearch] = useState<string>("");

  // Map major ID -> Major object
  const majorMap = useMemo(() => {
    const map = new Map<string, Major>();
    majors.forEach((m) => map.set(m.id, m));
    return map;
  }, [majors]);

  // Tự động gán ngành học & prefix mặc định khi danh sách chuyên ngành được load
  useEffect(() => {
    if (isOpen && majors.length > 0 && rows.length === 1 && !rows[0].majorId) {
      const defaultMajor = majors[0];
      const defaultCohort = cohortOptions[0] || "K28";
      const cohortNumber = defaultCohort.replace(/\D/g, "") || "28";
      const prefix = `${defaultMajor.code}${cohortNumber}.`;
      setRows([
        {
          id: `row-${Date.now()}-1`,
          majorId: defaultMajor.id,
          cohort: defaultCohort,
          count: 40,
          codePrefix: prefix,
          namePrefix: prefix,
          useSameNameAsCode: true,
          startNumber: 1,
          digits: 2,
          status: "ACTIVE",
          allowRegistration: true,
        },
      ]);
    }
  }, [isOpen, majors, cohortOptions]);

  // Thêm dòng cấu hình mới
  const handleAddRow = () => {
    const defaultMajor = majors[0];
    const defaultCohort = rows[rows.length - 1]?.cohort || cohortOptions[0] || "K28";
    const cohortNumber = defaultCohort.replace(/\D/g, "") || "28";
    const prefix = defaultMajor ? `${defaultMajor.code}${cohortNumber}.` : `PM${cohortNumber}.`;

    const newRow: ClassConfigRow = {
      id: `row-${Date.now()}-${rows.length + 1}`,
      majorId: defaultMajor?.id || "",
      cohort: defaultCohort,
      count: 20,
      codePrefix: prefix,
      namePrefix: prefix,
      useSameNameAsCode: true,
      startNumber: 1,
      digits: 2,
      status: "ACTIVE",
      allowRegistration: true,
    };
    setRows((prev) => [...prev, newRow]);
  };

  // Nhân bản dòng cấu hình
  const handleDuplicateRow = (index: number) => {
    const target = rows[index];
    if (!target) return;
    const duplicated: ClassConfigRow = {
      ...target,
      id: `row-${Date.now()}-${Math.random()}`,
    };
    const next = [...rows];
    next.splice(index + 1, 0, duplicated);
    setRows(next);
  };

  // Xóa dòng cấu hình
  const handleRemoveRow = (index: number) => {
    if (rows.length <= 1) {
      showWarning("Không thể xóa", "Cần giữ lại ít nhất 1 cấu hình tạo lớp!");
      return;
    }
    setRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Cập nhật giá trị trường trong dòng
  const handleUpdateRow = <K extends keyof ClassConfigRow>(
    index: number,
    field: K,
    value: ClassConfigRow[K]
  ) => {
    setRows((prev) => {
      const next = [...prev];
      const target = { ...next[index], [field]: value };

      // Tự động điều chỉnh gợi ý prefix khi đổi Ngành hoặc Khóa
      if (field === "majorId" || field === "cohort") {
        const major = majorMap.get(target.majorId);
        const cohortNum = target.cohort.replace(/\D/g, "") || "28";
        if (major && target.useSameNameAsCode) {
          const suggestedPrefix = `${major.code}${cohortNum}.`;
          target.codePrefix = suggestedPrefix;
          target.namePrefix = suggestedPrefix;
        }
      }

      // Nếu tick "Dùng mã làm tên" thì đồng bộ namePrefix theo codePrefix
      if (field === "codePrefix" && target.useSameNameAsCode) {
        target.namePrefix = String(value);
      }

      if (field === "useSameNameAsCode" && value === true) {
        target.namePrefix = target.codePrefix;
      }

      next[index] = target;
      return next;
    });
  };

  // Sinh danh sách các lớp dự kiến (Real-time Generator)
  const generatedClasses = useMemo<GeneratedClassItem[]>(() => {
    const list: GeneratedClassItem[] = [];
    const internalCodes = new Set<string>();

    rows.forEach((row, rowIdx) => {
      const major = majorMap.get(row.majorId);
      const majorName = major ? major.name : "Chưa chọn ngành";
      const majorCode = major ? major.code : "N/A";
      const count = Math.max(1, Math.min(row.count || 1, 200)); // Giới hạn tối đa 200 lớp / 1 cấu hình
      const start = Math.max(1, row.startNumber || 1);
      const digits = Math.max(1, Math.min(row.digits || 2, 4));

      for (let i = 0; i < count; i++) {
        const num = start + i;
        const formattedNum = String(num).padStart(digits, "0");
        const code = `${(row.codePrefix || "LOP.").trim()}${formattedNum}`.toUpperCase();
        const name = row.useSameNameAsCode || !row.namePrefix.trim()
          ? code
          : `${row.namePrefix.trim()}${formattedNum}`;

        const isDuplicateInDb = existingCodesSet.has(code);
        const isDuplicateInBatch = internalCodes.has(code);
        const isDuplicate = isDuplicateInDb || isDuplicateInBatch;

        internalCodes.add(code);

        list.push({
          id: `gen-${rowIdx}-${i}-${code}`,
          code,
          name,
          majorId: row.majorId,
          majorName,
          majorCode,
          cohort: row.cohort,
          status: row.status,
          allowRegistration: row.allowRegistration,
          isDuplicate,
        });
      }
    });

    return list;
  }, [rows, majorMap, existingCodesSet]);

  // Thống kê tổng hợp
  const stats = useMemo(() => {
    const total = generatedClasses.length;
    const duplicates = generatedClasses.filter((c) => c.isDuplicate).length;
    const valid = total - duplicates;
    const majorsCount = new Set(rows.map((r) => r.majorId).filter(Boolean)).size;
    const cohortsCount = new Set(rows.map((r) => r.cohort).filter(Boolean)).size;

    return { total, duplicates, valid, majorsCount, cohortsCount };
  }, [generatedClasses, rows]);

  // Lọc danh sách xem trước
  const filteredPreviewClasses = useMemo(() => {
    return generatedClasses.filter((c) => {
      if (previewFilter === "VALID" && c.isDuplicate) return false;
      if (previewFilter === "DUPLICATE" && !c.isDuplicate) return false;
      if (previewSearch.trim()) {
        const q = previewSearch.toLowerCase().trim();
        return (
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.majorName.toLowerCase().includes(q) ||
          c.cohort.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [generatedClasses, previewFilter, previewSearch]);

  // Thực thi tạo lớp hàng loạt
  const handleSubmitBatch = async () => {
    // 1. Kiểm tra tính hợp lệ cơ bản
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.majorId) {
        showWarning("Thiếu thông tin", `Cấu hình số ${i + 1} chưa chọn Chuyên ngành!`);
        setActiveTab("CONFIG");
        return;
      }
      if (!r.codePrefix.trim()) {
        showWarning("Thiếu tiền tố mã lớp", `Cấu hình số ${i + 1} chưa nhập Tiền tố mã lớp!`);
        setActiveTab("CONFIG");
        return;
      }
    }

    if (generatedClasses.length === 0) {
      showWarning("Không có lớp nào", "Vui lòng nhập số lượng lớp hợp lệ cần tạo!");
      return;
    }

    // Nếu có trùng và chưa bật cập nhật
    if (stats.duplicates > 0 && !updateExisting) {
      showWarning(
        "Phát hiện lớp trùng lặp",
        `Có ${stats.duplicates} lớp đã tồn tại trong hệ thống. Các lớp trùng này sẽ bị bỏ qua khi tạo.`
      );
    }

    try {
      setSubmitting(true);

      const items = generatedClasses.map((item) => ({
        code: item.code,
        name: item.name,
        majorId: item.majorId,
        cohort: item.cohort,
        status: item.status,
        allowRegistration: item.allowRegistration,
      }));

      const res = await academicClassApi.bulkImportClasses({
        items,
        updateExisting,
      });

      showSuccess(
        "Tạo lớp nhanh thành công!",
        `Đã tạo mới ${res.created} lớp học${
          res.updated > 0 ? `, cập nhật ${res.updated} lớp` : ""
        }${res.skipped > 0 ? `, bỏ qua ${res.skipped} lớp trùng` : ""}.`
      );

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { message?: string } } };
      showError(
        "Lỗi tạo lớp học",
        apiError.response?.data?.message || "Đã xảy ra lỗi khi tạo danh sách lớp học."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#111827] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-md shadow-purple-500/25">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                Tạo Lớp Học Phần Nhanh (Hàng Loạt)
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  HUBT Batch Generator
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Thiết lập quy tắc sinh tự động danh sách mã lớp & tên lớp theo từng Khoa, Ngành và Khóa học.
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

        {/* Modal Navigation Tabs & Top Stats */}
        <div className="px-6 py-3 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab("CONFIG")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "CONFIG"
                  ? "bg-white dark:bg-[#1F2937] text-purple-600 dark:text-purple-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Cấu hình ngành & lớp ({rows.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("PREVIEW")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === "PREVIEW"
                  ? "bg-white dark:bg-[#1F2937] text-purple-600 dark:text-purple-400 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem trước kết quả ({stats.total})</span>
            </button>
          </div>

          {/* Quick Counter Badges */}
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700">
              Tổng tạo: <strong className="text-purple-600 dark:text-purple-400">{stats.total}</strong> lớp
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-semibold border border-emerald-200 dark:border-emerald-800">
              Hợp lệ: <strong>{stats.valid}</strong>
            </span>
            {stats.duplicates > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 font-semibold border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="w-3 h-3 text-amber-500" />
                Trùng: <strong>{stats.duplicates}</strong>
              </span>
            )}
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: FORM CẤU HÌNH NHIỀU KHOA/LỚP */}
          {activeTab === "CONFIG" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Thêm một hoặc nhiều cấu hình để tạo đồng thời danh sách lớp cho nhiều Khoa / Ngành khác nhau:
                </div>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200 dark:border-purple-800 shadow-2xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Thêm ngành / cấu hình khác</span>
                </button>
              </div>

              {/* Rows List */}
              <div className="space-y-4">
                {rows.map((row, index) => {
                  const cohortNum = row.cohort.replace(/\D/g, "") || "28";
                  const sampleCode1 = `${row.codePrefix || "LOP."}${String(row.startNumber).padStart(row.digits, "0")}`;
                  const sampleCode2 = `${row.codePrefix || "LOP."}${String(row.startNumber + 1).padStart(row.digits, "0")}`;
                  const sampleCodeEnd = `${row.codePrefix || "LOP."}${String(row.startNumber + Math.max(0, row.count - 1)).padStart(row.digits, "0")}`;

                  return (
                    <div
                      key={row.id}
                      className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4 relative group hover:border-purple-300 dark:hover:border-purple-800/80 transition-all"
                    >
                      {/* Row Header & Actions */}
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-extrabold text-xs flex items-center justify-center">
                            #{index + 1}
                          </span>
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                            Cấu hình nhóm lớp
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDuplicateRow(index)}
                            title="Nhân bản cấu hình này"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          {rows.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(index)}
                              title="Xóa cấu hình này"
                              className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Main Grid: Major, Cohort, Count */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                        {/* 1. Chọn Ngành học */}
                        <div className="sm:col-span-5 space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                            <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
                            Chuyên ngành / Khoa đào tạo <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={row.majorId}
                            onChange={(e) => handleUpdateRow(index, "majorId", e.target.value)}
                            className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 cursor-pointer"
                          >
                            {majors.map((m) => (
                              <option key={m.id} value={m.id}>
                                [{m.code}] {m.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* 2. Chọn Khóa học */}
                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                            Khóa học <span className="text-red-500">*</span>
                          </label>
                          <select
                            value={row.cohort}
                            onChange={(e) => handleUpdateRow(index, "cohort", e.target.value)}
                            className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 cursor-pointer"
                          >
                            {cohortOptions.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* 3. Số lượng lớp cần tạo */}
                        <div className="sm:col-span-4 space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                            Số lớp cần tạo <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              min={1}
                              max={200}
                              value={row.count}
                              onChange={(e) =>
                                handleUpdateRow(
                                  index,
                                  "count",
                                  Math.max(1, parseInt(e.target.value, 10) || 1)
                                )
                              }
                              className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-purple-600 dark:text-purple-400 focus:outline-none focus:border-purple-500"
                              placeholder="Ví dụ: 40"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">
                              lớp
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Pattern Configuration: Code Prefix, Name Prefix, Digits */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                        {/* Tiền tố mã lớp (Code Prefix) */}
                        <div className="sm:col-span-4 space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              Tiền tố mã lớp <span className="text-red-500">*</span>
                            </label>
                            <span className="text-[10px] text-slate-400">Ví dụ: PM28.</span>
                          </div>
                          <input
                            type="text"
                            value={row.codePrefix}
                            onChange={(e) =>
                              handleUpdateRow(index, "codePrefix", e.target.value.toUpperCase())
                            }
                            className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white uppercase focus:outline-none focus:border-purple-500"
                            placeholder="Ví dụ: PM28."
                          />
                        </div>

                        {/* Tiền tố tên lớp (Name Prefix) */}
                        <div className="sm:col-span-5 space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              Tiền tố tên lớp
                            </label>
                            <label className="flex items-center gap-1 text-[11px] text-purple-600 dark:text-purple-400 font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.useSameNameAsCode}
                                onChange={(e) =>
                                  handleUpdateRow(index, "useSameNameAsCode", e.target.checked)
                                }
                                className="rounded text-purple-600 focus:ring-purple-500"
                              />
                              Giống mã lớp
                            </label>
                          </div>
                          <input
                            type="text"
                            value={row.useSameNameAsCode ? row.codePrefix : row.namePrefix}
                            disabled={row.useSameNameAsCode}
                            onChange={(e) => handleUpdateRow(index, "namePrefix", e.target.value)}
                            className={`w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 ${
                              row.useSameNameAsCode ? "opacity-60 cursor-not-allowed bg-slate-100 dark:bg-slate-800" : ""
                            }`}
                            placeholder="Ví dụ: Kỹ thuật phần mềm 28."
                          />
                        </div>

                        {/* Định dạng số (Digits padding: 01.. hay 1..) */}
                        <div className="sm:col-span-3 space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Định dạng đánh số
                          </label>
                          <select
                            value={row.digits}
                            onChange={(e) =>
                              handleUpdateRow(index, "digits", parseInt(e.target.value, 10) || 2)
                            }
                            className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 cursor-pointer"
                          >
                            <option value={2}>2 chữ số (01, 02.. 40)</option>
                            <option value={1}>1 chữ số (1, 2.. 40)</option>
                            <option value={3}>3 chữ số (001, 002..)</option>
                          </select>
                        </div>
                      </div>

                      {/* Live Syntax Preview Chip */}
                      <div className="pt-2 flex flex-wrap items-center gap-2 text-xs bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                        <Sparkles className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                        <span className="font-semibold">Mẫu sẽ sinh:</span>
                        <code className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-mono font-bold text-[11px] border border-purple-200 dark:border-purple-800">
                          {sampleCode1}
                        </code>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <code className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-mono font-bold text-[11px] border border-purple-200 dark:border-purple-800">
                          {sampleCode2}
                        </code>
                        <span className="text-slate-400">...</span>
                        <code className="px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-mono font-bold text-[11px] border border-purple-200 dark:border-purple-800">
                          {sampleCodeEnd}
                        </code>
                        <span className="text-slate-400 text-[11px] ml-auto font-medium">
                          ({row.count} lớp)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Actions of Tab 1 */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm khoa / chuyên ngành khác</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("PREVIEW")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm shadow-purple-500/25 transition-all cursor-pointer"
                >
                  <span>Xem trước danh sách ({stats.total} lớp)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE PREVIEW & DUPLICATE CHECK */}
          {activeTab === "PREVIEW" && (
            <div className="space-y-4">
              {/* Preview Filter & Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Filter className="w-3.5 h-3.5 text-slate-400" />
                    Lọc xem:
                  </span>
                  <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("ALL")}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        previewFilter === "ALL"
                          ? "bg-purple-600 text-white"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                      }`}
                    >
                      Tất cả ({stats.total})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFilter("VALID")}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        previewFilter === "VALID"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                      }`}
                    >
                      Hợp lệ ({stats.valid})
                    </button>
                    {stats.duplicates > 0 && (
                      <button
                        type="button"
                        onClick={() => setPreviewFilter("DUPLICATE")}
                        className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                          previewFilter === "DUPLICATE"
                            ? "bg-amber-600 text-white"
                            : "text-amber-600 hover:text-amber-700"
                        }`}
                      >
                        Trùng lặp ({stats.duplicates})
                      </button>
                    )}
                  </div>
                </div>

                <div className="w-full sm:w-64">
                  <input
                    type="text"
                    value={previewSearch}
                    onChange={(e) => setPreviewSearch(e.target.value)}
                    placeholder="Tìm trong danh sách dự kiến..."
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              {/* Table of Generated Classes */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden max-h-96 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0 z-10 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-300 w-12 text-center">STT</th>
                      <th className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-300">Mã lớp</th>
                      <th className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-300">Tên lớp</th>
                      <th className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-300">Ngành học</th>
                      <th className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-300 text-center">Khóa</th>
                      <th className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-300 text-center">Kiểm tra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredPreviewClasses.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400">
                          Không có lớp học nào thỏa mãn điều kiện lọc.
                        </td>
                      </tr>
                    ) : (
                      filteredPreviewClasses.map((item, idx) => (
                        <tr
                          key={item.id}
                          className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                            item.isDuplicate ? "bg-amber-50/40 dark:bg-amber-950/20" : ""
                          }`}
                        >
                          <td className="py-2 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                          <td className="py-2 px-3 font-mono font-bold text-purple-700 dark:text-purple-300">
                            {item.code}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">
                            {item.name}
                          </td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                            <span className="font-semibold">[{item.majorCode}]</span> {item.majorName}
                          </td>
                          <td className="py-2 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                            {item.cohort}
                          </td>
                          <td className="py-2 px-3 text-center">
                            {item.isDuplicate ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                                <AlertTriangle className="w-2.5 h-2.5" /> Đã tồn tại
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                                <CheckCircle2 className="w-2.5 h-2.5" /> Sẵn sàng
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Duplicate Handling Options */}
              {stats.duplicates > 0 && (
                <div className="p-3.5 bg-amber-50/60 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800/60 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Lựa chọn xử lý cho {stats.duplicates} lớp đã tồn tại trong hệ thống:</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs ml-6">
                    <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="duplicate_strategy"
                        checked={!updateExisting}
                        onChange={() => setUpdateExisting(false)}
                        className="text-purple-600 focus:ring-purple-500"
                      />
                      <span>Bỏ qua lớp trùng (chỉ tạo mới {stats.valid} lớp chưa có)</span>
                    </label>

                    <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="duplicate_strategy"
                        checked={updateExisting}
                        onChange={() => setUpdateExisting(true)}
                        className="text-purple-600 focus:ring-purple-500"
                      />
                      <span>Cập nhật lại thông tin ngành/khóa cho các lớp trùng</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Dự kiến tạo: <strong className="text-slate-900 dark:text-white font-bold">{stats.total} lớp</strong> ({rows.length} cấu hình, {stats.majorsCount} chuyên ngành)
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>

            <button
              type="button"
              onClick={handleSubmitBatch}
              disabled={submitting || stats.total === 0}
              className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-xs font-bold shadow-md shadow-purple-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer ${
                submitting || stats.total === 0 ? "opacity-60 cursor-not-allowed" : "active:scale-98"
              }`}
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>
                {submitting ? "Đang tạo danh sách lớp..." : `Tạo ngay ${stats.total} lớp học`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
