export const PASS_SCORE = 6;
export const TOTAL_LESSONS = 8;
export const TOTAL_LAB_STEPS = 3;
export const TOTAL_QUIZ_QUESTIONS = 10;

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
