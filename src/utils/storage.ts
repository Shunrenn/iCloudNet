import { UserProgress, QuizState, QuizAttempt, QuizLastResult } from '../types';
import { STORAGE_KEYS, STORAGE_EVENTS } from './storageKeys';
import { TOTAL_LESSONS, TOTAL_QUIZ_QUESTIONS } from './constants';
import quizContent from '../content/quiz.json';

export const QUIZ_STATE_KEY = STORAGE_KEYS.QUIZ_STATE;

export function djb2Hash(input: string): string {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

export const CURRENT_QUIZ_HASH = djb2Hash(JSON.stringify(quizContent.questions));

export interface ProgressBackup {
  progress: UserProgress;
  quizGuideSeen: boolean;
  quizState: QuizState | null;
}

const DEFAULT_PROGRESS: UserProgress = {
  lessonDone: [],
  lastSection: 1,
  labDone: [],
  quizBest: null,
};

export const DEFAULT_QUIZ_STATE: QuizState = {
  v: 1,
  qh: CURRENT_QUIZ_HASH,
  attempt: null,
  last: null,
};

export function validateQuizState(
  data: unknown,
  expectedHash: string = CURRENT_QUIZ_HASH
): QuizState | null {
  try {
    if (data === null || data === undefined) return null;

    let obj: unknown = data;
    if (typeof obj === 'string') {
      obj = JSON.parse(obj);
    }

    if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return null;
    const record = obj as Record<string, unknown>;

    if (record.v !== 1) return null;

    // Stale quiz guard: discard saved attempt/last silently if qh is missing or mismatched
    if (typeof record.qh !== 'string' || record.qh !== expectedHash) {
      return null;
    }

    let validatedAttempt: QuizAttempt | null = null;
    if (record.attempt !== null && record.attempt !== undefined) {
      if (typeof record.attempt !== 'object' || Array.isArray(record.attempt)) return null;
      const att = record.attempt as Record<string, unknown>;

      if (
        typeof att.index !== 'number' ||
        !Number.isInteger(att.index) ||
        att.index < 0 ||
        att.index >= TOTAL_QUIZ_QUESTIONS
      ) {
        return null;
      }

      if (!Array.isArray(att.answers) || att.answers.length !== TOTAL_QUIZ_QUESTIONS) {
        return null;
      }

      for (let i = 0; i < TOTAL_QUIZ_QUESTIONS; i++) {
        const val = att.answers[i];
        if (val === null) continue;
        const maxOptIdx = (quizContent.questions[i]?.options?.length ?? 4) - 1;
        if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > maxOptIdx) {
          return null;
        }
      }

      validatedAttempt = {
        answers: [...att.answers] as (number | null)[],
        index: att.index,
      };
    }

    let validatedLast: QuizLastResult | null = null;
    if (record.last !== null && record.last !== undefined) {
      if (typeof record.last !== 'object' || Array.isArray(record.last)) return null;
      const l = record.last as Record<string, unknown>;

      if (
        typeof l.score !== 'number' ||
        !Number.isInteger(l.score) ||
        l.score < 0 ||
        l.score > TOTAL_QUIZ_QUESTIONS
      ) {
        return null;
      }

      if (!Array.isArray(l.answers) || l.answers.length !== TOTAL_QUIZ_QUESTIONS) {
        return null;
      }

      for (let i = 0; i < TOTAL_QUIZ_QUESTIONS; i++) {
        const val = l.answers[i];
        const maxOptIdx = (quizContent.questions[i]?.options?.length ?? 4) - 1;
        if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > maxOptIdx) {
          return null;
        }
      }

      validatedLast = {
        answers: [...l.answers] as number[],
        score: l.score,
      };
    }

    return {
      v: 1,
      qh: expectedHash,
      attempt: validatedAttempt,
      last: validatedLast,
    };
  } catch {
    return null;
  }
}

export function getQuizState(): QuizState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.QUIZ_STATE);
    if (!raw) return DEFAULT_QUIZ_STATE;
    const validated = validateQuizState(raw);
    if (!validated) {
      // Silently discard stale or corrupt saved quiz state
      try {
        localStorage.removeItem(STORAGE_KEYS.QUIZ_STATE);
      } catch {
        // Ignore storage removal errors
      }
      return DEFAULT_QUIZ_STATE;
    }
    return validated;
  } catch {
    return DEFAULT_QUIZ_STATE;
  }
}

export function saveQuizState(state: QuizState): void {
  try {
    const payload: QuizState = {
      v: 1,
      qh: CURRENT_QUIZ_HASH,
      attempt: state.attempt,
      last: state.last,
    };
    localStorage.setItem(STORAGE_KEYS.QUIZ_STATE, JSON.stringify(payload));
    window.dispatchEvent(new Event(STORAGE_EVENTS.QUIZ_STATE_CHANGED));
  } catch (e) {
    console.error(`Failed to save ${STORAGE_KEYS.QUIZ_STATE} to localStorage`, e);
  }
}

export function clearQuizState(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.QUIZ_STATE);
    window.dispatchEvent(new Event(STORAGE_EVENTS.QUIZ_STATE_CHANGED));
  } catch (e) {
    console.error(`Failed to clear ${STORAGE_KEYS.QUIZ_STATE} in localStorage`, e);
  }
}

export function isQuizGuideSeen(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.QUIZ_GUIDE_SEEN) === '1';
  } catch {
    return false;
  }
}

export function setQuizGuideSeen(seen: boolean = true): void {
  try {
    if (seen) {
      localStorage.setItem(STORAGE_KEYS.QUIZ_GUIDE_SEEN, '1');
    } else {
      localStorage.removeItem(STORAGE_KEYS.QUIZ_GUIDE_SEEN);
    }
  } catch (e) {
    console.warn(`Failed to update ${STORAGE_KEYS.QUIZ_GUIDE_SEEN} in localStorage`, e);
  }
}

export function getProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      lessonDone: Array.isArray(parsed.lessonDone) ? parsed.lessonDone : [],
      lastSection:
        typeof parsed.lastSection === 'number' &&
        parsed.lastSection >= 1 &&
        parsed.lastSection <= TOTAL_LESSONS
          ? parsed.lastSection
          : 1,
      labDone: Array.isArray(parsed.labDone) ? parsed.labDone : [],
      quizBest: typeof parsed.quizBest === 'number' && !isNaN(parsed.quizBest) ? parsed.quizBest : null,
    };
  } catch (e) {
    console.warn(`Failed to parse ${STORAGE_KEYS.PROGRESS} from localStorage, resetting to default`, e);
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
    window.dispatchEvent(new Event(STORAGE_EVENTS.PROGRESS_CHANGED));
  } catch (e) {
    console.error(`Failed to save ${STORAGE_KEYS.PROGRESS} to localStorage`, e);
  }
}

export function updateProgress(partial: Partial<UserProgress>): UserProgress {
  const current = getProgress();
  const updated: UserProgress = { ...current, ...partial };
  saveProgress(updated);
  return updated;
}

export function resetProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PROGRESS);
    localStorage.removeItem(STORAGE_KEYS.QUIZ_GUIDE_SEEN);
    localStorage.removeItem(STORAGE_KEYS.QUIZ_STATE);
    window.dispatchEvent(new Event(STORAGE_EVENTS.PROGRESS_CHANGED));
    window.dispatchEvent(new Event(STORAGE_EVENTS.QUIZ_STATE_CHANGED));
  } catch (e) {
    console.error(`Failed to reset ${STORAGE_KEYS.PROGRESS} in localStorage`, e);
  }
}

export function restoreProgressBackup(backup: ProgressBackup): void {
  try {
    saveProgress(backup.progress);
    setQuizGuideSeen(backup.quizGuideSeen);
    if (backup.quizState) {
      saveQuizState(backup.quizState);
    } else {
      clearQuizState();
    }
    window.dispatchEvent(new Event(STORAGE_EVENTS.PROGRESS_CHANGED));
    window.dispatchEvent(new Event(STORAGE_EVENTS.QUIZ_STATE_CHANGED));
  } catch (e) {
    console.error('Failed to restore progress backup', e);
  }
}
