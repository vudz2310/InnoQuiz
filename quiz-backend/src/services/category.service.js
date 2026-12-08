import { StatusCodes } from "http-status-codes";
import { prisma } from "../config/DB.js";
import ApiError from "../utils/ApiError.js";

/**
 * Hàm tạo slug tiếng Việt chuẩn
 */
export const slugify = (text) => {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

export const categoryService = {
  /**
   * Public: Lấy toàn bộ danh sách Category / Môn học đang hoạt động
   */
  async getAllCategories() {
    return await prisma.category.findMany({
      where: {
        status: "ACTIVE",
      },
      select: {
        id: true,
        code: true,
        name: true,
        slug: true,
        description: true,
        credits: true,
        majorId: true,
        status: true,
        major: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        _count: {
          select: {
            quizzes: true,
          },
        },
      },
      orderBy: [
        { code: "asc" },
        { name: "asc" },
      ],
    });
  },

  /**
   * Admin: Lấy danh sách Môn học có phân trang & bộ lọc
   */
  async getAdminCategories({ search = "", majorId = "", status = "", page = 1, limit = 10 } = {}) {
    const where = {};

    if (status && status !== "ALL") {
      where.status = status;
    }

    if (majorId) {
      if (majorId === "GENERAL") {
        where.majorId = null;
      } else {
        where.majorId = majorId;
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { code: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ];
    }

    const take = limit > 0 ? Number(limit) : undefined;
    const skip = limit > 0 && page > 0 ? (Number(page) - 1) * take : undefined;

    const [total, items] = await Promise.all([
      prisma.category.count({ where }),
      prisma.category.findMany({
        where,
        take,
        skip,
        orderBy: [
          { status: "asc" },
          { code: "asc" },
          { name: "asc" },
        ],
        include: {
          major: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
          _count: {
            select: {
              quizzes: true,
            },
          },
        },
      }),
    ]);

    const formattedItems = items.map((cat) => ({
      id: cat.id,
      code: cat.code || cat.slug?.toUpperCase() || "N/A",
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      credits: cat.credits ?? 3,
      majorId: cat.majorId,
      status: cat.status || "ACTIVE",
      major: cat.major,
      totalQuizzes: cat._count?.quizzes ?? 0,
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    }));

    return {
      items: formattedItems,
      total,
      page: Number(page) || 1,
      limit: take || total,
      totalPages: take ? Math.ceil(total / take) : 1,
    };
  },

  /**
   * Admin: Lấy chi tiết Môn học theo ID
   */
  async getCategoryById(id) {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        major: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        quizzes: {
          select: {
            id: true,
            title: true,
            status: true,
            createdAt: true,
            author: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            _count: {
              select: {
                questions: true,
                attempts: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 20,
        },
        _count: {
          select: {
            quizzes: true,
          },
        },
      },
    });

    if (!category) {
      throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy môn học yêu cầu.");
    }

    return {
      ...category,
      code: category.code || category.slug?.toUpperCase() || "N/A",
      totalQuizzes: category._count?.quizzes ?? 0,
    };
  },

  /**
   * Admin: Tạo Môn học mới
   */
  async createCategory(data) {
    const { name, code, description, credits, majorId, status = "ACTIVE" } = data;

    if (!name || !name.trim()) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Tên môn học không được để trống!");
    }

    const trimmedName = name.trim();
    const trimmedCode = (code ? code.trim() : "").toUpperCase();

    // Sinh slug duy nhất
    let baseSlug = slugify(trimmedName) || "mon-hoc";
    let finalSlug = baseSlug;
    let counter = 1;
    while (await prisma.category.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    // Nếu có mã môn học, kiểm tra trùng mã nếu cần
    if (trimmedCode) {
      const existingCode = await prisma.category.findFirst({
        where: { code: trimmedCode },
      });
      if (existingCode) {
        throw new ApiError(
          StatusCodes.CONFLICT,
          `Mã môn học "${trimmedCode}" đã tồn tại trên hệ thống (${existingCode.name})!`
        );
      }
    }

    // Kiểm tra majorId nếu có
    if (majorId) {
      const major = await prisma.major.findUnique({ where: { id: majorId } });
      if (!major) {
        throw new ApiError(StatusCodes.BAD_REQUEST, "Chuyên ngành trực thuộc không tồn tại!");
      }
    }

    const created = await prisma.category.create({
      data: {
        name: trimmedName,
        code: trimmedCode || baseSlug.toUpperCase(),
        slug: finalSlug,
        description: description?.trim() || null,
        credits: credits ? Math.max(1, Math.min(Number(credits), 20)) : 3,
        majorId: majorId || null,
        status: status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      },
      include: {
        major: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
    });

    return {
      ...created,
      totalQuizzes: 0,
    };
  },

  /**
   * Admin: Cập nhật thông tin Môn học
   */
  async updateCategory(id, data) {
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy môn học để cập nhật!");
    }

    const updateData = {};

    if (data.name !== undefined) {
      const trimmedName = data.name.trim();
      if (!trimmedName) {
        throw new ApiError(StatusCodes.BAD_REQUEST, "Tên môn học không được để trống!");
      }
      updateData.name = trimmedName;

      // Cập nhật slug nếu tên đổi và chưa chỉ định slug riêng
      if (trimmedName !== existing.name && !data.slug) {
        let baseSlug = slugify(trimmedName);
        let finalSlug = baseSlug;
        let counter = 1;
        while (true) {
          const check = await prisma.category.findUnique({ where: { slug: finalSlug } });
          if (!check || check.id === id) break;
          finalSlug = `${baseSlug}-${counter++}`;
        }
        updateData.slug = finalSlug;
      }
    }

    if (data.code !== undefined) {
      const trimmedCode = data.code ? data.code.trim().toUpperCase() : null;
      if (trimmedCode && trimmedCode !== existing.code) {
        const checkCode = await prisma.category.findFirst({
          where: { code: trimmedCode, id: { not: id } },
        });
        if (checkCode) {
          throw new ApiError(
            StatusCodes.CONFLICT,
            `Mã môn học "${trimmedCode}" đã được sử dụng bởi môn khác!`
          );
        }
      }
      updateData.code = trimmedCode;
    }

    if (data.slug !== undefined) {
      const trimmedSlug = slugify(data.slug);
      if (trimmedSlug && trimmedSlug !== existing.slug) {
        const checkSlug = await prisma.category.findUnique({ where: { slug: trimmedSlug } });
        if (checkSlug && checkSlug.id !== id) {
          throw new ApiError(StatusCodes.CONFLICT, `Đường dẫn slug "${trimmedSlug}" đã tồn tại!`);
        }
        updateData.slug = trimmedSlug;
      }
    }

    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }

    if (data.credits !== undefined) {
      updateData.credits = data.credits ? Math.max(1, Math.min(Number(data.credits), 20)) : 3;
    }

    if (data.majorId !== undefined) {
      if (data.majorId) {
        const major = await prisma.major.findUnique({ where: { id: data.majorId } });
        if (!major) {
          throw new ApiError(StatusCodes.BAD_REQUEST, "Chuyên ngành trực thuộc không tồn tại!");
        }
        updateData.majorId = data.majorId;
      } else {
        updateData.majorId = null;
      }
    }

    if (data.status !== undefined) {
      updateData.status = data.status === "INACTIVE" ? "INACTIVE" : "ACTIVE";
    }

    const updated = await prisma.category.update({
      where: { id },
      data: updateData,
      include: {
        major: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        _count: {
          select: {
            quizzes: true,
          },
        },
      },
    });

    return {
      ...updated,
      totalQuizzes: updated._count?.quizzes ?? 0,
    };
  },

  /**
   * Admin: Xóa Môn học (kiểm tra an toàn dữ liệu đề thi)
   */
  async deleteCategory(id) {
    const existing = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            quizzes: true,
          },
        },
      },
    });

    if (!existing) {
      throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy môn học cần xóa!");
    }

    if (existing._count.quizzes > 0) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        `Không thể xóa môn học "${existing.name}" vì đang có ${existing._count.quizzes} đề thi liên kết. Vui lòng chuyển trạng thái sang "Ngừng hoạt động" để bảo toàn lịch sử học tập.`
      );
    }

    await prisma.category.delete({ where: { id } });
    return { success: true, message: `Đã xóa môn học "${existing.name}" thành công.` };
  },

  /**
   * Admin: Tạo/Nhập môn học hàng loạt (Bulk Import)
   */
  async bulkImportCategories({ items = [], updateExisting = false } = {}) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Danh sách môn học nhập vào không hợp lệ!");
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;

    // Cache majors map (code/name -> id)
    const majors = await prisma.major.findMany({
      select: { id: true, code: true, name: true },
    });
    const majorCodeMap = new Map();
    majors.forEach((m) => {
      majorCodeMap.set(m.code.toUpperCase().trim(), m.id);
      majorCodeMap.set(m.name.toLowerCase().trim(), m.id);
      majorCodeMap.set(m.id, m.id);
    });

    for (const item of items) {
      if (!item.name || !item.name.trim()) {
        skipped++;
        continue;
      }

      const name = item.name.trim();
      const code = (item.code ? item.code.trim() : "").toUpperCase();
      const credits = item.credits ? Math.max(1, Math.min(Number(item.credits), 20)) : 3;
      const status = item.status === "INACTIVE" ? "INACTIVE" : "ACTIVE";
      const description = item.description?.trim() || null;

      // Tìm majorId
      let majorId = null;
      if (item.majorId && majorCodeMap.has(item.majorId)) {
        majorId = majorCodeMap.get(item.majorId);
      } else if (item.majorCode && majorCodeMap.has(item.majorCode.toUpperCase().trim())) {
        majorId = majorCodeMap.get(item.majorCode.toUpperCase().trim());
      }

      // Kiểm tra môn đã tồn tại theo code hoặc slug
      let existing = null;
      if (code) {
        existing = await prisma.category.findFirst({ where: { code } });
      }
      if (!existing) {
        const slug = slugify(name);
        existing = await prisma.category.findUnique({ where: { slug } });
      }

      if (existing) {
        if (updateExisting) {
          await prisma.category.update({
            where: { id: existing.id },
            data: {
              name,
              code: code || existing.code,
              description: description || existing.description,
              credits,
              majorId: majorId !== undefined ? majorId : existing.majorId,
              status,
            },
          });
          updated++;
        } else {
          skipped++;
        }
      } else {
        // Tạo mới
        let baseSlug = slugify(name) || "mon-hoc";
        let finalSlug = baseSlug;
        let counter = 1;
        while (await prisma.category.findUnique({ where: { slug: finalSlug } })) {
          finalSlug = `${baseSlug}-${counter++}`;
        }

        await prisma.category.create({
          data: {
            name,
            code: code || finalSlug.toUpperCase(),
            slug: finalSlug,
            description,
            credits,
            majorId,
            status,
          },
        });
        created++;
      }
    }

    return {
      created,
      updated,
      skipped,
      total: items.length,
    };
  },
};
