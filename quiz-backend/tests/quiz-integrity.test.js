import test from 'node:test';
import assert from 'node:assert/strict';
import { quizVisibility, assertQuizDefinitionEditable } from '../src/domain/quiz-integrity.js';

test('student requested major never replaces stored major entitlement',()=>{
  const visibility=quizVisibility({id:'student',role:'STUDENT',majorId:'own'},'foreign');
  assert.deepEqual(visibility.AND[0],{OR:[{majorScope:'ALL_MAJORS'},{quizMajors:{some:{majorId:'own'}}},{authorId:'student'}]});
  assert.deepEqual(visibility.AND[1],{OR:[{majorScope:'ALL_MAJORS'},{quizMajors:{some:{majorId:'foreign'}}}]});
});
test('guests and students without major cannot claim one through a filter',()=>{
  for(const actor of [null,{id:'s',role:'STUDENT',majorId:null}]) {
    const visibility=quizVisibility(actor,'foreign');
    assert.deepEqual(visibility.AND[0],actor?{OR:[{majorScope:'ALL_MAJORS'},{authorId:'s'}]}:{majorScope:'ALL_MAJORS'});
  }
});
test('staff may filter across majors and empty filter has no restriction',()=>{
  assert.deepEqual(quizVisibility({role:'ADMIN'}),{});
  assert.deepEqual(quizVisibility({role:'TEACHER'},'x'),{OR:[{majorScope:'ALL_MAJORS'},{quizMajors:{some:{majorId:'x'}}}]});
});
test('any recorded attempt freezes definitions; unused quiz remains editable',async()=>{
  for(const count of [1,3]) await assert.rejects(assertQuizDefinitionEditable({$queryRaw:async()=>[],quizAttempt:{count:async()=>count}},'q'),e=>e.statusCode===409);
  await assert.doesNotReject(assertQuizDefinitionEditable({$queryRaw:async()=>[{id:'q',updatedAt:new Date(0)}],quizAttempt:{count:async()=>0},quiz:{update:async()=>({})}},'q'));
});

test('definition edit advances the parent version even within one millisecond',async()=>{
  const previous=new Date(Date.now()+1000);
  const state={updatedAt:previous};
  const tx={$queryRaw:async()=>[{id:'q',updatedAt:state.updatedAt}],quizAttempt:{count:async()=>0},quiz:{update:async({data})=>Object.assign(state,data)}};
  const next=await assertQuizDefinitionEditable(tx,'q');
  assert.ok(state.updatedAt>previous);
  assert.equal(next.getTime(),state.updatedAt.getTime());
});
