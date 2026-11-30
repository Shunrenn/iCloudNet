export interface TrafficModeTopology {
  physicalPC: string;
  host: string;
  vms: { name: string; ip: string }[];
  internetReachable: boolean;
  viaNat: boolean;
}

export interface TrafficModeData {
  id: string;
  label: string;
  summary: string;
  topology: TrafficModeTopology;
  advantages: string[];
  limitations: string[];
  bestFor: string;
}

export interface Block {
  type: string;
  body?: string;
  items?: string[];
  headers?: string[];
  rows?: string[][];
  name?: string;
  data?: {
    modes: TrafficModeData[];
  };
}

export interface LessonSection {
  id: number;
  title: string;
  blocks: Block[];
}

export interface LessonContent {
  sections: LessonSection[];
}

export interface QuizQuestion {
  id: number;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface QuizContent {
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  answers: (number | null)[];
  index: number;
}

export interface QuizLastResult {
  answers: number[];
  score: number;
}

export interface QuizState {
  v: 1;
  attempt: QuizAttempt | null;
  last: QuizLastResult | null;
}

export interface LabPrepItem {
  id: number;
  text: string;
  commands?: string[];
  notes?: string[];
}

export interface LabStepItem {
  id: number;
  title: string;
  description: string;
  commands: string[];
  notes?: string[];
  textOnly?: boolean;
  layers?: string[];
}

export interface LabContent {
  title: string;
  objectives: string[];
  prep: LabPrepItem[];
  steps: LabStepItem[];
}

export interface UserProgress {
  lessonDone: number[];
  lastSection: number;
  labDone: number[];
  quizBest: number | null;
}
