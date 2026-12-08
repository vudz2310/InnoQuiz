import test from "node:test";
import assert from "node:assert/strict";
import { PET_SPECIES, petLevel, rewardXp } from "../src/domain/pets.js";
import { awardPetXp } from "../src/services/pet-rewards.js";

test("six species and exact growth thresholds", () => {
  assert.equal(PET_SPECIES.length, 6);
  assert.equal(new Set(PET_SPECIES.map((p) => p.id)).size, 6);
  assert.deepEqual(
    [0, 99, 100, 299, 300, 699, 700, 2000].map((xp) => petLevel(xp).level),
    [1, 1, 2, 2, 3, 3, 4, 4],
  );
  assert.equal(rewardXp(3), 30);
});

function fakeTx() {
  const rewards = new Set();
  let xp = 0;
  return {
    userPet: {
      findFirst: async ({ where }) =>
        where.id === "pet" && where.userId === "user" ? { id: "pet" } : null,
      update: async ({ data }) => ({ xp: (xp += data.xp.increment) }),
    },
    petReward: {
      createMany: async ({ data }) => {
        let count = 0;
        for (const r of data) {
          const key = `${r.attemptId}:${r.questionId}`;
          if (!rewards.has(key)) {
            rewards.add(key);
            count++;
          }
        }
        return { count };
      },
    },
    get xp() {
      return xp;
    },
  };
}
const attempt = {
  id: "attempt",
  userId: "user",
  petId: "pet",
  mode: "PRACTICE",
};
test("rewards only unique questions and never rewards duplicate requests", async () => {
  const tx = fakeTx();
  assert.equal(await awardPetXp(tx, attempt, ["q1", "q1", "q2"]), 20);
  assert.equal(await awardPetXp(tx, attempt, ["q1", "q2"]), 0);
  assert.equal(await awardPetXp(tx, attempt, ["q3"]), 10);
  assert.equal(tx.xp, 30);
});
test("legacy sessions, unsupported modes and wrong owner cannot earn XP", async () => {
  const tx = fakeTx();
  assert.equal(await awardPetXp(tx, { ...attempt, petId: null }, ["q"]), 0);
  for (const mode of ["TEST", "ASSIGNMENT", "FLASHCARD"])
    assert.equal(await awardPetXp(tx, { ...attempt, mode }, ["q"]), 0);
  assert.equal(
    await awardPetXp(tx, { ...attempt, userId: "someone-else" }, ["q"]),
    0,
  );
  assert.equal(tx.xp, 0);
});
test("mock reward is allowed only after submission", async () => {
  const tx = fakeTx();
  assert.equal(
    await awardPetXp(tx, { ...attempt, mode: "MOCK_EXAM" }, ["q"]),
    0,
  );
  assert.equal(
    await awardPetXp(
      tx,
      { ...attempt, mode: "MOCK_EXAM", status: "COMPLETED" },
      ["q"],
    ),
    10,
  );
});
