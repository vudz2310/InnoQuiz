import { StatusCodes } from "http-status-codes";
import { categoryService } from "../services/category.service.js";

export const categoryController = {
  /**
   * Public: Lấy danh sách Môn học / Category công khai
   */
  async getCategories(req, res, next) {
    try {
      const categories = await categoryService.getAllCategories();
      return res.status(StatusCodes.OK).json({
        success: true,
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Admin: Lấy danh sách Môn học kèm phân trang, tìm kiếm, lọc theo ngành
   */
  async getAdminCategories(req, res, next) {
    try {
      const { search, majorId, status, page, limit } = req.query;
      const result = await categoryService.getAdminCategories({
        search,
        majorId,
        status,
        page,
        limit,
      });
      return res.status(StatusCodes.OK).json({
        success: true,
        data: result.items,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Admin: Xem chi tiết Môn học
   */
  async getCategoryById(req, res, next) {
    try {
      const { id } = req.params;
      const category = await categoryService.getCategoryById(id);
      return res.status(StatusCodes.OK).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Admin: Tạo Môn học mới
   */
  async createCategory(req, res, next) {
    try {
      const newCategory = await categoryService.createCategory(req.body);
      return res.status(StatusCodes.CREATED).json({
        success: true,
        message: "Tạo môn học mới thành công!",
        data: newCategory,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Admin: Cập nhật thông tin Môn học
   */
  async updateCategory(req, res, next) {
    try {
      const { id } = req.params;
      const updatedCategory = await categoryService.updateCategory(id, req.body);
      return res.status(StatusCodes.OK).json({
        success: true,
        message: "Cập nhật thông tin môn học thành công!",
        data: updatedCategory,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Admin: Xóa Môn học
   */
  async deleteCategory(req, res, next) {
    try {
      const { id } = req.params;
      const result = await categoryService.deleteCategory(id);
      return res.status(StatusCodes.OK).json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Admin: Nhập Môn học hàng loạt
   */
  async bulkImportCategories(req, res, next) {
    try {
      const { items, updateExisting } = req.body;
      const result = await categoryService.bulkImportCategories({
        items,
        updateExisting,
      });
      return res.status(StatusCodes.OK).json({
        success: true,
        message: `Đã xử lý nhập môn học: tạo mới ${result.created}, cập nhật ${result.updated}, bỏ qua ${result.skipped}.`,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};
