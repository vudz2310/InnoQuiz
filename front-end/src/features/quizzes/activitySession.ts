import type { StartAttemptResponse, AttemptResult } from '../../types/attempt.types';

export function sessionOutcome(data: StartAttemptResponse | AttemptResult):
  | { kind: 'active'; attempt: StartAttemptResponse }
  | { kind: 'result'; path: string; result?: AttemptResult }
  | { kind: 'closed' } {
  const path = `/quiz/${data.quizId}/result/${data.sessionId || data.attemptId}`;
  if ('questionResults' in data) return { kind: 'result', path, result: data };
  if (data.status === 'COMPLETED' || data.status === 'EXPIRED') return { kind: 'result', path };
  if (data.status === 'ABANDONED' || data.status === 'CANCELLED') return { kind: 'closed' };
  return { kind: 'active', attempt: data };
}

export function remainingSessionSeconds(attempt: StartAttemptResponse | null) {
  if (attempt?.remainingSeconds != null) return attempt.remainingSeconds;
  if (attempt?.duration) return attempt.duration;
  if (attempt?.timeLimit && attempt.mode === 'MOCK_EXAM') return attempt.timeLimit * 60;
  return null;
}

export function observeActivityFocus(
  activityId: string | null | undefined,
  attemptId: string,
  send: (attemptId: string, event: 'TAB_HIDDEN' | 'WINDOW_BLUR') => unknown,
  doc: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'> = document,
  win: Pick<Window, 'addEventListener' | 'removeEventListener'> = window,
) {
  if (!activityId) return () => {};
  const record = (event: 'TAB_HIDDEN' | 'WINDOW_BLUR') => {
    // Reporting failures must never prevent answering or submission.
    void Promise.resolve().then(() => send(attemptId, event)).catch(() => {});
  };
  const visibility = () => { if (doc.visibilityState === 'hidden') record('TAB_HIDDEN'); };
  const blur = () => record('WINDOW_BLUR');
  doc.addEventListener('visibilitychange', visibility);
  win.addEventListener('blur', blur);
  return () => {
    doc.removeEventListener('visibilitychange', visibility);
    win.removeEventListener('blur', blur);
  };
}
