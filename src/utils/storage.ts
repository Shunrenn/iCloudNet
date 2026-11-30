import { UserProgress, QuizState, QuizAttempt, QuizLastResult } from '../types';

const STORAGE_KEY = 'vn_progress';
const QUIZ_GUIDE_KEY = 'vn_quiz_guide_seen';
export const QUIZ_STATE_KEY = 'vn_quiz_state';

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
  attempt: null,
  last: null,
};

export function validateQuizState(data: unknown): QuizState | null {
  if (data === null || data === undefined) return null;

  let obj: unknown = data;
  if (typeof obj === 'string') {
    try {
      obj = JSON.parse(obj);
    } catch {
      return null;
    }
  }

  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return null;
  const record = obj as Record<string, unknown>;

  if (record.v !== 1) return null;

  let validatedAttempt: QuizAttempt | null = null;
  if (record.attempt !== null && record.attempt !== undefined) {
    if (typeof record.attempt !== 'object' || Array.isArray(record.attempt)) return null;
    const att = record.attempt as Record<string, unknown>;

    if (
      typeof att.index !== 'number' ||
      !Number.isInteger(att.index) ||
      att.index < 0 ||
      att.index >= 10
    ) {
      return null;
    }

    if (!Array.isArray(att.answers) || att.answers.length !== 10) {
      return null;
    }

    for (let i = 0; i < 10; i++) {
      const val = att.answers[i];
      if (val === null) continue;
      if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > 3) {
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
      l.score > 10
    ) {
      return null;
    }

    if (!Array.isArray(l.answers) || l.answers.length !== 10) {
      return null;
    }

    for (let i = 0; i < 10; i++) {
      const val = l.answers[i];
      if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > 3) {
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
    attempt: validatedAttempt,
    last: validatedLast,
  };
}

export function getQuizState(): QuizState {
  try {
    const raw = localStorage.getItem(QUIZ_STATE_KEY);
    if (!raw) return DEFAULT_QUIZ_STATE;
    const validated = validateQuizState(raw);
    return validated || DEFAULT_QUIZ_STATE;
  } catch {
    return DEFAULT_QUIZ_STATE;
  }
}

export function saveQuizState(state: QuizState): void {
  try {
    localStorage.setItem(QUIZ_STATE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event('vn_quiz_state_changed'));
  } catch (e) {
    console.error('Failed to save vn_quiz_state to localStorage', e);
  }
}

export function clearQuizState(): void {
  try {
    localStorage.removeItem(QUIZ_STATE_KEY);
    window.dispatchEvent(new Event('vn_quiz_state_changed'));
  } catch (e) {
    console.error('Failed to clear vn_quiz_state in localStorage', e);
  }
}

export function isQuizGuideSeen(): boolean {
  try {
    return localStorage.getItem(QUIZ_GUIDE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setQuizGuideSeen(seen: boolean = true): void {
  try {
    if (seen) {
      localStorage.setItem(QUIZ_GUIDE_KEY, '1');
    } else {
      localStorage.removeItem(QUIZ_GUIDE_KEY);
    }
  } catch (e) {
    console.warn('Failed to update vn_quiz_guide_seen in localStorage', e);
  }
}

export function getProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      lessonDone: Array.isArray(parsed.lessonDone) ? parsed.lessonDone : [],
      lastSection: typeof parsed.lastSection === 'number' && parsed.lastSection >= 1 && parsed.lastSection <= 8 ? parsed.lastSection : 1,
      labDone: Array.isArray(parsed.labDone) ? parsed.labDone : [],
      quizBest: typeof parsed.quizBest === 'number' && !isNaN(parsed.quizBest) ? parsed.quizBest : null,
    };
  } catch (e) {
    console.warn('Failed to parse vn_progress from localStorage, resetting to default', e);
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    window.dispatchEvent(new Event('vn_progress_changed'));
  } catch (e) {
    console.error('Failed to save vn_progress to localStorage', e);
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
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(QUIZ_GUIDE_KEY);
    localStorage.removeItem(QUIZ_STATE_KEY);
    window.dispatchEvent(new Event('vn_progress_changed'));
    window.dispatchEvent(new Event('vn_quiz_state_changed'));
  } catch (e) {
    console.error('Failed to reset vn_progress in localStorage', e);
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
    window.dispatchEvent(new Event('vn_progress_changed'));
    window.dispatchEvent(new Event('vn_quiz_state_changed'));
  } catch (e) {
    console.error('Failed to restore progress backup', e);
  }
}
