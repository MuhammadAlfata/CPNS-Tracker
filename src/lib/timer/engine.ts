import type {
  CompletionReason,
  DifficultyLevel,
  QuestionAttempt,
  QuestionFamiliarity,
  SectionCode,
  SessionStatus,
  TimerEvent,
  TimerMode,
} from "@/types/domain";

export interface ActiveTimerState {
  sessionId: string;
  mode: TimerMode;
  section: SectionCode | null;
  topicId: string | null;
  topicName: string;
  difficulty: DifficultyLevel;
  familiarity: QuestionFamiliarity;
  source: string;
  questionSetId: string;
  totalQuestions: number;
  currentIndex: number; // 0-based
  questionTimeMs: number;
  totalExamTimeMs: number;
  warningThresholdMs: number;
  autoNext: boolean;
  transitionDelayMs: number;
  strictMode: boolean;
  soundEnabled: boolean;
  status: SessionStatus;
  // Deadline-based timing (PRD Timer Section 12)
  sessionStartedAtMs: number;
  questionStartedAtMs: number | null;
  questionDeadlineMs: number | null;
  examDeadlineMs: number | null;
  pausedAtMs: number | null;
  totalPausedMs: number;
  pauseCount: number;
  warningTriggeredForIndex: number | null;
  // Pomodoro fields
  pomodoroPhase: "FOCUS" | "SHORT_BREAK" | "LONG_BREAK";
  pomodoroFocusMs: number;
  pomodoroShortBreakMs: number;
  pomodoroLongBreakMs: number;
  pomodoroCyclesCompleted: number;
  attempts: QuestionAttempt[];
  events: TimerEvent[];
  eventSequence: number;
}

export function createQuestionTimerState(params: {
  sessionId: string;
  mode: TimerMode;
  section: SectionCode | null;
  topicId: string | null;
  topicName: string;
  difficulty: DifficultyLevel;
  familiarity: QuestionFamiliarity;
  source: string;
  questionSetId: string;
  totalQuestions: number;
  questionTimeSec: number;
  totalExamMinutes?: number;
  warningThresholdSec: number;
  autoNext: boolean;
  transitionDelaySec: number;
  strictMode?: boolean;
  soundEnabled: boolean;
  pomodoroFocusMin?: number;
  pomodoroShortBreakMin?: number;
  pomodoroLongBreakMin?: number;
  nowMs?: number;
}): ActiveTimerState {
  const now = params.nowMs ?? Date.now();
  const questionTimeMs = params.questionTimeSec * 1000;
  const totalExamTimeMs = (params.totalExamMinutes ?? 100) * 60 * 1000;
  const pomodoroFocusMs = (params.pomodoroFocusMin ?? 25) * 60 * 1000;

  const attempts: QuestionAttempt[] =
    params.mode === "POMODORO"
      ? []
      : Array.from({ length: params.totalQuestions }, (_, i) => ({
          id: `${params.sessionId}-q-${i + 1}`,
          questionNumber: i + 1,
          allocatedTimeMs: questionTimeMs,
          activeResponseTimeMs: 0,
          pausedDurationMs: 0,
          remainingTimeMs: questionTimeMs,
          completionReason: "UNATTEMPTED",
          answerOutcome: "NOT_EVALUATED",
          earnedPoints: null,
          maximumPoints: 5,
          errorCategory: null,
          flagged: false,
          notes: "",
          startedAt: i === 0 ? new Date(now).toISOString() : null,
          completedAt: null,
        }));

  const events: TimerEvent[] = [
    {
      id: `${params.sessionId}-ev-1`,
      questionAttemptId: attempts[0]?.id ?? null,
      eventType: "SESSION_START",
      timestamp: new Date(now).toISOString(),
      eventSequence: 1,
    },
  ];

  if (attempts[0]) {
    events.push({
      id: `${params.sessionId}-ev-2`,
      questionAttemptId: attempts[0].id,
      eventType: "QUESTION_START",
      timestamp: new Date(now).toISOString(),
      eventSequence: 2,
    });
  }

  const deadline =
    params.mode === "POMODORO"
      ? now + pomodoroFocusMs
      : params.mode === "QUESTION_TIMER"
        ? now + questionTimeMs
        : null;

  return {
    sessionId: params.sessionId,
    mode: params.mode,
    section: params.section,
    topicId: params.topicId,
    topicName: params.topicName,
    difficulty: params.difficulty,
    familiarity: params.familiarity,
    source: params.source,
    questionSetId: params.questionSetId,
    totalQuestions: params.totalQuestions,
    currentIndex: 0,
    questionTimeMs,
    totalExamTimeMs,
    warningThresholdMs: params.warningThresholdSec * 1000,
    autoNext: params.autoNext,
    transitionDelayMs: params.transitionDelaySec * 1000,
    strictMode: params.strictMode ?? false,
    soundEnabled: params.soundEnabled,
    status: "RUNNING",
    sessionStartedAtMs: now,
    questionStartedAtMs: now,
    questionDeadlineMs: deadline,
    examDeadlineMs: params.mode === "EXAM_SIMULATION" ? now + totalExamTimeMs : null,
    pausedAtMs: null,
    totalPausedMs: 0,
    pauseCount: 0,
    warningTriggeredForIndex: null,
    pomodoroPhase: "FOCUS",
    pomodoroFocusMs,
    pomodoroShortBreakMs: (params.pomodoroShortBreakMin ?? 5) * 60 * 1000,
    pomodoroLongBreakMs: (params.pomodoroLongBreakMin ?? 15) * 60 * 1000,
    pomodoroCyclesCompleted: 0,
    attempts,
    events,
    eventSequence: events.length,
  };
}

export function getRemainingMs(state: ActiveTimerState, nowMs = Date.now()): number {
  const refNow = state.status === "PAUSED" && state.pausedAtMs !== null ? state.pausedAtMs : nowMs;
  if (state.mode === "EXAM_SIMULATION") {
    if (state.examDeadlineMs === null) return 0;
    return Math.max(0, state.examDeadlineMs - refNow);
  }
  if (state.questionDeadlineMs === null) return 0;
  return Math.max(0, state.questionDeadlineMs - refNow);
}

export function getCurrentQuestionElapsedMs(state: ActiveTimerState, nowMs = Date.now()): number {
  const refNow = state.status === "PAUSED" && state.pausedAtMs !== null ? state.pausedAtMs : nowMs;
  if (state.questionStartedAtMs === null) return 0;
  const delta = Math.max(0, refNow - state.questionStartedAtMs);
  if (state.mode === "QUESTION_TIMER") {
    return delta;
  }
  const currentAttempt = state.attempts[state.currentIndex];
  const base = currentAttempt?.activeResponseTimeMs ?? 0;
  return base + delta;
}

export function pauseTimer(state: ActiveTimerState, nowMs = Date.now()): ActiveTimerState {
  if (state.status !== "RUNNING") return state;
  if (state.mode === "EXAM_SIMULATION" && state.strictMode) return state;

  const nextSeq = state.eventSequence + 1;
  const currentAttempt = state.attempts[state.currentIndex];

  return {
    ...state,
    status: "PAUSED",
    pausedAtMs: nowMs,
    pauseCount: state.pauseCount + 1,
    eventSequence: nextSeq,
    events: [
      ...state.events,
      {
        id: `${state.sessionId}-ev-${nextSeq}`,
        questionAttemptId: currentAttempt?.id ?? null,
        eventType: "QUESTION_PAUSE",
        timestamp: new Date(nowMs).toISOString(),
        eventSequence: nextSeq,
      },
    ],
  };
}

export function resumeTimer(state: ActiveTimerState, nowMs = Date.now()): ActiveTimerState {
  if (state.status !== "PAUSED" || state.pausedAtMs === null) return state;

  const pausedDelta = Math.max(0, nowMs - state.pausedAtMs);
  const nextSeq = state.eventSequence + 1;
  const attempts = [...state.attempts];
  const current = attempts[state.currentIndex];
  if (current) {
    attempts[state.currentIndex] = {
      ...current,
      pausedDurationMs: current.pausedDurationMs + pausedDelta,
    };
  }

  return {
    ...state,
    status: "RUNNING",
    pausedAtMs: null,
    totalPausedMs: state.totalPausedMs + pausedDelta,
    questionStartedAtMs:
      state.questionStartedAtMs !== null ? state.questionStartedAtMs + pausedDelta : nowMs,
    questionDeadlineMs:
      state.questionDeadlineMs !== null ? state.questionDeadlineMs + pausedDelta : null,
    examDeadlineMs:
      state.examDeadlineMs !== null ? state.examDeadlineMs + pausedDelta : null,
    attempts,
    eventSequence: nextSeq,
    events: [
      ...state.events,
      {
        id: `${state.sessionId}-ev-${nextSeq}`,
        questionAttemptId: current?.id ?? null,
        eventType: "QUESTION_RESUME",
        timestamp: new Date(nowMs).toISOString(),
        eventSequence: nextSeq,
      },
    ],
  };
}

/**
 * Idempotently completes the current question attempt (resolves races between Manual Next & Timeout).
 */
export function completeCurrentQuestion(
  state: ActiveTimerState,
  reason: Extract<CompletionReason, "MANUAL_NEXT" | "TIMEOUT" | "MANUAL_SKIP">,
  nowMs = Date.now()
): ActiveTimerState {
  if (state.status !== "RUNNING" && state.status !== "PAUSED") return state;
  if (state.mode === "POMODORO") return state;

  const current = state.attempts[state.currentIndex];
  if (!current) return state;

  const alreadyTimedOutOnCurrent =
    state.mode === "QUESTION_TIMER" && current.completionReason === "TIMEOUT";

  // Idempotency guard: prevent duplicate TIMEOUT or double-completion
  if (
    state.mode === "QUESTION_TIMER" &&
    current.completedAt !== null &&
    current.completionReason !== "UNATTEMPTED"
  ) {
    // If the question already timed out (autoNext=false) and user now presses Next/Skip,
    // advance to the next question while preserving TIMEOUT as the completionReason.
    if (!alreadyTimedOutOnCurrent || reason === "TIMEOUT") {
      return state;
    }
  }

  const refNow = state.status === "PAUSED" && state.pausedAtMs !== null ? state.pausedAtMs : nowMs;
  const elapsed =
    reason === "TIMEOUT" && state.mode === "QUESTION_TIMER"
      ? state.questionTimeMs
      : getCurrentQuestionElapsedMs(state, refNow);

  const remaining =
    state.mode === "QUESTION_TIMER" ? Math.max(0, state.questionTimeMs - elapsed) : 0;

  const attempts = [...state.attempts];
  if (alreadyTimedOutOnCurrent) {
    // Preserve TIMEOUT reason, but record the true elapsed time including overtime
    attempts[state.currentIndex] = {
      ...current,
      activeResponseTimeMs: Math.max(current.activeResponseTimeMs, elapsed),
      remainingTimeMs: 0,
      completedAt: new Date(nowMs).toISOString(),
    };
  } else {
    attempts[state.currentIndex] = {
      ...current,
      activeResponseTimeMs: elapsed,
      remainingTimeMs: remaining,
      completionReason: reason,
      // Strictly keep answerOutcome as NOT_EVALUATED (PRD: timeout/next NEVER implies correctness)
      answerOutcome: current.answerOutcome ?? "NOT_EVALUATED",
      completedAt: new Date(nowMs).toISOString(),
    };
  }

  let seq = state.eventSequence + 1;
  const eventType =
    reason === "TIMEOUT"
      ? "QUESTION_TIMEOUT"
      : reason === "MANUAL_SKIP"
        ? "QUESTION_SKIP"
        : "QUESTION_NEXT";

  const newEvents: TimerEvent[] = [
    ...state.events,
    {
      id: `${state.sessionId}-ev-${seq}`,
      questionAttemptId: current.id,
      eventType,
      timestamp: new Date(nowMs).toISOString(),
      eventSequence: seq,
    },
  ];

  // If TIMEOUT and autoNext is disabled in Question Timer mode, stay on current question at 00:00
  if (reason === "TIMEOUT" && state.mode === "QUESTION_TIMER" && !state.autoNext) {
    return {
      ...state,
      attempts,
      events: newEvents,
      eventSequence: seq,
      questionDeadlineMs: nowMs,
    };
  }

  const nextIndex = state.currentIndex + 1;
  if (nextIndex >= state.totalQuestions) {
    seq += 1;
    newEvents.push({
      id: `${state.sessionId}-ev-${seq}`,
      questionAttemptId: null,
      eventType: "SESSION_END",
      timestamp: new Date(nowMs).toISOString(),
      eventSequence: seq,
    });
    return {
      ...state,
      status: "AWAITING_EVALUATION",
      attempts,
      events: newEvents,
      eventSequence: seq,
      questionStartedAtMs: null,
      questionDeadlineMs: null,
    };
  }

  attempts[nextIndex] = {
    ...attempts[nextIndex],
    startedAt: attempts[nextIndex].startedAt ?? new Date(nowMs).toISOString(),
  };

  seq += 1;
  newEvents.push({
    id: `${state.sessionId}-ev-${seq}`,
    questionAttemptId: attempts[nextIndex].id,
    eventType: "QUESTION_START",
    timestamp: new Date(nowMs).toISOString(),
    eventSequence: seq,
  });

  return {
    ...state,
    status: "RUNNING",
    currentIndex: nextIndex,
    pausedAtMs: null,
    questionStartedAtMs: nowMs,
    questionDeadlineMs: state.mode === "QUESTION_TIMER" ? nowMs + state.questionTimeMs : null,
    warningTriggeredForIndex: null,
    attempts,
    events: newEvents,
    eventSequence: seq,
  };
}

export function navigateToExamQuestion(
  state: ActiveTimerState,
  targetIndex: number,
  nowMs = Date.now()
): ActiveTimerState {
  if (state.mode !== "EXAM_SIMULATION") return state;
  if (targetIndex < 0 || targetIndex >= state.totalQuestions || targetIndex === state.currentIndex) {
    return state;
  }

  const refNow = state.status === "PAUSED" && state.pausedAtMs !== null ? state.pausedAtMs : nowMs;
  const attempts = [...state.attempts];
  const current = attempts[state.currentIndex];
  if (current) {
    const elapsed = getCurrentQuestionElapsedMs(state, refNow);
    attempts[state.currentIndex] = {
      ...current,
      activeResponseTimeMs: elapsed,
      completionReason:
        current.completionReason === "UNATTEMPTED" ? "MANUAL_NEXT" : current.completionReason,
    };
  }

  const target = attempts[targetIndex];
  attempts[targetIndex] = {
    ...target,
    startedAt: target.startedAt ?? new Date(nowMs).toISOString(),
  };

  const seq = state.eventSequence + 1;
  return {
    ...state,
    currentIndex: targetIndex,
    questionStartedAtMs: nowMs,
    attempts,
    eventSequence: seq,
    events: [
      ...state.events,
      {
        id: `${state.sessionId}-ev-${seq}`,
        questionAttemptId: target.id,
        eventType: "QUESTION_REVISIT",
        timestamp: new Date(nowMs).toISOString(),
        eventSequence: seq,
      },
    ],
  };
}

export function endSessionEarly(state: ActiveTimerState, nowMs = Date.now()): ActiveTimerState {
  if (state.mode === "POMODORO") {
    return { ...state, status: "COMPLETED" };
  }

  const refNow = state.status === "PAUSED" && state.pausedAtMs !== null ? state.pausedAtMs : nowMs;
  const attempts = [...state.attempts];
  const current = attempts[state.currentIndex];

  if (
    current &&
    current.startedAt !== null &&
    (current.completedAt === null || current.completionReason === "TIMEOUT")
  ) {
    const elapsed = getCurrentQuestionElapsedMs(state, refNow);
    attempts[state.currentIndex] = {
      ...current,
      activeResponseTimeMs: Math.max(current.activeResponseTimeMs, elapsed),
      completionReason:
        current.completionReason === "TIMEOUT" ? "TIMEOUT" : "SESSION_END",
      completedAt: new Date(nowMs).toISOString(),
    };
  }

  const seq = state.eventSequence + 1;
  return {
    ...state,
    status: "AWAITING_EVALUATION",
    attempts,
    questionStartedAtMs: null,
    questionDeadlineMs: null,
    eventSequence: seq,
    events: [
      ...state.events,
      {
        id: `${state.sessionId}-ev-${seq}`,
        questionAttemptId: null,
        eventType: "SESSION_END",
        timestamp: new Date(nowMs).toISOString(),
        eventSequence: seq,
      },
    ],
  };
}

export function formatMsAsClock(ms: number): string {
  const totalSec = Math.ceil(Math.max(0, ms) / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
