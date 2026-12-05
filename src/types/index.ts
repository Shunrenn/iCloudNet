export interface LessonMeta {
  moduleId: string;
  title: string;
  course: string;
  institution: string;
  tagline: string;
}

export interface WidgetRequiredInteraction {
  type: string;
  count: number;
}

export interface PacketLayerItem {
  id: string;
  title: string;
  details: string[];
}

export interface PacketLayersData {
  protocolChain: string;
  layers: PacketLayerItem[];
  overall: string;
}

export interface FilterPlaygroundPacket {
  id: number;
  src: string;
  dst: string;
  protocol: string;
  info: string;
  protocols: string[];
  ethSrc: string;
  ethDst: string;
  ports: number[];
  syn: number | null;
  ack: number | null;
  reset: number | null;
  httpMethod: string | null;
  httpCode: number | null;
}

export interface FilterPlaygroundPreset {
  goal: string;
  filter: string;
  expectedIds: number[];
}

export interface FilterPlaygroundData {
  note: string;
  packets: FilterPlaygroundPacket[];
  filters: FilterPlaygroundPreset[];
}

export interface Block {
  type: string;
  body?: string;
  items?: string[];
  headers?: string[];
  rows?: string[][];
  name?: string;
  requiredInteraction?: WidgetRequiredInteraction;
  data?: unknown;
}

export interface LessonSection {
  id: number;
  title: string;
  blocks: Block[];
}

export interface LessonContent {
  meta: LessonMeta;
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
  qh?: string;
  attempt: QuizAttempt | null;
  last: QuizLastResult | null;
}

export interface LabTarget {
  name: string;
  url: string;
  loginUrl: string;
  buttonLabel: string;
  warning: string;
  testCredentials: {
    username: string;
    password: string;
  };
}

export interface LabPrepItem {
  id: number;
  text: string;
}

export interface LabSubstep {
  title: string;
  actions?: string[];
  commands?: string[];
  lookFor?: string[];
  observation?: string[];
  notes?: string[];
  prompt?: string;
}

export interface LabStepItem {
  id: number;
  title: string;
  description: string;
  substeps: LabSubstep[];
}

export interface LabConclusionItem {
  label: string;
  text: string;
}

export interface LabConclusion {
  title: string;
  items: LabConclusionItem[];
}

export interface LabEthicsItem {
  title: string;
  text: string;
}

export interface LabEthics {
  dos: LabEthicsItem[];
  donts: LabEthicsItem[];
}

export interface LabApprovedTarget {
  name: string;
  urls: string[];
  bestFor: string;
}

export interface LabReportComponent {
  title: string;
  intro: string;
  items: string[];
}

export interface LabActivity {
  title: string;
  overview: string;
  approvedTargets: LabApprovedTarget[];
  prohibited: LabEthicsItem[];
  complianceNotice: string;
  reportIntro: string;
  reportComponents: LabReportComponent[];
  deliverables: string[];
}

export interface LabContent {
  title: string;
  course: string;
  topic: string;
  objectives: string[];
  target: LabTarget;
  prep: LabPrepItem[];
  steps: LabStepItem[];
  conclusion: LabConclusion;
  ethics: LabEthics;
  activity: LabActivity;
}

export interface UserProgress {
  lessonDone: number[];
  lastSection: number;
  labDone: number[];
  quizBest: number | null;
}
