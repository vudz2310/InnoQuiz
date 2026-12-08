import { privateApi, publicApi } from "../../utils/axiosInstance";
import type {
  Subject,
  CreateSubjectPayload,
  BulkImportSubjectsPayload,
  BulkImportSubjectsResponse,
} from "../../types/academic.interface";

export const subjectApi = {
  /**
   * Admin: Lấy danh sách môn học có tìm kiếm, lọc theo ngành, trạng thái và phân trang
   */
  async getAdminSubjects(params?: {
    search?: string;
    majorId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: Subject[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { data } = await privateApi.get("/admin/subjects", { params });
    return {
      items: data.data || [],
      total: data.pagination?.total ?? (data.data?.length || 0),
      page: data.pagination?.page ?? 1,
      limit: data.pagination?.limit ?? (data.data?.length || 10),
      totalPages: data.pagination?.totalPages ?? 1,
    };
  },

  /**
   * Admin: Xem chi tiết môn học
   */
  async getSubjectById(id: string): Promise<Subject> {
    const { data } = await privateApi.get(`/admin/subjects/${id}`);
    return data.data;
  },

  /**
   * Admin: Tạo môn học mới
   */
  async createSubject(payload: CreateSubjectPayload): Promise<Subject> {
    const { data } = await privateApi.post("/admin/subjects", payload);
    return data.data;
  },

  /**
   * Admin: Cập nhật thông tin môn học
   */
  async updateSubject(id: string, payload: Partial<CreateSubjectPayload>): Promise<Subject> {
    const { data } = await privateApi.patch(`/admin/subjects/${id}`, payload);
    return data.data;
  },

  /**
   * Admin: Xóa môn học
   */
  async deleteSubject(id: string): Promise<{ success: boolean; message: string }> {
    const { data } = await privateApi.delete(`/admin/subjects/${id}`);
    return data;
  },

  /**
   * Admin: Nhập danh sách môn học hàng loạt
   */
  async bulkImportSubjects(payload: BulkImportSubjectsPayload): Promise<BulkImportSubjectsResponse> {
    const { data } = await privateApi.post("/admin/subjects/bulk-import", payload);
    return data.data;
  },

  /**
   * Public: Lấy danh sách môn học công khai
   */
  async getPublicSubjects(): Promise<Subject[]> {
    const { data } = await publicApi.get("/categories");
    return data.data || [];
  },
};
