export const STORAGE_KEYS = {
  PROGRESS: 'ws_progress',
  QUIZ_GUIDE_SEEN: 'ws_quiz_guide_seen',
  QUIZ_STATE: 'ws_quiz_state',
  UI: 'ws_ui',
} as const;

export const STORAGE_EVENTS = {
  PROGRESS_CHANGED: 'ws_progress_changed',
  QUIZ_STATE_CHANGED: 'ws_quiz_state_changed',
} as const;
