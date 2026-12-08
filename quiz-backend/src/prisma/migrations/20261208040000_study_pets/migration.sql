-- AlterTable
ALTER TABLE "QuizAttempt" ADD COLUMN     "petId" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "activePetId" TEXT;

-- CreateTable
CREATE TABLE "UserPet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "species" TEXT NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserPet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PetReward" (
    "id" TEXT NOT NULL,
    "petId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "xp" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PetReward_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserPet_userId_idx" ON "UserPet"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPet_userId_species_key" ON "UserPet"("userId", "species");

-- CreateIndex
CREATE INDEX "PetReward_petId_idx" ON "PetReward"("petId");

-- CreateIndex
CREATE UNIQUE INDEX "PetReward_attemptId_questionId_key" ON "PetReward"("attemptId", "questionId");

-- AddForeignKey
ALTER TABLE "UserPet" ADD CONSTRAINT "UserPet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PetReward" ADD CONSTRAINT "PetReward_petId_fkey" FOREIGN KEY ("petId") REFERENCES "UserPet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PetReward" ADD CONSTRAINT "PetReward_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "QuizAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PetReward" ADD CONSTRAINT "PetReward_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_petId_fkey" FOREIGN KEY ("petId") REFERENCES "UserPet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_activePetId_fkey" FOREIGN KEY ("activePetId") REFERENCES "UserPet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
