import test from 'node:test';
import assert from 'node:assert/strict';
import { createAttemptService } from '../src/services/attempt.service.js';

function fixture(status = 'IN_PROGRESS') {
  const questions = ['q1','q2'].map(id => ({id,content:id,points:1,type:'MULTIPLE_CHOICE',answers:[{id:`${id}-yes`,content:'yes',isCorrect:true},{id:`${id}-no`,content:'no',isCorrect:false}]}));
  const row={id:'a1',userId:'u1',quizId:'quiz',mode:'MOCK_EXAM',status,duration:1,startedAt:new Date(Date.now()-60000),questionOrder:['q1','q2'],config:{},totalQuestions:2,quiz:{id:'quiz',title:'Quiz',questions},activity:null,answers:[{questionId:'q1',answerId:'q1-yes',isCorrect:true,points:1}]};
  const db={
    quizAttempt:{updateMany:async()=>({count:1}),findUnique:async()=>row,update:async({data})=>Object.assign(row,data)},
    userAnswer:{deleteMany:async()=>{row.answers=[];},createMany:async({data})=>{row.answers=data;}},
    petReward:{aggregate:async()=>({_sum:{xp:0}})},
    $transaction:async work=>work(db),
  };
  return {row,service:createAttemptService(db,'test_schema')};
}

test('late submission grades saved answers, ignores late replacements and awards no XP',async()=>{
  const {row,service}=fixture();
  const result=await service.submitSession('u1','a1',[{questionId:'q1',answerId:'q1-no'},{questionId:'q2',answerId:'q2-yes'}]);
  assert.equal(row.status,'COMPLETED');
  assert.equal(result.correctAnswers,1);
  assert.equal(result.unanswered,1);
  assert.equal(result.score,50);
  assert.equal(result.petXpEarned,0);
  assert.equal(result.questionResults.find(q=>q.questionId==='q2').selectedAnswerId,null);
});

for(const status of ['IN_PROGRESS','EXPIRED','COMPLETED']) {
  test(`reconnecting to ${status} overdue session returns a result without XP`,async()=>{
    const {row,service}=fixture(status);
    if(status==='COMPLETED') Object.assign(row,{correctAnswers:1,unanswered:1,score:50,finishedAt:new Date()});
    const result=await service.getSession('u1','a1');
    assert.equal(row.status,'COMPLETED');
    assert.equal(result.correctAnswers,1);
    assert.equal(result.petXpEarned,0);
    assert.ok(Array.isArray(result.questionResults));
  });
}
