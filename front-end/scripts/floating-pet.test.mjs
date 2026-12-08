import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const {
    clampPetPosition,
    defaultPetPosition,
    readFloatingPetSettings,
    nextPetPhrase,
    petBubblePosition,
  } = await server.ssrLoadModule("/src/features/pet/floatingPet.ts");
  const desktop = { width: 1280, height: 800 },
    mobile = { width: 390, height: 844 };
  assert.deepEqual(clampPetPosition({ x: -100, y: -10 }, desktop), {
    x: 12,
    y: 72,
  });
  const bottom = clampPetPosition({ x: 9999, y: 9999 }, mobile);
  assert.ok(bottom.x + 144 <= mobile.width - 12);
  assert.ok(bottom.y + 176 <= mobile.height - 80);
  const tablet = clampPetPosition(
    { x: 9999, y: 9999 },
    { width: 768, height: 800 },
  );
  assert.ok(
    tablet.y + 176 <= 720,
    "Pet must stay above tablet quiz navigation",
  );
  const landscape = petBubblePosition(
    { x: 12, y: 160 },
    { width: 844, height: 390 },
  );
  assert.ok(landscape.y + 160 <= 378, "Speech stays inside short screens");
  assert.ok(landscape.x >= 12);
  assert.deepEqual(
    readFloatingPetSettings("not json", desktop).position,
    defaultPetPosition(desktop),
  );
  assert.deepEqual(
    readFloatingPetSettings('{"position":{"x":null,"y":10}}', desktop).position,
    defaultPetPosition(desktop),
  );
  assert.equal(
    readFloatingPetSettings(
      '{"hidden":true,"position":{"x":100,"y":120}}',
      desktop,
    ).hidden,
    true,
  );
  const first = nextPetPhrase("hello", -1, () => 0);
  const next = nextPetPhrase("hello", first.index, () => 0);
  assert.notEqual(first.text, next.text);
  assert.ok(nextPetPhrase("correct", -1, () => 0).text.length > 0);
  console.log(
    "Floating pet: bounds, mobile navigation clearance, stored settings and varied phrases passed.",
  );
} finally {
  await server.close();
}
