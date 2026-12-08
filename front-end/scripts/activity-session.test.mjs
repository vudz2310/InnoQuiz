import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { sessionOutcome, observeActivityFocus } = await server.ssrLoadModule('/src/features/quizzes/activitySession.ts');
  const active = {sessionId:'a1',quizId:'q1',status:'IN_PROGRESS',questions:[]};
  assert.equal(sessionOutcome(active).kind,'active');
  assert.equal(sessionOutcome({...active,status:'COMPLETED'}).kind,'result');
  assert.equal(sessionOutcome({...active,status:'EXPIRED'}).kind,'result');
  assert.equal(sessionOutcome({...active,status:'CANCELLED'}).kind,'closed');
  const result = {sessionId:'a1',quizId:'q1',questionResults:[]};
  assert.deepEqual(sessionOutcome(result),{kind:'result',path:'/quiz/q1/result/a1',result});
  const doc = new EventTarget(); doc.visibilityState = 'visible';
  const win = new EventTarget();
  const received=[];
  let cleanup=observeActivityFocus(null,'a1',(_,event)=>received.push(event),doc,win);
  win.dispatchEvent(new Event('blur'));cleanup();
  assert.deepEqual(received,[]);
  cleanup=observeActivityFocus('activity','a1',(_,event)=>{received.push(event); return Promise.reject(new Error('offline'));},doc,win);
  doc.dispatchEvent(new Event('visibilitychange'));
  doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));
  win.dispatchEvent(new Event('blur'));
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(received,['TAB_HIDDEN','WINDOW_BLUR']);
  cleanup();win.dispatchEvent(new Event('blur'));
  assert.equal(received.length,2);
  console.log('Activity session outcomes, focus monitoring, failure isolation and cleanup passed.');
} finally { await server.close(); }
