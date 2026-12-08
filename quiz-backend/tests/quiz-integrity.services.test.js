import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuizService} from '../src/services/quiz.service.js';
import {createQuestionService} from '../src/services/question.service.js';
import {createQuizSectionService} from '../src/services/quizSection.service.js';

const quiz={id:'quiz',authorId:'author',status:'PUBLISHED',majorScope:'SPECIFIC_MAJORS',quizMajors:[{majorId:'allowed'}],questions:[{id:'question',explanation:'Secret solution',answers:[{id:'answer',content:'A',isCorrect:true}]}],sections:[{id:'section',questions:[{id:'question',explanation:'Secret solution',answers:[{id:'answer',content:'A',isCorrect:true}]}]}]};

test('quiz and section endpoints enforce the same major entitlement and hide solutions',async()=>{
  const db={quiz:{findUnique:async()=>structuredClone(quiz)},user:{findUnique:async()=>({id:'student',role:'STUDENT',majorId:'foreign',status:'ACTIVE'})}};
  const quizService=createQuizService(db),quizSectionService=createQuizSectionService(db);
  await assert.rejects(quizService.getQuizById('quiz','student','STUDENT','foreign'),e=>e.statusCode===403);
  await assert.rejects(quizSectionService.getSectionsByQuizId('quiz','student'),e=>e.statusCode===403);
  const visible=await quizService.getQuizById('quiz','student','STUDENT','allowed');
  assert.equal('isCorrect' in visible.questions[0].answers[0],false);
  assert.equal('explanation' in visible.questions[0],false);
  assert.equal('explanation' in visible.sections[0].questions[0],false);
});
test('archived restricted quizzes are inaccessible through both read endpoints',async()=>{
  const db={quiz:{findUnique:async()=>({...structuredClone(quiz),status:'ARCHIVED'})}};
  const quizService=createQuizService(db),quizSectionService=createQuizSectionService(db);
  await assert.rejects(quizService.getQuizById('quiz'),e=>e.statusCode===401);
  await assert.rejects(quizSectionService.getSectionsByQuizId('quiz'),e=>e.statusCode===401);
});
test('all definition mutation entry points reject a quiz with a recorded attempt',async()=>{
  const db={quiz:{findUnique:async()=>({...quiz,sections:[]})},question:{findUnique:async()=>({id:'question',quizId:'quiz',quiz}),count:async()=>1},quizSection:{findUnique:async()=>({id:'section',quizId:'quiz',quiz})},$transaction:async callback=>callback({$queryRaw:async()=>[],quizAttempt:{count:async()=>1}})};
  const quizService=createQuizService(db),questionService=createQuestionService(db),quizSectionService=createQuizSectionService(db);
  const actions=[
    ()=>quizService.updateQuiz('quiz','author',{title:'New title'}),
    ()=>quizService.deleteQuiz('quiz','author'),
    ()=>questionService.createQuestion('author','quiz',{content:'New question'}),
    ()=>questionService.updateQuestion('author','question',{content:'Changed'}),
    ()=>questionService.deleteQuestion('author','question'),
    ()=>quizSectionService.createSection('quiz','author',{title:'New section'}),
    ()=>quizSectionService.updateSection('section','author',{title:'Changed'}),
    ()=>quizSectionService.deleteSection('section','author'),
    ()=>quizSectionService.reorderSections('quiz','author',[]),
    ()=>quizSectionService.reorderQuestionsInSection('section','author',[]),
    ()=>quizSectionService.moveQuestionToSection('question',null,'author'),
  ];
  for(const action of actions)await assert.rejects(action(),e=>e.statusCode===409);
});

test('quiz editor preserves the advanced parent version after updating metadata',async()=>{
  const previous=new Date(Date.now()+1000);
  const state={...quiz,updatedAt:previous};
  const tx={$queryRaw:async()=>[{id:'quiz',updatedAt:state.updatedAt}],quizAttempt:{count:async()=>0},quiz:{findUnique:async()=>({...state}),update:async({data})=>Object.assign(state,{updatedAt:new Date()},data)}};
  const db={quiz:{findUnique:async()=>({...state})},$transaction:async callback=>callback(tx)};
  const result=await createQuizService(db).updateQuiz('quiz','author',{title:'Edited title'});
  assert.equal(result.title,'Edited title');
  assert.ok(result.updatedAt>previous);
});
