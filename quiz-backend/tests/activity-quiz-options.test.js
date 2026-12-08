import test from 'node:test';
import assert from 'node:assert/strict';
import { createActivityService } from '../src/services/activity.service.js';

test('administrators can choose usable quizzes created by other accounts', async () => {
  let query;
  const db = {
    user: { findUnique: async () => ({ id: 'admin', role: 'ADMIN', status: 'ACTIVE' }) },
    quiz: { findMany: async input => { query = input; return [{ id: 'teacher-quiz', title: 'Java', status: 'DRAFT', _count: { questions: 2 } }]; } },
  };
  const result = await createActivityService(db).quizOptions('admin');
  assert.equal(result[0].id, 'teacher-quiz');
  assert.equal(query.where.authorId, undefined);
  assert.deepEqual(query.where.status, { not: 'ARCHIVED' });
  assert.deepEqual(query.where.questions, { some: {} });
  assert.equal(query.select.questions, undefined, 'Do not expose question bodies or answers');
});

test('teachers only choose their own quizzes; students cannot list assessment sources', async () => {
  let query;
  const db = {
    user: { findUnique: async () => ({ id: 'teacher', role: 'TEACHER', status: 'ACTIVE' }) },
    quiz: { findMany: async input => { query = input; return []; } },
  };
  await createActivityService(db).quizOptions('teacher');
  assert.equal(query.where.authorId, 'teacher');
  db.user.findUnique = async () => ({ role: 'STUDENT', status: 'ACTIVE' });
  await assert.rejects(createActivityService(db).quizOptions('student'), error => error.statusCode === 403);
  db.user.findUnique = async () => ({ role: 'ADMIN', status: 'BLOCKED' });
  await assert.rejects(createActivityService(db).quizOptions('blocked'), error => error.statusCode === 403);
});
