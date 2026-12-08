ALTER TABLE "LearningActivity" ADD COLUMN "academicClassId" TEXT;
CREATE INDEX "LearningActivity_academicClassId_status_idx" ON "LearningActivity"("academicClassId", "status");
ALTER TABLE "LearningActivity" ADD CONSTRAINT "LearningActivity_academicClassId_fkey" FOREIGN KEY ("academicClassId") REFERENCES "AcademicClass"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
