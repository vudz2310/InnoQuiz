import test from 'node:test';
import assert from 'node:assert/strict';
import { createCommunityService } from '../src/services/community.service.js';

test('contact rejects empty messages and never accepts a supplied status', async () => {
  let saved;
  const service = createCommunityService({ supportMessage: { create: async ({ data }) => (saved = data) } });
  await assert.rejects(() => service.contact({ fullName: 'A', phone: '12345678', course: 'Help', note: '' }), /Nội dung/);
  await service.contact({ fullName: ' A ', phone: '12345678', course: ' Help ', note: ' Please help ', status: 'RESOLVED' });
  assert.deepEqual(saved, { fullName: 'A', phone: '12345678', subject: 'Help', message: 'Please help' });
});

test('admin operations check current persisted role', async () => {
  const service = createCommunityService({ user: { findUnique: async () => ({ role: 'STUDENT' }) } });
  await assert.rejects(() => service.setFeatureStatus('user', 'feature', 'DONE'), (e) => e.statusCode === 403);
  await assert.rejects(() => service.supportMessages('user'), (e) => e.statusCode === 403);
});

test('repeat votes use a unique insert and report real count without incrementing a counter', async () => {
  const votes = new Set();
  const service = createCommunityService({ featureRequest: { findUnique: async () => ({ id: 'feature' }) }, featureVote: {
    createMany: async ({ data }) => { votes.add(`${data.userId}:${data.featureRequestId}`); },
    count: async () => votes.size,
  } });
  assert.deepEqual(await service.vote('user', 'feature', true), { voted: true, votes: 1 });
  assert.deepEqual(await service.vote('user', 'feature', true), { voted: true, votes: 1 });
});

test('favorite writes require a currently accessible published quiz and are idempotent', async () => {
  const saved = new Set();
  let filter;
  const service = createCommunityService({
    user: { findUnique: async () => ({ role: 'STUDENT', majorId: 'major' }) },
    quiz: { findFirst: async ({ where }) => { filter = where; return where.id === 'published' ? { id: where.id } : null; } },
    favorite: {
      createMany: async ({ data }) => saved.add(`${data.userId}:${data.quizId}`),
      deleteMany: async ({ where }) => saved.delete(`${where.userId}:${where.quizId}`),
    },
  });
  await assert.rejects(() => service.favorite('student', 'draft', true), (e) => e.statusCode === 404);
  assert.equal(saved.size, 0);
  await service.favorite('student', 'published', true);
  await service.favorite('student', 'published', true);
  assert.equal(saved.size, 1);
  assert.equal(filter.status, 'PUBLISHED');
  assert.deepEqual(filter.OR, [{ majorScope: 'ALL_MAJORS' }, { authorId: 'student' }, { quizMajors: { some: { majorId: 'major' } } }]);
  await service.favorite('other-student', 'published', false);
  assert.equal(saved.size, 1);
  await service.favorite('student', 'published', false);
  assert.equal(saved.size, 0);
});

test('public feature listing never selects author identity or every voters identity', async () => {
  let selected;
  const service = createCommunityService({ featureRequest: {
    findMany: async ({ select }) => { selected = select; return [{ id: 'feature', title: 'Title', status: 'PROPOSED', _count: { votes: 3 }, votes: [] }]; },
    count: async () => 1,
  } });
  const result = await service.features(undefined);
  assert.equal(result.items[0].votes, 3);
  assert.equal(result.items[0].voted, false);
  assert.equal(selected.user, undefined);
  assert.deepEqual(selected.votes.where, { userId: '__anonymous__' });
  await assert.rejects(() => service.features(undefined, { page: '-1' }), (e) => e.statusCode === 400);
});

test('invalid feature status and malformed contact phone cannot be written', async () => {
  const service = createCommunityService({ user: { findUnique: async () => ({ role: 'ADMIN' }) } });
  await assert.rejects(() => service.setFeatureStatus('admin', 'feature', 'anything'), (e) => e.statusCode === 400);
  await assert.rejects(() => service.contact({ fullName: 'Name', phone: 'not a phone', course: 'Support', note: 'Need help' }), (e) => e.statusCode === 400);
});
