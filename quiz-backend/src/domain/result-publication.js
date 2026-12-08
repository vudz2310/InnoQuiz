import {activityResultVisible} from './activities.js';

export function studentResult(row, activity = row.activity) {
  const {activity: _activity, ...result}=row;
  const released=!activity||activityResultVisible(activity);
  result.resultsReleased=released;
  result.answersReleased=released;
  result.showAnswersAt=activity?.showAnswersAt??null;
  if(!released) {
    for(const key of ['score','score10','pointsEarned','totalPoints','totalPossibleScore','correctAnswers','incorrectAnswers','unanswered','isPassed','petXpEarned'])delete result[key];
    if('questionResults' in result)result.questionResults=[];
    if('wrongQuestionIds' in result)result.wrongQuestionIds=[];
  }
  return result;
}
