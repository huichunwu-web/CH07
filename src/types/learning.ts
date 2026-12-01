export enum UnitId {
  Microbiology = 'microbiology',
  Preservatives = 'preservatives',
  HACCP = 'haccp',
}

export const UNIT_LABELS: Record<UnitId, string> = {
  [UnitId.Microbiology]: '壹～伍｜微生物與衛生指標菌',
  [UnitId.Preservatives]: '陸｜防腐劑與化學添加物毒理',
  [UnitId.HACCP]: '柒｜HACCP 與 GHP 衛生管理',
};

export const UNIT_SHORT_LABELS: Record<UnitId, string> = {
  [UnitId.Microbiology]: '微生物指標',
  [UnitId.Preservatives]: '防腐劑毒理',
  [UnitId.HACCP]: 'HACCP 管理',
};

export interface FlashcardItem {
  id: string;
  unit: UnitId;
  sectionRef: string;
  term: string;
  subtitle: string;
  definition: string;
  keyTakeaway: string;
  comparison?: string;
}

export interface QuizQuestion {
  id: string;
  unit: UnitId;
  sectionRef: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttemptRecord {
  id: string;
  timestamp: string;
  modeLabel: string;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  unitBreakdown: Record<UnitId, { correct: number; total: number }>;
  wrongQuestionIds: string[];
}

export interface ScenarioStepOption {
  id: string;
  label: string;
  isOptimal: boolean;
  points: number;
  feedback: string;
}

export interface ScenarioStep {
  id: string;
  prompt: string;
  contextNote: string;
  options: ScenarioStepOption[];
}

export interface ScenarioCase {
  id: string;
  unit: UnitId;
  sectionRef: string;
  title: string;
  role: string;
  background: string;
  keyDataPoints: string[];
  steps: ScenarioStep[];
  summaryLesson: string;
}

export interface ScenarioResult {
  scenarioId: string;
  completedAt: string;
  earnedPoints: number;
  maxPoints: number;
  selectedOptionIds: Record<string, string>;
}

export type FlashcardStatus = 'unseen' | 'review' | 'mastered';

export interface StudentProfile {
  name: string;
  studentId: string;
  course: string;
  reflection: string;
}

export interface LearningProgressState {
  flashcardStatus: Record<string, FlashcardStatus>;
  quizAttempts: QuizAttemptRecord[];
  scenarioResults: Record<string, ScenarioResult>;
  studentProfile: StudentProfile;
}
