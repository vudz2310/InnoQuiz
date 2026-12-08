import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const { getPetStage, getPetProgress } = await server.ssrLoadModule(
    "/src/features/pet/petProgress.ts",
  );
  assert.deepEqual(
    [0, 99, 100, 299, 300, 699, 700, 9000].map(getPetStage),
    [0, 0, 1, 1, 2, 2, 3, 3],
  );
  assert.equal(getPetProgress(0), 0);
  assert.equal(getPetProgress(200), 50);
  assert.equal(getPetProgress(700), 100);
  assert.equal(getPetProgress(-10), 0);
  console.log(
    "Pet growth thresholds and progress checks passed. XP authority is tested on the backend.",
  );
} finally {
  await server.close();
}
