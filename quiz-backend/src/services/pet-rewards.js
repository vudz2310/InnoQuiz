import { rewardXp, XP_PER_CORRECT } from "../domain/pets.js";

// Called only inside the same transaction that grades/locks the attempt.
export async function awardPetXp(tx, attempt, correctQuestionIds) {
  if (!attempt.petId || !["PRACTICE", "MOCK_EXAM"].includes(attempt.mode))
    return 0;
  if (attempt.mode === "MOCK_EXAM" && attempt.status !== "COMPLETED") return 0;
  const ids = [...new Set(correctQuestionIds)];
  if (!ids.length) return 0;
  const owned = await tx.userPet.findFirst({
    where: { id: attempt.petId, userId: attempt.userId },
  });
  if (!owned) return 0;
  const { count } = await tx.petReward.createMany({
    data: ids.map((questionId) => ({
      petId: attempt.petId,
      attemptId: attempt.id,
      questionId,
      xp: XP_PER_CORRECT,
    })),
    skipDuplicates: true,
  });
  const earned = rewardXp(count);
  if (earned)
    await tx.userPet.update({
      where: { id: attempt.petId },
      data: { xp: { increment: earned } },
    });
  return earned;
}
