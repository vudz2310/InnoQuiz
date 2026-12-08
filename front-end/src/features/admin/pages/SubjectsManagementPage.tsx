import React, { useEffect, useState, useMemo } from "react";
import { subjectApi } from "../../../services/api/Subject.api";
import { majorApi } from "../../../services/api/Major.api";
import type { Subject, Major, CreateSubjectPayload } from "../../../types/academic.interface";
import { useNotification } from "../../../components/Notification";
import {
  BookOpen,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  AlertTriangle,
  GraduationCap,
  Layers,
  Sparkles,
  X,
  FileCheck,
  Building2,
  BookMarked,
} from "lucide-react";
import { ImportSubjectsModal } from "../components/ImportSubjectsModal";
import { Pagination } from "../../../components/ui/pagination";
import { SearchableSelect } from "../../../components/ui/searchable-select";

export const SubjectsManagementPage: React.FC = () => {
  const { showSuccess, showError, showWarning } = useNotification();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Filters
  const [search, setSearch] = useState<string>("");
  const [majorFilter, setMajorFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);
  const [deletingLoading, setDeletingLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Form state
  const [formData, setFormData] = useState<CreateSubjectPayload>({
    code: "",
    name: "",
    description: "",
    credits: 3,
    majorId: "",
    status: "ACTIVE",
  });

  // Tải dữ liệu môn học
  const fetchSubjects = async (page = currentPage, limit = pageSize) => {
    try {
      setLoading(true);
      const res = await subjectApi.getAdminSubjects({
        search: search || undefined,
        majorId: majorFilter || undefined,
        status: statusFilter || undefined,
        page,
        limit,
      });
      setSubjects(res.items);
      setTotalItems(res.total);
      setCurrentPage(res.page);
      setTotalPages(res.totalPages);
    } catch {
      showError("Lỗi tải dữ liệu", "Không thể tải danh sách môn học từ hệ thống.");
    } finally {
      setLoading(false);
    }
  };

  // Tải danh sách chuyên ngành
  const fetchMajors = async () => {
    try {
      const data = await majorApi.getAdminMajors();
      setMajors(data);
    } catch {
      // Ignored
    }
  };

  useEffect(() => {
    fetchMajors();
  }, []);

  useEffect(() => {
    fetchSubjects(1, pageSize);
  }, [majorFilter, statusFilter, pageSize]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSubjects(1, pageSize);
  };

  // Thống kê nhanh
  const stats = useMemo(() => {
    const total = totalItems || subjects.length;
    const generalCount = subjects.filter((s) => !s.majorId).length;
    const specializedCount = subjects.filter((s) => Boolean(s.majorId)).length;
    const totalQuizzes = subjects.reduce((sum, s) => sum + (s.totalQuizzes || 0), 0);
    return { total, generalCount, specializedCount, totalQuizzes };
  }, [subjects, totalItems]);

  // Mở modal tạo môn học mới
  const handleOpenCreateModal = () => {
    setEditingSubject(null);
    setFormData({
      code: "",
      name: "",
      description: "",
      credits: 3,
      majorId: "",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  // Mở modal sửa môn học
  const handleOpenEditModal = (subject: Subject) => {
    setEditingSubject(subject);
    setFormData({
      code: subject.code,
      name: subject.name,
      description: subject.description || "",
      credits: subject.credits || 3,
      majorId: subject.majorId || "",
      status: subject.status,
    });
    setIsModalOpen(true);
  };

  // Lưu môn học (Tạo mới hoặc Cập nhật)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      showWarning("Thiếu tên môn học", "Vui lòng nhập tên môn học!");
      return;
    }

    try {
      setSubmitting(true);
      const payload: CreateSubjectPayload = {
        name: formData.name.trim(),
        code: formData.code?.trim() ? formData.code.trim().toUpperCase() : undefined,
        description: formData.description?.trim() || undefined,
        credits: formData.credits ? Number(formData.credits) : 3,
        majorId: formData.majorId ? formData.majorId : null,
        status: formData.status,
      };

      if (editingSubject) {
        await subjectApi.updateSubject(editingSubject.id, payload);
        showSuccess("Thành công", `Đã cập nhật môn học "${formData.name}".`);
      } else {
        await subjectApi.createSubject(payload);
        showSuccess("Thành công", `Đã thêm môn học mới "${formData.name}".`);
      }

      setIsModalOpen(false);
      fetchSubjects(currentPage, pageSize);
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { message?: string } } };
      showError(
        editingSubject ? "Cập nhật thất bại" : "Tạo mới thất bại",
        apiError.response?.data?.message || "Đã xảy ra lỗi khi lưu môn học."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Xác nhận xóa môn học
  const handleConfirmDelete = async () => {
    if (!deletingSubject) return;

    if ((deletingSubject.totalQuizzes || 0) > 0) {
      showWarning(
        "Không thể xóa môn học",
        `Môn "${deletingSubject.name}" đang có ${deletingSubject.totalQuizzes} đề thi liên kết. Vui lòng chuyển trạng thái sang "Ngừng hoạt động".`
      );
      setDeletingSubject(null);
      return;
    }

    try {
      setDeletingLoading(true);
      const res = await subjectApi.deleteSubject(deletingSubject.id);
      showSuccess("Đã xóa môn học", res.message);
      setDeletingSubject(null);
      fetchSubjects(currentPage, pageSize);
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { message?: string } } };
      showError(
        "Lỗi xóa môn học",
        apiError.response?.data?.message || "Đã xảy ra lỗi khi xóa môn học."
      );
    } finally {
      setDeletingLoading(false);
    }
  };

  // Đổi nhanh trạng thái ACTIVE / INACTIVE
  const handleToggleStatus = async (subject: Subject) => {
    const nextStatus = subject.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      await subjectApi.updateSubject(subject.id, { status: nextStatus });
      showSuccess(
        "Đã đổi trạng thái",
        `Môn "${subject.name}" đã chuyển sang ${nextStatus === "ACTIVE" ? "Đang hoạt động" : "Ngừng hoạt động"}.`
      );
      setSubjects((prev) =>
        prev.map((s) => (s.id === subject.id ? { ...s, status: nextStatus } : s))
      );
    } catch {
      showError("Lỗi", "Không thể thay đổi trạng thái môn học.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Quản lý Môn học & Học phần
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Quản lý danh mục học phần, mã môn học, số tín chỉ và chuyên ngành đào tạo trực thuộc HUBT.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Nút Nhập nhanh */}
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Nhập hàng loạt
          </button>

          {/* Nút Thêm mới */}
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm môn học mới
          </button>
        </div>
      </div>

      {/* Thẻ Thống kê nhanh */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tổng số môn học
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {stats.total}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Học phần đào tạo HUBT</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Môn chuyên ngành
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {stats.specializedCount}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Theo từng ngành học</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Môn đại cương
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {stats.generalCount}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Dùng chung toàn trường</span>
        </div>

        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Đề thi liên kết
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FileCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {stats.totalQuizzes}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Đề thi trong ngân hàng</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-2xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo mã học phần, tên môn học, mô tả..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 flex-1">
            {/* Lọc chuyên ngành */}
            <select
              value={majorFilter}
              onChange={(e) => setMajorFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="">Tất cả chuyên ngành</option>
              <option value="GENERAL">Môn đại cương (Toàn trường)</option>
              {majors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.code} - {m.name}
                </option>
              ))}
            </select>

            {/* Lọc trạng thái */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Ngừng hoạt động</option>
            </select>

            {/* Nút lọc & reset */}
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                Lọc
              </button>
              {(search || majorFilter || statusFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setMajorFilter("");
                    setStatusFilter("");
                  }}
                  className="px-3 py-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  title="Xóa bộ lọc"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Subjects Table */}
      <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50/80 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4 w-12 text-center">STT</th>
                <th className="py-3 px-4 w-36">Mã học phần</th>
                <th className="py-3 px-4">Tên môn học</th>
                <th className="py-3 px-4">Chuyên ngành trực thuộc</th>
                <th className="py-3 px-4 text-center">Số tín chỉ</th>
                <th className="py-3 px-4 text-center">Số đề thi</th>
                <th className="py-3 px-4 text-center">Trạng thái</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                    Đang tải danh sách môn học...
                  </td>
                </tr>
              ) : subjects.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <BookOpen className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                    Không tìm thấy môn học nào phù hợp.
                  </td>
                </tr>
              ) : (
                subjects.map((subject, idx) => {
                  const isActive = subject.status === "ACTIVE";
                  const itemIndex = (currentPage - 1) * pageSize + idx + 1;

                  return (
                    <tr
                      key={subject.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-4 text-center text-slate-400 text-xs">
                        {itemIndex}
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                          {subject.code || "CHƯA CÓ"}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {subject.name}
                        </div>
                        {subject.description && (
                          <div className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                            {subject.description}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {subject.major ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-800/60 text-xs font-semibold">
                            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                            {subject.major.name}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-medium">
                            <Layers className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            Đại cương / Toàn trường
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
                          {subject.credits || 3} tín chỉ
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 font-semibold text-xs text-indigo-600 dark:text-indigo-400">
                          <BookMarked className="w-3.5 h-3.5" />
                          {subject.totalQuizzes || 0} đề thi
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(subject)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                            isActive
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
                          }`}
                          title="Nhấp để đổi trạng thái hoạt động"
                        >
                          {isActive ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Hoạt động
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" />
                              Ngừng HĐ
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(subject)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
                            title="Chỉnh sửa môn học"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingSubject(subject)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Xóa môn học"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalItems > 0 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Hiển thị <strong className="text-slate-800 dark:text-slate-200">{subjects.length}</strong> trên tổng số{" "}
              <strong className="text-slate-800 dark:text-slate-200">{totalItems}</strong> môn học
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(p) => fetchSubjects(p, pageSize)}
            />
          </div>
        )}
      </div>

      {/* Modal Thêm / Chỉnh sửa Môn học */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-[#111827] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-xs">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {editingSubject ? "Chỉnh sửa Môn học" : "Thêm Môn học Mới"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {editingSubject
                      ? `Cập nhật thông tin học phần "${editingSubject.name}"`
                      : "Thêm học phần mới vào chương trình đào tạo HUBT"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
              {/* Tên môn học */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tên môn học (*)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Cơ sở dữ liệu, Lập trình Web..."
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Mã học phần */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Mã học phần
                  </label>
                  <input
                    type="text"
                    placeholder="Ví dụ: CSDL, IT201..."
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono uppercase focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Để trống hệ thống sẽ tự sinh từ tên môn.
                  </span>
                </div>

                {/* Số tín chỉ */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Số tín chỉ
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={formData.credits || 3}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        credits: parseInt(e.target.value, 10) || 3,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Chuyên ngành trực thuộc */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Chuyên ngành đào tạo trực thuộc
                </label>
                <select
                  value={formData.majorId || ""}
                  onChange={(e) => setFormData({ ...formData, majorId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="">(Môn đại cương / Áp dụng toàn trường)</option>
                  {majors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} - {m.name}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Chọn ngành học nếu môn này chỉ dành cho chuyên ngành cụ thể.
                </span>
              </div>

              {/* Trạng thái hoạt động */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Trạng thái môn học
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === "ACTIVE"}
                      onChange={() => setFormData({ ...formData, status: "ACTIVE" })}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Hoạt động (Hiển thị cho SV & GV)</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === "INACTIVE"}
                      onChange={() => setFormData({ ...formData, status: "INACTIVE" })}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Ngừng hoạt động (Tạm ẩn)</span>
                  </label>
                </div>
              </div>

              {/* Mô tả */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mô tả tóm tắt học phần
                </label>
                <textarea
                  rows={3}
                  placeholder="Mô tả mục tiêu môn học, kiến thức cốt lõi..."
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Đang lưu..." : editingSubject ? "Lưu thay đổi" : "Tạo môn học"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Xác nhận Xóa môn học */}
      {deletingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#111827] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Xác nhận Xóa Môn học?
                </h3>
                <p className="text-xs text-slate-500">
                  Hành động này không thể hoàn tác nếu môn học chưa có dữ liệu liên kết.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
              <div>
                Môn học: <strong className="text-slate-900 dark:text-white font-bold">{deletingSubject.name}</strong>
              </div>
              <div>
                Mã học phần: <span className="font-mono font-bold text-indigo-600">{deletingSubject.code}</span>
              </div>
              <div>
                Số đề thi liên kết:{" "}
                <strong className={deletingSubject.totalQuizzes ? "text-rose-600 font-bold" : "text-emerald-600"}>
                  {deletingSubject.totalQuizzes || 0} đề thi
                </strong>
              </div>
            </div>

            {deletingSubject.totalQuizzes && deletingSubject.totalQuizzes > 0 ? (
              <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed font-medium">
                ⚠️ Môn học này đã có <strong>{deletingSubject.totalQuizzes} đề thi</strong> trong hệ thống.
                Hệ thống sẽ từ chối xóa để tránh mất dữ liệu liên kết. Vui lòng chọn <strong>"Ngừng hoạt động"</strong> thay vì xóa.
              </p>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Môn học này chưa có đề thi nào, bạn có thể xóa an toàn khỏi cơ sở dữ liệu.
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingSubject(null)}
                disabled={deletingLoading}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingLoading || (deletingSubject.totalQuizzes || 0) > 0}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deletingLoading ? "Đang xóa..." : "Xác nhận xóa"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nhập Hàng Loạt */}
      {isImportModalOpen && (
        <ImportSubjectsModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          onSuccess={() => fetchSubjects(currentPage, pageSize)}
          existingSubjects={subjects}
          availableMajors={majors}
        />
      )}
    </div>
  );
};

export default SubjectsManagementPage;
