import { UserProgress } from '../types';
import { getProgress as getRawProgress } from './storage';
import { TOTAL_LESSONS, TOTAL_LAB_STEPS } from './constants';

export interface CalculatedProgress {
  raw: UserProgress;
  lessonDone: number[];
  labDone: number[];
  quizBest: number | null;
  quizCompleted: boolean;
  lastSection: number;
  lessonCount: number;
  labCount: number;
  lessonPct: number; // 0..1
  labPct: number;    // 0..1
  quizPct: number;   // 0 or 1
  overallPct: number; // 0..100
  caption: string;   // "Lesson X/N · Quiz done/not done · Lab Y/M"
}

export function computeProgress(raw?: Partial<UserProgress> | null): CalculatedProgress {
  const p = raw || {};

  // Dedupe & clamp lessonDone to unique integers in 1..TOTAL_LESSONS
  const rawLesson = Array.isArray(p.lessonDone) ? p.lessonDone : [];
  const lessonDone = Array.from(
    new Set(
      rawLesson
        .map(x => Number(x))
        .filter(x => Number.isInteger(x) && x >= 1 && x <= TOTAL_LESSONS)
    )
  ).sort((a, b) => a - b);

  // Dedupe and derive labDone as the contiguous prefix starting at 1 (1..TOTAL_LAB_STEPS)
  const rawLab = Array.isArray(p.labDone) ? p.labDone : [];
  const validLabSet = new Set(
    rawLab
      .map(x => Number(x))
      .filter(x => Number.isInteger(x) && x >= 1 && x <= TOTAL_LAB_STEPS)
  );
  const labDone: number[] = [];
  for (let i = 1; i <= TOTAL_LAB_STEPS; i++) {
    if (validLabSet.has(i)) {
      labDone.push(i);
    } else {
      break;
    }
  }

  // quizCompleted = quizBest !== null (score of 0 is completed)
  const quizBest = typeof p.quizBest === 'number' && !isNaN(p.quizBest) ? p.quizBest : null;
  const quizCompleted = quizBest !== null;

  // lastSection clamped to 1..TOTAL_LESSONS
  const lastSection =
    typeof p.lastSection === 'number' && p.lastSection >= 1 && p.lastSection <= TOTAL_LESSONS
      ? p.lastSection
      : 1;

  const lessonCount = lessonDone.length;
  const labCount = labDone.length;

  const lessonPct = lessonCount / TOTAL_LESSONS;
  const labPct = labCount / TOTAL_LAB_STEPS;
  const quizPct = quizCompleted ? 1 : 0;

  const overallPct = Math.round(((lessonPct + quizPct + labPct) / 3) * 100);

  const caption = `Lesson ${lessonCount}/${TOTAL_LESSONS} · Quiz ${quizCompleted ? 'done' : 'not done'} · Lab ${labCount}/${TOTAL_LAB_STEPS}`;

  return {
    raw: {
      lessonDone,
      lastSection,
      labDone,
      quizBest,
    },
    lessonDone,
    labDone,
    quizBest,
    quizCompleted,
    lastSection,
    lessonCount,
    labCount,
    lessonPct,
    labPct,
    quizPct,
    overallPct,
    caption,
  };
}

export function getProgress(override?: Partial<UserProgress> | null): CalculatedProgress {
  if (override) {
    return computeProgress(override);
  }
  const raw = getRawProgress();
  return computeProgress(raw);
}
