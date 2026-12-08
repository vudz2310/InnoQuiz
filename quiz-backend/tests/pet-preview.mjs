// Disposable manual browser-test server. Does not alter the application's public schema.
import "dotenv/config";
import express from "express";
import pg from "pg";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { createPetService } from "../src/services/pet.service.js";
import { createAttemptService } from "../src/services/attempt.service.js";
import { createPetRouter } from "../src/routes/pet.route.js";
import { verifyToken } from "../src/middlewares/authMiddleware.js";

const schema = `pet_preview_${randomUUID().replaceAll("-", "")}`;
if (!/^pet_preview_[a-f0-9]{32}$/.test(schema))
  throw new Error("Unsafe schema");
const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
await admin.connect();
await admin.query(`CREATE SCHEMA "${schema}"`);
await admin.query("SELECT set_config('search_path', $1, false)", [schema]);
const sql = execFileSync(
  process.execPath,
  [
    "node_modules/prisma/build/index.js",
    "migrate",
    "diff",
    "--from-empty",
    "--to-schema",
    "src/prisma",
    "--script",
  ],
  { encoding: "utf8" },
);
await admin.query(sql.replaceAll('"public"', `"${schema}"`));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
pool.on("connect", (client) => {
  void client.query("SELECT set_config('search_path', $1, false)", [schema]);
});
const db = new PrismaClient({ adapter: new PrismaPg(pool, { schema }) });
const petService = createPetService(db),
  attempts = createAttemptService(db);
const user = await db.user.create({
  data: {
    email: "pet-preview@example.invalid",
    password: "test-only",
    name: "Người học thử",
    emailVerified: true,
  },
});
await petService.getCollection(user.id);
const quiz = await db.quiz.create({
  data: {
    title: "Bài ôn tập thử cho pet",
    authorId: user.id,
    status: "PUBLISHED",
    questions: {
      create: [
        {
          content: "Một câu đúng giúp pet nhận bao nhiêu XP?",
          order: 0,
          answers: {
            create: [
              { content: "10 XP", isCorrect: true, order: 0 },
              { content: "0 XP", isCorrect: false, order: 1 },
            ],
          },
        },
      ],
    },
  },
});
for (const [index, name] of ["Minh Anh", "Hoàng Nam", "Khánh Linh"].entries()) {
  const student = await db.user.create({
    data: {
      email: `pet-preview-${index}@example.invalid`,
      password: "test-only",
      name,
    },
  });
  await petService.getCollection(student.id);
  const adopted = await petService.adopt(
    student.id,
    ["fox", "rabbit", "dragon"][index],
  );
  const owned = adopted.pets.find(
    (p) => p.species === ["fox", "rabbit", "dragon"][index],
  );
  await petService.select(student.id, owned.id);
  await db.userPet.update({
    where: { id: owned.id },
    data: { xp: [340, 180, 90][index] },
  });
}
const app = express();
app.use(express.json());
app.post("/v1/auth/login", (req, res) => {
  if (req.body.email !== user.email || req.body.password !== "PetPreview123!")
    return res.status(401).json({ message: "Chỉ dành cho tài khoản thử" });
  const token = jwt.sign(
    { id: user.id, role: "STUDENT", name: user.name },
    process.env.SECRETKEY_ACCESSTOKEN,
    { expiresIn: "1h" },
  );
  res.json({
    userInfo: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: "STUDENT",
      accessToken: token,
    },
  });
});
app.get("/v1/profile", verifyToken, (_req, res) =>
  res.json({
    data: { id: user.id, name: user.name, email: user.email, role: "STUDENT" },
  }),
);
app.use("/v1/pets", createPetRouter(petService));
app.post("/v1/exam-sessions", verifyToken, async (req, res, next) => {
  try {
    res.json({
      data: await attempts.startSession(req.user.id, {
        ...req.body,
        quizId: quiz.id,
      }),
    });
  } catch (e) {
    next(e);
  }
});
app.get("/v1/exam-sessions/:id", verifyToken, async (req, res, next) => {
  try {
    res.json({ data: await attempts.getSession(req.user.id, req.params.id) });
  } catch (e) {
    next(e);
  }
});
app.post(
  "/v1/exam-sessions/:id/answers",
  verifyToken,
  async (req, res, next) => {
    try {
      res.json({
        data: await attempts.saveAnswer(req.user.id, req.params.id, req.body),
      });
    } catch (e) {
      next(e);
    }
  },
);
app.post(
  "/v1/exam-sessions/:id/submit",
  verifyToken,
  async (req, res, next) => {
    try {
      res.json({
        data: await attempts.submitSession(
          req.user.id,
          req.params.id,
          req.body.answers,
        ),
      });
    } catch (e) {
      next(e);
    }
  },
);
app.get("/v1/exam-sessions/:id/result", verifyToken, async (req, res, next) => {
  try {
    res.json({ data: await attempts.getResult(req.user.id, req.params.id) });
  } catch (e) {
    next(e);
  }
});
app.get("/v1/pet-preview/start", verifyToken, async (req, res, next) => {
  try {
    const session = await attempts.startSession(req.user.id, {
      quizId: quiz.id,
      mode: "PRACTICE",
    });
    res.json({ data: session });
  } catch (e) {
    next(e);
  }
});
app.use((err, _req, res, _next) =>
  res.status(err.statusCode ?? 500).json({ message: err.message }),
);
const server = app.listen(3219, "127.0.0.1", () =>
  console.log(
    "Disposable pet API ready on localhost:3219. Preview login: pet-preview@example.invalid / PetPreview123!",
  ),
);
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  server.closeAllConnections();
  server.close();
  await db.$disconnect();
  await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
  await admin.end();
  console.log("Disposable pet schema removed.");
  process.exit(0);
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
// A local-only endpoint makes cleanup deterministic for browser verification.
app.post("/__cleanup", async (_req, res) => {
  res.json({ done: true });
  await close();
});
