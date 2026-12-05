import lessonContent from '../content/lesson.json';
import quizContent from '../content/quiz.json';
import labContent from '../content/lab.json';

export const PASS_SCORE = 6;
export const LAB_UNLOCK_SCORE = 7;
export const TOTAL_LESSONS = lessonContent.sections.length;
export const TOTAL_LAB_STEPS = labContent.steps.length;
export const TOTAL_QUIZ_QUESTIONS = quizContent.questions.length;

export function isQuizUnlocked(prog: { lessonCount: number }): boolean {
  return prog.lessonCount >= TOTAL_LESSONS;
}

export function isLabUnlocked(prog: {
  lessonCount: number;
  quizBest: number | null;
}): boolean {
  return (
    isQuizUnlocked(prog) &&
    prog.quizBest !== null &&
    prog.quizBest >= LAB_UNLOCK_SCORE
  );
}

export interface EligibilityDetails {
  eligible: boolean;
  lessonDoneCount: number;
  lessonRequired: number;
  lessonPassed: boolean;
  labDoneCount: number;
  labRequired: number;
  labPassed: boolean;
  quizScore: number | null;
  quizRequired: number;
  quizPassed: boolean;
}

export function checkCertificateEligibility(prog: {
  lessonCount: number;
  labCount: number;
  quizBest: number | null;
}): EligibilityDetails {
  const lessonPassed = prog.lessonCount >= TOTAL_LESSONS;
  const labPassed = prog.labCount >= TOTAL_LAB_STEPS;
  const quizPassed = prog.quizBest !== null && prog.quizBest >= PASS_SCORE;
  const eligible = lessonPassed && labPassed && quizPassed;

  return {
    eligible,
    lessonDoneCount: prog.lessonCount,
    lessonRequired: TOTAL_LESSONS,
    lessonPassed,
    labDoneCount: prog.labCount,
    labRequired: TOTAL_LAB_STEPS,
    labPassed,
    quizScore: prog.quizBest,
    quizRequired: PASS_SCORE,
    quizPassed,
  };
}
