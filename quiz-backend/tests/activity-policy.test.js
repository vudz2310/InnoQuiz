import test from 'node:test';
import assert from 'node:assert/strict';
import { validateActivity, assertActivityOpen, activityResultVisible } from '../src/domain/activities.js';
test('activity dates, duration, mode and attempt limits are validated', () => {
  const input = {title:'Giữa kỳ',quizId:'quiz',mode:'TEST',duration:600,maxAttempts:2};
  assert.equal(validateActivity(input).maxAttempts,2);
  for(const patch of [{mode:'PRACTICE'},{duration:-1},{maxAttempts:0},{title:''},{startAt:'bad'},{startAt:'2026-12-09',dueAt:'2026-12-08'}]) assert.throws(()=>validateActivity({...input,...patch}));
});
test('scheduled/closed/past-deadline activities cannot start', () => {
  const activity={status:'OPEN',startAt:new Date(100),dueAt:new Date(1000)};
  assert.doesNotThrow(()=>assertActivityOpen(activity,new Date(500)));
  for(const now of [new Date(50),new Date(1500)]) assert.throws(()=>assertActivityOpen(activity,now));
  assert.throws(()=>assertActivityOpen({...activity,status:'CLOSED'},new Date(500)));
});
test('scheduled answer publication keeps results private until release', () => {
  assert.equal(activityResultVisible({showAnswers:false},new Date(500)),false);
  assert.equal(activityResultVisible({showAnswers:true,showAnswersAt:new Date(1000)},new Date(500)),false);
  assert.equal(activityResultVisible({showAnswers:true,showAnswersAt:new Date(1000)},new Date(1500)),true);
});
