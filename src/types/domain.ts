export type SectionCode = "TWK" | "TIU" | "TKP";

export type LearningStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export type PerformanceStatus =
  | "NOT_ASSESSED"
  | "INSUFFICIENT_EVIDENCE"
  | "WEAK"
  | "DEVELOPING"
  | "PROFICIENT"
  | "MASTERED";

export type EvidenceStrength = "LOW" | "MODERATE" | "STRONGER";

export type DifficultyLevel = "EASY" | "MEDIUM" | "HARD" | "UNKNOWN";

export type PracticeMode = "ASSISTED" | "INDEPENDENT_UNTIMED" | "TIMED";

export type QuestionFamiliarity = "NEW" | "REPEATED" | "UNKNOWN";

export type TimerMode = "POMODORO" | "QUESTION_TIMER" | "EXAM_SIMULATION";

export type SessionStatus =
  | "READY"
  | "RUNNING"
  | "PAUSED"
  | "TRANSITIONING"
  | "AWAITING_EVALUATION"
  | "COMPLETED"
  | "ABANDONED";

export type CompletionReason =
  | "MANUAL_NEXT"
  | "TIMEOUT"
  | "MANUAL_SKIP"
  | "SESSION_END"
  | "UNATTEMPTED";

export type AnswerOutcome =
  | "CORRECT"
  | "INCORRECT"
  | "UNANSWERED"
  | "NOT_EVALUATED";

export type ErrorCategory =
  | "CONCEPTUAL"
  | "CALCULATION"
  | "FORMULA"
  | "MISINTERPRETATION"
  | "CARELESS"
  | "TIME_PRESSURE"
  | "KNOWLEDGE_GAP"
  | "POOR_STRATEGY"
  | "GUESSING";

export type EvaluationMode = "QUICK" | "DETAILED" | "PENDING";

export interface ExamSectionRule {
  section: SectionCode;
  questions: number;
  maxScore: number;
  passingGrade: number;
  pointsPerCorrect?: number;
  maxPointsPerQuestion?: number;
}

export interface ExamProfile {
  id: string;
  name: string;
  isHistorical: boolean;
  durationMinutes: number;
  totalQuestions: number;
  maxTotalScore: number;
  sections: Record<SectionCode, ExamSectionRule>;
}

export interface TopicStatusChange {
  date: string;
  from: LearningStatus;
  to: LearningStatus;
}

export interface Subtopic {
  id: string;
  name: string;
  completed: boolean;
}

export interface Topic {
  id: string;
  section: SectionCode;
  category: string;
  name: string;
  subtopics: Subtopic[];
  learningStatus: LearningStatus;
  completedAt: string | null;
  targetTimeSec: number;
  targetDifficulty: DifficultyLevel;
  notes: string;
  archived: boolean;
  statusHistory: TopicStatusChange[];
  createdAt: string;
}

export interface QuestionAttempt {
  id: string;
  questionNumber: number;
  allocatedTimeMs: number;
  activeResponseTimeMs: number;
  pausedDurationMs: number;
  remainingTimeMs: number;
  completionReason: CompletionReason;
  answerOutcome: AnswerOutcome;
  earnedPoints: number | null;
  maximumPoints: number;
  errorCategory: ErrorCategory | null;
  flagged?: boolean;
  suspendedFlag?: boolean;
  notes: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface TimerEvent {
  id: string;
  questionAttemptId: string | null;
  eventType:
    | "SESSION_START"
    | "QUESTION_START"
    | "QUESTION_PAUSE"
    | "QUESTION_RESUME"
    | "QUESTION_TIMEOUT"
    | "QUESTION_NEXT"
    | "QUESTION_SKIP"
    | "QUESTION_REVISIT"
    | "SESSION_END"
    | "SESSION_ABORT";
  timestamp: string;
  eventSequence: number;
}

export interface PracticeSession {
  id: string;
  date: string;
  section: SectionCode;
  topicId: string;
  subtopicId: string | null;
  totalQuestions: number;
  attemptedQuestions: number;
  correctAnswers: number | null;
  incorrectAnswers: number | null;
  skippedQuestions: number;
  earnedPoints: number | null;
  maxPoints: number;
  durationSec: number | null;
  difficulty: DifficultyLevel;
  practiceMode: PracticeMode;
  familiarity: QuestionFamiliarity;
  questionSetId: string;
  source: string;
  errorCategories: ErrorCategory[];
  confidenceLevel: number | null;
  notes: string;
  timerMode: TimerMode | null;
  status: SessionStatus;
  evaluationMode: EvaluationMode;
  defaultQuestionTimeMs: number | null;
  warningThresholdMs: number | null;
  autoNext: boolean;
  totalActiveDurationMs: number | null;
  totalPausedDurationMs: number;
  pauseCount: number;
  hadPauses: boolean;
  attempts: QuestionAttempt[];
  events: TimerEvent[];
  isRetentionCheck: boolean;
  retentionIntervalDays: number | null;
  interveningPractice: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PomodoroLog {
  id: string;
  date: string;
  section: SectionCode | null;
  topicId: string | null;
  focusMinutes: number;
  cyclesCompleted: number;
  notes: string;
}

export interface TryoutSession {
  id: string;
  date: string;
  name: string;
  platform: string;
  examProfileId: string;
  twkScore: number;
  tiuScore: number;
  tkpScore: number;
  totalScore: number;
  totalQuestions: number;
  durationMinutes: number | null;
  unansweredCount: number;
  condition: "TIMED_FULL" | "UNTIMED" | "PARTIAL";
  notes: string;
  createdAt: string;
}

export interface MistakeRecord {
  id: string;
  date: string;
  section: SectionCode;
  topicId: string;
  practiceSessionId: string | null;
  questionText: string;
  screenshotDataUrl: string | null;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  alternativeStrategy: string;
  reflection: string;
  errorCategory: ErrorCategory | null;
  reviewed: boolean;
  createdAt: string;
}

export interface StudyTask {
  id: string;
  date: string;
  section: SectionCode;
  topicId: string | null;
  title: string;
  plannedMinutes: number;
  actualMinutes: number | null;
  completed: boolean;
  taskType: "LEARN" | "PRACTICE" | "REVIEW" | "TRYOUT";
  notes: string;
}

export interface ReviewScheduleItem {
  id: string;
  topicId: string;
  intervalDays: 1 | 3 | 7 | 14 | 30;
  dueDate: string;
  status: "PENDING" | "COMPLETED";
  completedSessionId: string | null;
  createdAt: string;
}

export interface StudyNote {
  id: string;
  title: string;
  section: SectionCode;
  topicId: string | null;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ScoreTargets {
  twk: number;
  tiu: number;
  tkp: number;
  total: number;
}

export interface PerformanceThresholds {
  weakMax: number;
  developingMax: number;
  proficientMax: number;
}

export interface TimerPreferences {
  defaultQuestionTimeSec: number;
  warningThresholdSec: number;
  autoNext: boolean;
  transitionDelaySec: number;
  soundEnabled: boolean;
  pomodoroFocusMin: number;
  pomodoroShortBreakMin: number;
  pomodoroLongBreakMin: number;
}

export interface UserSettings {
  examDate: string | null;
  activeExamProfileId: string;
  targets: ScoreTargets;
  standardThresholds: PerformanceThresholds;
  tkpThresholds: PerformanceThresholds;
  timerPreferences: TimerPreferences;
  theme: "light" | "dark" | "system";
}

export interface AppDatabase {
  schemaVersion: number;
  analyticsVersion: string;
  examProfiles: ExamProfile[];
  topics: Topic[];
  practiceSessions: PracticeSession[];
  pomodoroLogs: PomodoroLog[];
  tryoutSessions: TryoutSession[];
  mistakes: MistakeRecord[];
  studyTasks: StudyTask[];
  reviewSchedule: ReviewScheduleItem[];
  notes: StudyNote[];
  settings: UserSettings;
}

export const ERROR_CATEGORY_LABELS: Record<ErrorCategory, { label: string; description: string }> = {
  CONCEPTUAL: { label: "Conceptual error", description: "Tidak memahami konsep dasar materi" },
  CALCULATION: { label: "Calculation error", description: "Kesalahan perhitungan aritmetika" },
  FORMULA: { label: "Formula error", description: "Salah memilih atau menerapkan rumus" },
  MISINTERPRETATION: { label: "Misinterpretation", description: "Salah memahami maksud pertanyaan" },
  CARELESS: { label: "Careless error", description: "Kurang teliti membaca opsi atau angka" },
  TIME_PRESSURE: { label: "Time pressure", description: "Kehabisan waktu saat mengerjakan" },
  KNOWLEDGE_GAP: { label: "Knowledge gap", description: "Belum mengetahui informasi atau fakta" },
  POOR_STRATEGY: { label: "Poor strategy", description: "Strategi penyelesaian kurang efisien" },
  GUESSING: { label: "Guessing", description: "Menebak jawaban tanpa dasar pasti" },
};

export const SPEED_LEVELS = [
  { id: "CONCEPT_BUILDING", label: "Concept Building", seconds: 90 },
  { id: "FLUENCY_BUILDING", label: "Fluency Building", seconds: 75 },
  { id: "STANDARD_PRACTICE", label: "Standard Practice", seconds: 60 },
  { id: "SPEED_TRAINING", label: "Speed Training", seconds: 45 },
  { id: "ADVANCED_SPEED", label: "Advanced Speed", seconds: 30 },
] as const;
