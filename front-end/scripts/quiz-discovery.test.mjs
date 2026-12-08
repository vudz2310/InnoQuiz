import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { readQuizFilters, quizModeForPath } = await server.ssrLoadModule('/src/features/quizzes/quizDiscovery.ts');
  assert.deepEqual(readQuizFilters(new URLSearchParams('search=logic&categoryId=cat&majorId=major&page=3')), { search: 'logic', categoryId: 'cat', majorId: 'major', page: 3 });
  for (const page of ['0', '-1', '1.5', 'Infinity', '100001']) assert.equal(readQuizFilters(new URLSearchParams({ page })).page, 1);
  assert.deepEqual(['/practice', '/mock-exam', '/flashcards', '/explore'].map(quizModeForPath), ['PRACTICE', 'MOCK_EXAM', 'FLASHCARD', undefined]);
  console.log('Quiz URL filters, invalid pages, and route mode checks passed.');
} finally { await server.close(); }
