import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import "dotenv/config";
import { createPetService } from "../src/services/pet.service.js";
import { createAttemptService } from "../src/services/attempt.service.js";

// All writes are confined to a new randomly named schema, never the configured public schema.
test(
  "pet persistence and real PostgreSQL concurrency",
  { skip: process.env.PET_TEST_USE_CONFIG !== "1", timeout: 180000 },
  async (t) => {
    const schema = `pet_test_${randomUUID().replaceAll("-", "")}`;
    assert.match(schema, /^pet_test_[a-f0-9]{32}$/);
    const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await admin.connect();
    let db;
    try {
      await admin.query(`CREATE SCHEMA "${schema}"`);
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
      await admin.query(`BEGIN; SET LOCAL search_path TO "${schema}"; ${sql.replaceAll('"public"', `"${schema}"`)} COMMIT;`).catch(async error => { await admin.query("ROLLBACK"); throw error; });
      const pool = new pg.Pool({
        connectionString: process.env.DATABASE_URL,
        max: 8,
      });
      db = new PrismaClient({ adapter: new PrismaPg(pool, { schema }) });
    const pets = createPetService(db, schema),
        attempts = createAttemptService(db, schema);
      const user = await db.user.create({
        data: {
          email: "learner@test.invalid",
          password: "not-a-login",
          name: "Test Learner",
        },
      });
      const other = await db.user.create({
        data: {
          email: "other@test.invalid",
          password: "not-a-login",
          name: "Other Learner",
        },
      });
      const quiz = await db.quiz.create({
        data: {
          title: "Pet test",
          authorId: user.id,
          status: "PUBLISHED",
          questions: {
            create: [0, 1, 2].map((order) => ({
              content: `Q${order}`,
              order,
              answers: {
                create: [
                  { content: "yes", isCorrect: true, order: 0 },
                  { content: "no", isCorrect: false, order: 1 },
                ],
              },
            })),
          },
        },
        include: { questions: { include: { answers: true } } },
      });
      const [q1, q2] = quiz.questions;
      const answer = (q) => q.answers.find((a) => a.isCorrect).id;
      const wrong = q1.answers.find((a) => !a.isCorrect).id;
      let owlId, practice;
      await t.test(
        "default owl adoption is idempotent and selection enforces ownership",
        async () => {
          const collections = await Promise.all([
            pets.getCollection(user.id),
            pets.getCollection(user.id),
          ]);
          owlId = collections[0].activePetId;
          assert.equal(collections[1].activePetId, owlId);
          assert.equal(
            await db.userPet.count({ where: { userId: user.id } }),
            1,
          );
          await assert.rejects(
            pets.adopt(user.id, "not-a-species"),
            (e) => e.statusCode === 400,
          );
          const theirs = await pets.getCollection(other.id);
          await assert.rejects(
            pets.select(user.id, theirs.activePetId),
            (e) => e.statusCode === 404,
          );
        },
      );
      await t.test(
        "practice awards once and pins the pet across species changes",
        async () => {
          practice = await attempts.startSession(user.id, {
            quizId: quiz.id,
            mode: "PRACTICE",
          });
          assert.equal(
            (
              await attempts.saveAnswer(user.id, practice.sessionId, {
                questionId: q1.id,
                answerId: wrong,
              })
            ).petXpEarned,
            0,
          );
          const replies = await Promise.all(
            [1, 2, 3].map(() =>
              attempts.saveAnswer(user.id, practice.sessionId, {
                questionId: q1.id,
                answerId: answer(q1),
              }),
            ),
          );
          assert.equal(
            replies.reduce((sum, r) => sum + r.petXpEarned, 0),
            10,
          );
          const collection = await pets.adopt(user.id, "cat");
          const cat = collection.pets.find((p) => p.species === "cat");
          await pets.select(user.id, cat.id);
          await attempts.saveAnswer(user.id, practice.sessionId, {
            questionId: q2.id,
            answerId: answer(q2),
          });
          assert.equal(
            (await db.userPet.findUnique({ where: { id: owlId } })).xp,
            20,
          );
          assert.equal(
            (await db.userPet.findUnique({ where: { id: cat.id } })).xp,
            0,
          );
        },
      );
      await t.test(
        "foreign user, foreign answer and question outside session are rejected",
        async () => {
          await assert.rejects(
            attempts.saveAnswer(other.id, practice.sessionId, {
              questionId: q1.id,
              answerId: answer(q1),
            }),
            (e) => e.statusCode === 403,
          );
          await assert.rejects(
            attempts.saveAnswer(user.id, practice.sessionId, {
              questionId: q1.id,
              answerId: answer(q2),
            }),
            (e) => e.statusCode === 400,
          );
          await db.quizAttempt.update({
            where: { id: practice.sessionId },
            data: { questionOrder: [q1.id] },
          });
          await assert.rejects(
            attempts.saveAnswer(user.id, practice.sessionId, {
              questionId: q2.id,
              answerId: answer(q2),
            }),
            (e) => e.statusCode === 400,
          );
          await db.quizAttempt.update({
            where: { id: practice.sessionId },
            data: { questionOrder: quiz.questions.map((q) => q.id) },
          });
        },
      );
      await t.test(
        "concurrent submissions are idempotent and never re-award practice",
        async () => {
          const results = await Promise.all([
            attempts.submitSession(user.id, practice.sessionId),
            attempts.submitSession(user.id, practice.sessionId),
          ]);
          assert.equal(results[0].petXpEarned, 20);
          assert.equal(results[1].petXpEarned, 20);
          assert.equal(
            await db.petReward.count({
              where: { attemptId: practice.sessionId },
            }),
            2,
          );
          await assert.rejects(
            attempts.saveAnswer(user.id, practice.sessionId, {
              questionId: q1.id,
              answerId: wrong,
            }),
            (e) => e.statusCode === 400,
          );
        },
      );
      await t.test(
        "mock exams hide feedback until submission and reward the selected new pet",
        async () => {
          const mock = await attempts.startSession(user.id, {
            quizId: quiz.id,
            mode: "MOCK_EXAM",
            config: { showAnswerImmediately: true, showExplanation: true },
          });
          assert.equal(mock.config.showAnswerImmediately, false);
          assert.ok(
            mock.questions.every((q) =>
              q.answers.every((a) => a.isCorrect === undefined),
            ),
          );
          const saved = await attempts.saveAnswer(user.id, mock.sessionId, {
            questionId: q1.id,
            answerId: answer(q1),
          });
          assert.equal(saved.isCorrect, undefined);
          assert.equal(saved.petXpEarned, undefined);
          assert.equal(
            await db.petReward.count({ where: { attemptId: mock.sessionId } }),
            0,
          );
          const result = await attempts.submitSession(user.id, mock.sessionId);
          assert.equal(result.petXpEarned, 10);
          const collection = await pets.getCollection(user.id);
          assert.equal(collection.pets.find((p) => p.species === "cat").xp, 10);
          assert.equal(collection.totalXp, 30);
        },
      );
      await t.test(
        "leaderboard has stable ties, own rank, bounded paging and no private fields",
        async () => {
          const board = await pets.getLeaderboard(user.id, { limit: 1 });
          assert.equal(board.items.length, 1);
          assert.equal(board.total, 2);
          assert.equal(board.me.rank, 1);
          assert.equal(board.items[0].xp, 30);
          assert.equal(board.items[0].email, undefined);
          assert.equal(board.items[0].studentCode, undefined);
          const otherPet = (await pets.getCollection(other.id)).pets[0];
          await db.userPet.update({
            where: { id: otherPet.id },
            data: { xp: 30 },
          });
          const tie = await pets.getLeaderboard(user.id);
          assert.deepEqual(
            tie.items.map((p) => p.rank),
            [1, 1],
          );
          await assert.rejects(
            pets.getLeaderboard(user.id, { limit: 1000 }),
            (e) => e.statusCode === 400,
          );
          await db.user.update({
            where: { id: other.id },
            data: { status: "BLOCKED" },
          });
          assert.equal((await pets.getLeaderboard(user.id)).total, 1);
        },
      );
      await t.test(
        "late answers, direct submissions and reconnects grade saved answers without late credit or XP",
        async () => {
          for (const operation of ["save", "submit", "reconnect"]) {
            const session = await attempts.startSession(user.id, {
              quizId: quiz.id,
              mode: "MOCK_EXAM",
            });
            await attempts.saveAnswer(user.id, session.sessionId, {
              questionId: q1.id,
              answerId: answer(q1),
            });
            await db.quizAttempt.update({
              where: { id: session.sessionId },
              data: { duration: 1, startedAt: new Date(Date.now() - 60000) },
            });
            let result;
            if (operation === 'save') {
              await assert.rejects(attempts.saveAnswer(user.id, session.sessionId, {
                questionId: q2.id, answerId: answer(q2),
              }), (e) => e.statusCode === 400);
              result = await attempts.getSession(user.id, session.sessionId);
            } else if (operation === 'submit') {
              result = await attempts.submitSession(user.id, session.sessionId, [
                { questionId: q1.id, answerId: wrong },
                { questionId: q2.id, answerId: answer(q2) },
              ]);
            } else {
              result = await attempts.getSession(user.id, session.sessionId);
            }
            assert.equal(result.correctAnswers, 1);
            assert.equal(result.unanswered, 2);
            assert.equal(result.score, 33);
            assert.equal(result.petXpEarned, 0);
            assert.equal(result.questionResults.find(item => item.questionId === q1.id).selectedAnswerId, answer(q1));
            assert.equal(result.questionResults.find(item => item.questionId === q2.id).selectedAnswerId, null);
            assert.equal(
              (
                await db.quizAttempt.findUnique({
                  where: { id: session.sessionId },
                })
              ).status,
              "COMPLETED",
            );
            assert.equal(
              await db.petReward.count({
                where: { attemptId: session.sessionId },
              }),
              0,
            );
          }
        },
      );
    } finally {
      if (db) await db.$disconnect();
      await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
      await admin.end();
    }
  },
);
