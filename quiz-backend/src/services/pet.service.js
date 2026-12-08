import { prisma, databaseSchema } from "../config/DB.js";
import { Prisma } from '@prisma/client';
import ApiError from "../utils/ApiError.js";
import { PET_SPECIES, presentPet, XP_PER_CORRECT } from "../domain/pets.js";

export async function lockPetOwner(tx, userId) {
  await tx.user.updateMany({ where: { id: userId }, data: { id: userId } });
}

export async function ensureActivePet(tx, userId) {
  await lockPetOwner(tx, userId);
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { activePetId: true },
  });
  if (!user) throw new ApiError(404, "Không tìm thấy tài khoản");
  if (user.activePetId) {
    const existing = await tx.userPet.findFirst({
      where: { id: user.activePetId, userId },
    });
    if (existing) return existing;
  }
  const owl = await tx.userPet.upsert({
    where: { userId_species: { userId, species: "owl" } },
    create: { userId, species: "owl" },
    update: {},
  });
  await tx.user.update({
    where: { id: userId },
    data: { activePetId: owl.id },
  });
  return owl;
}

export function createPetService(db = prisma, schema = databaseSchema) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema)) throw new Error('Invalid schema');
  const users = Prisma.raw(`"${schema}"."User"`), ownedPets = Prisma.raw(`"${schema}"."UserPet"`);
  function checkSpecies(species) {
    if (!PET_SPECIES.some((item) => item.id === species))
      throw new ApiError(400, "Loài pet không hợp lệ");
  }
  return {
    async getCollection(userId) {
      return db.$transaction(async (tx) => {
        const active = await ensureActivePet(tx, userId);
        const pets = await tx.userPet.findMany({
          where: { userId },
          orderBy: { createdAt: "asc" },
        });
        return {
          catalog: PET_SPECIES,
          pets: pets.map(presentPet),
          activePetId: active.id,
          totalXp: pets.reduce((sum, pet) => sum + pet.xp, 0),
          xpPerCorrect: XP_PER_CORRECT,
        };
      });
    },
    async adopt(userId, species) {
      checkSpecies(species);
      await db.$transaction(async (tx) => {
        await ensureActivePet(tx, userId);
        await tx.userPet.upsert({
          where: { userId_species: { userId, species } },
          create: { userId, species },
          update: {},
        });
      });
      return this.getCollection(userId);
    },
    async select(userId, petId) {
      if (typeof petId !== "string" || petId.length > 100)
        throw new ApiError(400, "Pet không hợp lệ");
      await db.$transaction(async (tx) => {
        await lockPetOwner(tx, userId);
        const owned = await tx.userPet.findFirst({
          where: { id: petId, userId },
        });
        if (!owned) throw new ApiError(404, "Bạn chưa nhận pet này");
        await tx.user.update({
          where: { id: userId },
          data: { activePetId: owned.id },
        });
      });
      return this.getCollection(userId);
    },
    async getLeaderboard(userId, query = {}) {
      const parsedPage = Number(query.page ?? 1),
        parsedLimit = Number(query.limit ?? 10);
      if (
        !Number.isSafeInteger(parsedPage) ||
        parsedPage < 1 ||
        parsedPage > 100000 ||
        !Number.isSafeInteger(parsedLimit) ||
        parsedLimit < 1 ||
        parsedLimit > 50
      )
        throw new ApiError(400, "Trang hoặc số lượng không hợp lệ");
      const offset = (parsedPage - 1) * parsedLimit;
      const rows = await db.$queryRaw`
        WITH scores AS (
          SELECT u."id", COALESCE(NULLIF(TRIM(u."name"), ''), 'Người học ẩn danh') AS "name",
            a."species", COALESCE(SUM(p."xp"), 0)::int AS "xp"
          FROM ${users} u JOIN ${ownedPets} p ON p."userId" = u."id"
          LEFT JOIN ${ownedPets} a ON a."id" = u."activePetId"
          WHERE u."status" = 'ACTIVE'
          GROUP BY u."id", u."name", a."species"
        ), ranked AS (SELECT *, RANK() OVER (ORDER BY "xp" DESC)::int AS "rank" FROM scores)
        SELECT *, COUNT(*) OVER()::int AS "total" FROM ranked ORDER BY "xp" DESC, "id" ASC LIMIT ${parsedLimit} OFFSET ${offset}`;
      const mine = await db.$queryRaw`
        WITH scores AS (
          SELECT u."id", COALESCE(SUM(p."xp"), 0)::int AS "xp"
          FROM ${users} u JOIN ${ownedPets} p ON p."userId" = u."id" WHERE u."status" = 'ACTIVE' GROUP BY u."id"
        ), ranked AS (SELECT *, RANK() OVER (ORDER BY "xp" DESC)::int AS "rank" FROM scores)
        SELECT * FROM ranked WHERE "id" = ${userId}`;
      const total =
        rows[0]?.total ??
        (await db.user.count({
          where: { status: "ACTIVE", pets: { some: {} } },
        }));
      return {
        items: rows.map(({ total: _total, ...row }) => ({
          ...row,
          isMe: row.id === userId,
        })),
        me: mine[0] ?? null,
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
      };
    },
  };
}
export const petService = createPetService();
