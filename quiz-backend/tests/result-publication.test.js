import test from 'node:test';
import assert from 'node:assert/strict';
import {createAttemptService} from '../src/services/attempt.service.js';

const gradeFields=['score','score10','pointsEarned','correctAnswers','incorrectAnswers','unanswered','isPassed','petXpEarned'];
function fixture(activity) {
 const row={id:'a',userId:'s',quizId:'q',activityId:'room',activity,status:'COMPLETED',score:100,correctAnswers:1,incorrectAnswers:0,unanswered:0,pointsEarned:1,totalPoints:1,mode:'TEST',quiz:{title:'Quiz',questions:[{id:'q1',content:'Question',points:1,answers:[{id:'yes',isCorrect:true}]}]},answers:[{questionId:'q1',answerId:'yes',isCorrect:true,points:1}]};
 const db={quizAttempt:{findUnique:async()=>row,findMany:async()=>[row],count:async()=>1},petReward:{aggregate:async()=>({_sum:{xp:10}})}};
 return {row,service:createAttemptService(db)};
}
for(const activity of [{showAnswers:false},{showAnswers:true,showAnswersAt:new Date(Date.now()+60000)}]) {
 test(`unpublished result and history expose no grades (${activity.showAnswers})`,async()=>{
  const {service}=fixture(activity);
  const result=await service.getResult('s','a');
  assert.equal(result.resultsReleased,false);
  for(const key of gradeFields)assert.equal(result[key],undefined,key);
  assert.deepEqual(result.questionResults,[]);
  const history=await service.getUserHistory('s');
  for(const key of gradeFields)assert.equal(history.items[0][key],undefined,`history ${key}`);
  assert.equal(history.items[0].activity,undefined,'history must not return raw nested records');
 });
}
test('published results retain grades and answers',async()=>{
 const {service}=fixture({showAnswers:true});const result=await service.getResult('s','a');
 assert.equal(result.resultsReleased,true);assert.equal(result.score,100);assert.equal(result.correctAnswers,1);assert.equal(result.questionResults.length,1);
});

test('personal progress excludes unpublished grades from averages and answer counts',async()=>{
 const queries=[];
 const db={quizAttempt:{findMany:async input=>{queries.push(input.where);return [];}},userAnswer:{count:async input=>{queries.push(input.where.attempt);return 0;}}};
 const result=await createAttemptService(db).getLearningProgress('student');
 assert.equal(result.totalSessions,0);assert.equal(result.totalCorrect,0);
 assert.equal(queries.length,3);
 for(const scope of queries) {
  assert.deepEqual(scope.OR[0],{activityId:null});
  assert.equal(scope.OR[1].activity.showAnswers,true);
  assert.ok(scope.OR[1].activity.OR[1].showAnswersAt.lte instanceof Date);
 }
});
