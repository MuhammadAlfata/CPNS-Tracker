"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Flag,
  Pause,
  Play,
  SkipForward,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import {
  ConfirmDialog,
  Modal,
  PillTabs,
  SectionTag,
} from "@/components/ui/Primitives";
import { QuestionSetIdInput, type QuestionSetSuggestion } from "@/components/ui/QuestionSetIdInput";
import {
  createQuestionTimerState,
  formatMsAsClock,
  getCurrentQuestionElapsedMs,
} from "@/lib/timer/engine";
import { timerSetupSchema } from "@/lib/validation";
import {
  ERROR_CATEGORY_LABELS,
  SPEED_LEVELS,
  type AnswerOutcome,
  type DifficultyLevel,
  type ErrorCategory,
  type PracticeSession,
  type QuestionAttempt,
  type QuestionFamiliarity,
  type SectionCode,
  type TimerMode,
} from "@/types/domain";
import {
  formatDateShort,
  formatSeconds,
  getTopicDisplayName,
  groupTopicsByCategory,
  isMixedTopicId,
  MIXED_TOPIC_IDS,
  uid,
} from "@/lib/utils";

function SmartPracticeTimerContent() {
  const searchParams = useSearchParams();
  const {
    db,
    activeTimer,
    timerRemainingMs,
    startTimerSession,
    pauseActiveTimer,
    resumeActiveTimer,
    nextTimerQuestion,
    skipTimerQuestion,
    jumpExamQuestion,
    toggleFlagExamQuestion,
    finishActiveTimerEarly,
    discardActiveTimer,
    clearCompletedTimerBanner,
    savePracticeSession,
    deletePracticeSession,
    updateSettings,
    pushToast,
  } = useApp();

  // Setup state
  const [mode, setMode] = useState<TimerMode>("QUESTION_TIMER");
  const [section, setSection] = useState<SectionCode>("TIU");
  const [topicId, setTopicId] = useState("");
  const [questionCount, setQuestionCount] = useState(10);
  const [questionTimeSec, setQuestionTimeSec] = useState(
    db.settings.timerPreferences.defaultQuestionTimeSec
  );
  const [warningThresholdSec, setWarningThresholdSec] = useState(
    db.settings.timerPreferences.warningThresholdSec
  );
  const [autoNext, setAutoNext] = useState(db.settings.timerPreferences.autoNext);
  const [transitionDelaySec, setTransitionDelaySec] = useState(
    db.settings.timerPreferences.transitionDelaySec
  );
  const [soundEnabled, setSoundEnabled] = useState(db.settings.timerPreferences.soundEnabled);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("MEDIUM");
  const [familiarity, setFamiliarity] = useState<QuestionFamiliarity>("NEW");
  const [questionSetId, setQuestionSetId] = useState("");
  const [source, setSource] = useState("");
  // Pomodoro setup
  const [pomoFocusMin, setPomoFocusMin] = useState(db.settings.timerPreferences.pomodoroFocusMin);
  const [pomoShortMin, setPomoShortMin] = useState(
    db.settings.timerPreferences.pomodoroShortBreakMin
  );
  const [pomoLongMin, setPomoLongMin] = useState(
    db.settings.timerPreferences.pomodoroLongBreakMin
  );
  // Exam simulation setup
  const [examMinutes, setExamMinutes] = useState(100);
  const [examQuestions, setExamQuestions] = useState(110);
  const [strictMode, setStrictMode] = useState(false);

  const [setupError, setSetupError] = useState<string | null>(null);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [confirmDeleteSessionId, setConfirmDeleteSessionId] = useState<string | null>(null);

  // Evaluation state
  const [evaluatingSessionId, setEvaluatingSessionId] = useState<string | null>(null);
  const [evalMode, setEvalMode] = useState<"DETAILED" | "QUICK">("DETAILED");
  const [draftAttempts, setDraftAttempts] = useState<QuestionAttempt[]>([]);
  const [quickCorrect, setQuickCorrect] = useState<string>("0");
  const [quickIncorrect, setQuickIncorrect] = useState<string>("0");
  const [quickSkipped, setQuickSkipped] = useState<string>("0");
  const [quickTkpPoints, setQuickTkpPoints] = useState<string>("0");
  const [evalNotes, setEvalNotes] = useState("");
  const [evalError, setEvalError] = useState<string | null>(null);

  const sectionTopics = useMemo(
    () => db.topics.filter((t) => !t.archived && t.section === section),
    [db.topics, section]
  );

  const groupedSectionTopics = useMemo(
    () => groupTopicsByCategory(sectionTopics),
    [sectionTopics]
  );

  const preTopicParam = searchParams.get("topic");
  const evalParam = searchParams.get("evaluate");
  const appliedPreTopicRef = useRef<string | null>(null);

  const defaultQuestionTimeSec = db.settings.timerPreferences.defaultQuestionTimeSec;

  useEffect(() => {
    setQuestionTimeSec(defaultQuestionTimeSec);
  }, [defaultQuestionTimeSec]);

  useEffect(() => {
    if (evalParam) {
      setEvaluatingSessionId(evalParam);
    }
  }, [evalParam]);

  useEffect(() => {
    if (preTopicParam) {
      if (appliedPreTopicRef.current === preTopicParam) return;
      const found = db.topics.find((t) => t.id === preTopicParam);
      if (found) {
        appliedPreTopicRef.current = preTopicParam;
        setMode("QUESTION_TIMER");
        setSection(found.section);
        setTopicId(found.id);
        setQuestionTimeSec(defaultQuestionTimeSec);
        setDifficulty(found.targetDifficulty);
      }
      return;
    }

    appliedPreTopicRef.current = null;
    setTopicId((prev) => {
      if (prev && isMixedTopicId(prev)) {
        return MIXED_TOPIC_IDS[section];
      }
      if (prev && db.topics.some((t) => !t.archived && t.id === prev && t.section === section)) {
        return prev;
      }
      return db.topics.find((t) => !t.archived && t.section === section)?.id ?? "";
    });
  }, [preTopicParam, db.topics, section, defaultQuestionTimeSec]);

  // Auto-open evaluation when timer transitions to AWAITING_EVALUATION
  useEffect(() => {
    if (activeTimer && activeTimer.status === "AWAITING_EVALUATION") {
      setEvaluatingSessionId(activeTimer.sessionId);
      clearCompletedTimerBanner();
    }
  }, [activeTimer, clearCompletedTimerBanner]);

  const evaluatingSession = useMemo(
    () =>
      evaluatingSessionId
        ? db.practiceSessions.find((s) => s.id === evaluatingSessionId) ?? null
        : null,
    [db.practiceSessions, evaluatingSessionId]
  );

  useEffect(() => {
    if (evaluatingSession) {
      setDraftAttempts(evaluatingSession.attempts);
      setQuickCorrect(String(evaluatingSession.correctAnswers ?? 0));
      setQuickIncorrect(String(evaluatingSession.incorrectAnswers ?? 0));
      setQuickSkipped(String(evaluatingSession.skippedQuestions ?? 0));
      setQuickTkpPoints(String(evaluatingSession.earnedPoints ?? 0));
      setEvalNotes(evaluatingSession.notes ?? "");
      setEvalError(null);
    }
  }, [evaluatingSession]);

  // Keyboard shortcuts during active timer (PRD Timer Section 6)
  useEffect(() => {
    if (!activeTimer || (activeTimer.status !== "RUNNING" && activeTimer.status !== "PAUSED")) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") {
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        if (activeTimer.status === "RUNNING") pauseActiveTimer();
        else resumeActiveTimer();
      } else if ((e.key === "Enter" || e.key.toLowerCase() === "n") && activeTimer.mode !== "POMODORO") {
        e.preventDefault();
        nextTimerQuestion();
      } else if (e.key.toLowerCase() === "s" && activeTimer.mode !== "POMODORO") {
        e.preventDefault();
        skipTimerQuestion();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTimer, pauseActiveTimer, resumeActiveTimer, nextTimerQuestion, skipTimerQuestion]);

  const pendingSessions = useMemo(
    () => db.practiceSessions.filter((s) => s.status === "AWAITING_EVALUATION"),
    [db.practiceSessions]
  );

  const topicMap = useMemo(() => new Map(db.topics.map((t) => [t.id, t])), [db.topics]);

  const topicQuestionSetSuggestions = useMemo<QuestionSetSuggestion[]>(() => {
    if (!topicId) return [];
    const map = new Map<string, { value: string; count: number }>();
    for (const s of db.practiceSessions) {
      if (s.topicId !== topicId) continue;
      const trimmed = s.questionSetId.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { value: trimmed, count: 1 });
      }
    }
    return Array.from(map.values());
  }, [db.practiceSessions, topicId]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);

    if (mode === "QUESTION_TIMER") {
      const check = timerSetupSchema.safeParse({
        questionCount,
        questionTimeSec,
        warningThresholdSec,
      });
      if (!check.success) {
        setSetupError(check.error.issues[0]?.message ?? "Konfigurasi timer tidak valid.");
        return;
      }
      if (!topicId) {
        setSetupError("Pilih topik latihan terlebih dahulu.");
        return;
      }
    }

    const topic = db.topics.find((t) => t.id === topicId);
    const totalQ = mode === "EXAM_SIMULATION" ? examQuestions : questionCount;
    const resolvedTopicName = isMixedTopicId(topicId)
      ? `Campuran / Random (${section})`
      : topic?.name ?? (mode === "EXAM_SIMULATION" ? "Simulasi SKD" : "Sesi Fokus");

    const initial = createQuestionTimerState({
      sessionId: uid("tsess"),
      mode,
      section: mode === "POMODORO" ? section : section,
      topicId: isMixedTopicId(topicId) ? topicId : topic?.id ?? null,
      topicName: resolvedTopicName,
      difficulty,
      familiarity,
      source: source.trim(),
      questionSetId: questionSetId.trim(),
      totalQuestions: totalQ,
      questionTimeSec: mode === "EXAM_SIMULATION" ? Math.round((examMinutes * 60) / Math.max(1, examQuestions)) : questionTimeSec,
      totalExamMinutes: examMinutes,
      warningThresholdSec,
      autoNext,
      transitionDelaySec,
      strictMode,
      soundEnabled,
      pomodoroFocusMin: pomoFocusMin,
      pomodoroShortBreakMin: pomoShortMin,
      pomodoroLongBreakMin: pomoLongMin,
    });

    startTimerSession(initial);
  };

  const handleSaveEvaluation = (saveAsCompleted: boolean) => {
    if (!evaluatingSession) return;
    setEvalError(null);

    const isTkp = evaluatingSession.section === "TKP";
    let updatedSession: PracticeSession = {
      ...evaluatingSession,
      notes: evalNotes.trim(),
      updatedAt: new Date().toISOString(),
    };

    if (evalMode === "DETAILED") {
      const evaluatedAttempts = draftAttempts.filter((a) =>
        isTkp ? a.earnedPoints !== null : a.answerOutcome !== "NOT_EVALUATED"
      );
      if (saveAsCompleted && evaluatedAttempts.length === 0) {
        setEvalError("Evaluasi minimal 1 soal sebelum menyimpan sebagai selesai, atau simpan sebagai draft.");
        return;
      }

      const errorCats = Array.from(
        new Set(
          draftAttempts
            .map((a) => a.errorCategory)
            .filter((c): c is ErrorCategory => c !== null)
        )
      );

      if (isTkp) {
        const totalPts = draftAttempts.reduce((sum, a) => sum + (a.earnedPoints ?? 0), 0);
        updatedSession = {
          ...updatedSession,
          attempts: draftAttempts,
          earnedPoints: evaluatedAttempts.length > 0 ? totalPts : null,
          maxPoints: evaluatingSession.totalQuestions * 5,
          errorCategories: errorCats,
          evaluationMode: saveAsCompleted ? "DETAILED" : "PENDING",
          status: saveAsCompleted ? "COMPLETED" : "AWAITING_EVALUATION",
        };
      } else {
        const correct = draftAttempts.filter((a) => a.answerOutcome === "CORRECT").length;
        const incorrect = draftAttempts.filter((a) => a.answerOutcome === "INCORRECT").length;
        const unanswered = draftAttempts.filter((a) => a.answerOutcome === "UNANSWERED").length;
        updatedSession = {
          ...updatedSession,
          attempts: draftAttempts,
          correctAnswers: evaluatedAttempts.length > 0 ? correct : null,
          incorrectAnswers: evaluatedAttempts.length > 0 ? incorrect : null,
          skippedQuestions: unanswered,
          errorCategories: errorCats,
          evaluationMode: saveAsCompleted ? "DETAILED" : "PENDING",
          status: saveAsCompleted ? "COMPLETED" : "AWAITING_EVALUATION",
        };
      }
    } else {
      // QUICK evaluation: aggregate numbers without fabricating per-question correctness
      if (isTkp) {
        const pts = Number(quickTkpPoints);
        const maxPts = evaluatingSession.totalQuestions * 5;
        if (pts < 0 || pts > maxPts) {
          setEvalError(`Total poin TKP harus antara 0 sampai ${maxPts}.`);
          return;
        }
        updatedSession = {
          ...updatedSession,
          earnedPoints: pts,
          maxPoints: maxPts,
          evaluationMode: saveAsCompleted ? "QUICK" : "PENDING",
          status: saveAsCompleted ? "COMPLETED" : "AWAITING_EVALUATION",
        };
      } else {
        const c = Number(quickCorrect);
        const inc = Number(quickIncorrect);
        const sk = Number(quickSkipped);
        if (c + inc + sk !== evaluatingSession.totalQuestions) {
          setEvalError(
            `Jumlah benar (${c}) + salah (${inc}) + tidak dijawab (${sk}) harus sama dengan total soal (${evaluatingSession.totalQuestions}).`
          );
          return;
        }
        updatedSession = {
          ...updatedSession,
          correctAnswers: c,
          incorrectAnswers: inc,
          skippedQuestions: sk,
          evaluationMode: saveAsCompleted ? "QUICK" : "PENDING",
          status: saveAsCompleted ? "COMPLETED" : "AWAITING_EVALUATION",
        };
      }
    }

    savePracticeSession(updatedSession, true);
    setEvaluatingSessionId(null);
    if (!saveAsCompleted) {
      pushToast("Draft evaluasi disimpan. Kamu bisa melanjutkannya kapan saja.", "info");
    }
  };

  // 1. ACTIVE TIMER FOCUS WORKSPACE (DESIGN.md Section 9.2)
  if (activeTimer && (activeTimer.status === "RUNNING" || activeTimer.status === "PAUSED")) {
    const totalDurMs =
      activeTimer.mode === "POMODORO"
        ? activeTimer.pomodoroPhase === "FOCUS"
          ? activeTimer.pomodoroFocusMs
          : activeTimer.pomodoroPhase === "SHORT_BREAK"
            ? activeTimer.pomodoroShortBreakMs
            : activeTimer.pomodoroLongBreakMs
        : activeTimer.mode === "EXAM_SIMULATION"
          ? activeTimer.totalExamTimeMs
          : activeTimer.questionTimeMs;

    const pct = totalDurMs > 0 ? Math.max(0, Math.min(1, timerRemainingMs / totalDurMs)) : 0;
    const isWarning =
      activeTimer.mode === "QUESTION_TIMER" &&
      activeTimer.status === "RUNNING" &&
      timerRemainingMs > 0 &&
      timerRemainingMs <= activeTimer.warningThresholdMs;
    const isTimedOutWait =
      activeTimer.mode === "QUESTION_TIMER" && timerRemainingMs <= 0 && !activeTimer.autoNext;

    const ringRadius = 112;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const strokeOffset = ringCircumference * (1 - pct);

    const finishedCount = activeTimer.attempts.filter(
      (a) => a.completionReason === "MANUAL_NEXT"
    ).length;
    const timeoutCount = activeTimer.attempts.filter(
      (a) => a.completionReason === "TIMEOUT"
    ).length;
    const skippedCount = activeTimer.attempts.filter(
      (a) => a.completionReason === "MANUAL_SKIP"
    ).length;
    const currentElapsedMs = getCurrentQuestionElapsedMs(activeTimer);
    const currentElapsedSec = Math.round(currentElapsedMs / 1000);
    const overtimeMs =
      isTimedOutWait ? Math.max(0, currentElapsedMs - activeTimer.questionTimeMs) : 0;

    return (
      <div className="max-w-3xl mx-auto">
        <div
          className="instrument-card p-5 sm:p-8 space-y-6"
          style={{ backgroundColor: "var(--surface-raised)" }}
        >
          {/* Screen reader live region for threshold/state announcements only */}
          <div className="sr-only" aria-live="polite">
            {activeTimer.status === "PAUSED"
              ? "Sesi dijeda"
              : isWarning
                ? "Peringatan waktu hampir habis"
                : isTimedOutWait
                  ? "Waktu soal habis"
                  : `Soal ${activeTimer.currentIndex + 1} dari ${activeTimer.totalQuestions}`}
          </div>

          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: "var(--divider)" }}>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {activeTimer.section ? <SectionTag section={activeTimer.section} /> : null}
                <h1 className="text-lg font-semibold truncate">{activeTimer.topicName}</h1>
              </div>
              <p className="mt-1 text-xs" style={{ color: "var(--text-muted)", fontFamily: "var(--font-ibm-plex-mono)" }}>
                {activeTimer.mode === "POMODORO"
                  ? `POMODORO | ${activeTimer.pomodoroPhase.replace("_", " ")} | Siklus ${activeTimer.pomodoroCyclesCompleted}`
                  : `SOAL ${String(activeTimer.currentIndex + 1).padStart(2, "0")} / ${String(activeTimer.totalQuestions).padStart(2, "0")} | ${activeTimer.mode.replace("_", " ")}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
              >
                {activeTimer.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{activeTimer.soundEnabled ? "Suara aktif" : "Senyap"}</span>
              </span>
              <button
                type="button"
                onClick={() => setConfirmEndOpen(true)}
                className="min-h-[40px] px-4 rounded-full border text-xs font-medium inline-flex items-center gap-1.5"
                style={{
                  borderColor: "var(--status-negative)",
                  color: "var(--status-negative)",
                }}
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Akhiri sesi</span>
              </button>
            </div>
          </div>

          {/* Question Progress Navigator (never implies correctness!) */}
          {activeTimer.mode !== "POMODORO" ? (
            <div className="flex flex-wrap gap-1.5" role="list" aria-label="Navigator soal">
              {activeTimer.attempts.slice(0, 40).map((att, idx) => {
                const isCurrent = idx === activeTimer.currentIndex;
                const isTimeout = att.completionReason === "TIMEOUT";
                const isSkipped = att.completionReason === "MANUAL_SKIP";
                const isFinished = att.completionReason === "MANUAL_NEXT";
                const bg = isCurrent
                  ? "var(--tab-active-bg)"
                  : isTimeout
                    ? "var(--tint-caution)"
                    : isSkipped
                      ? "var(--tint-unknown)"
                      : isFinished
                        ? "var(--tint-info)"
                        : "var(--surface-nested)";
                const fg = isCurrent
                  ? "var(--tab-active-text)"
                  : isTimeout
                    ? "var(--status-caution)"
                    : isFinished
                      ? "var(--status-info)"
                      : "var(--text-secondary)";

                const Cell = activeTimer.mode === "EXAM_SIMULATION" ? "button" : "div";
                return (
                  <Cell
                    key={att.id}
                    type={activeTimer.mode === "EXAM_SIMULATION" ? "button" : undefined}
                    onClick={
                      activeTimer.mode === "EXAM_SIMULATION"
                        ? () => jumpExamQuestion(idx)
                        : undefined
                    }
                    className="min-w-[36px] h-9 px-2 rounded-xl border text-xs font-medium timer-digits inline-flex items-center justify-center gap-1"
                    style={{
                      backgroundColor: bg,
                      color: fg,
                      borderColor: isCurrent ? "var(--tab-active-bg)" : "var(--border-subtle)",
                    }}
                    title={`Soal ${att.questionNumber}: ${att.completionReason}`}
                  >
                    <span>{String(att.questionNumber).padStart(2, "0")}</span>
                    {att.flagged ? <Flag className="w-3 h-3" aria-hidden="true" /> : null}
                  </Cell>
                );
              })}
            </div>
          ) : null}

          {/* Circular Countdown Display */}
          <div className="flex flex-col items-center justify-center py-4">
            <div className="relative w-64 h-64 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 256 256" aria-hidden="true">
                <circle
                  cx="128"
                  cy="128"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--divider)"
                  strokeWidth="8"
                />
                <circle
                  cx="128"
                  cy="128"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    isWarning || isTimedOutWait
                      ? "var(--status-caution)"
                      : activeTimer.status === "PAUSED"
                        ? "var(--text-muted)"
                        : "var(--text-primary)"
                  }
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  className="timer-digits text-5xl sm:text-6xl font-medium tracking-tight"
                  style={{
                    color:
                      isWarning || isTimedOutWait
                        ? "var(--status-caution)"
                        : "var(--text-primary)",
                  }}
                >
                  {isTimedOutWait && overtimeMs > 0
                    ? `+${formatMsAsClock(overtimeMs)}`
                    : formatMsAsClock(timerRemainingMs)}
                </span>
                <span className="eyebrow mt-2">
                  {activeTimer.status === "PAUSED"
                    ? "SESI DIJEDA"
                    : isTimedOutWait
                      ? "LEWAT ALOKASI"
                      : isWarning
                        ? "PERINGATAN WAKTU"
                        : activeTimer.mode === "POMODORO"
                          ? activeTimer.pomodoroPhase === "FOCUS"
                            ? "WAKTU FOKUS"
                            : "WAKTU ISTIRAHAT"
                          : "SISA WAKTU"}
                </span>
                {activeTimer.mode === "QUESTION_TIMER" ? (
                  <span className="mt-1 text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                    {currentElapsedSec}d / {Math.round(activeTimer.questionTimeMs / 1000)}d terpakai
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Live Metrics Strip */}
          {activeTimer.mode !== "POMODORO" ? (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="nested-surface p-3">
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>Selesai manual</p>
                <p className="mt-0.5 text-lg font-semibold numeric-value">{finishedCount}</p>
              </div>
              <div className="nested-surface p-3">
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>Timeout</p>
                <p className="mt-0.5 text-lg font-semibold numeric-value">{timeoutCount}</p>
              </div>
              <div className="nested-surface p-3">
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>Dilewati</p>
                <p className="mt-0.5 text-lg font-semibold numeric-value">{skippedCount}</p>
              </div>
            </div>
          ) : null}

          {/* Primary & Secondary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!(activeTimer.mode === "EXAM_SIMULATION" && activeTimer.strictMode) ? (
              <button
                type="button"
                onClick={activeTimer.status === "RUNNING" ? pauseActiveTimer : resumeActiveTimer}
                className="btn-secondary min-h-[48px] px-6 inline-flex items-center gap-2 text-sm"
              >
                {activeTimer.status === "RUNNING" ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    <span>Jeda</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    <span>Lanjutkan</span>
                  </>
                )}
              </button>
            ) : null}

            {activeTimer.mode === "EXAM_SIMULATION" ? (
              <button
                type="button"
                onClick={() => toggleFlagExamQuestion(activeTimer.currentIndex)}
                className="btn-secondary min-h-[48px] px-5 inline-flex items-center gap-2 text-sm"
              >
                <Flag className="w-4 h-4" aria-hidden="true" />
                <span>
                  {activeTimer.attempts[activeTimer.currentIndex]?.flagged
                    ? "Hapus tanda"
                    : "Tandai soal"}
                </span>
              </button>
            ) : null}

            {activeTimer.mode !== "POMODORO" ? (
              <>
                <button
                  type="button"
                  onClick={skipTimerQuestion}
                  className="btn-secondary min-h-[48px] px-5 inline-flex items-center gap-2 text-sm"
                >
                  <SkipForward className="w-4 h-4" aria-hidden="true" />
                  <span>Lewati</span>
                </button>
                <button
                  type="button"
                  onClick={nextTimerQuestion}
                  className="btn-primary min-h-[48px] px-8 inline-flex items-center gap-2 text-sm"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {activeTimer.currentIndex + 1 >= activeTimer.totalQuestions
                      ? "Selesaikan & Evaluasi"
                      : "Soal berikutnya"}
                  </span>
                </button>
              </>
            ) : null}
          </div>

          {/* Shortcut legend */}
          <p className="text-center text-xs" style={{ color: "var(--text-muted)" }}>
            Pintasan keyboard: <kbd className="px-1.5 py-0.5 rounded border">Space</kbd> Jeda/Lanjut
            {activeTimer.mode !== "POMODORO" ? (
              <>
                {" "}| <kbd className="px-1.5 py-0.5 rounded border">Enter</kbd> Soal berikutnya |{" "}
                <kbd className="px-1.5 py-0.5 rounded border">S</kbd> Lewati
              </>
            ) : null}
          </p>
        </div>

        <Modal
          open={confirmEndOpen}
          onClose={() => setConfirmEndOpen(false)}
          title="Akhiri sesi timer sekarang?"
          maxWidthClass="max-w-md"
        >
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {activeTimer.mode === "POMODORO"
              ? "Sesi Pomodoro akan dihentikan tanpa menambah siklus baru."
              : "Pilih apakah sesi ini ingin disimpan untuk dievaluasi (atau disimpan sebagai draft), atau dibuang tanpa disimpan ke riwayat latihan."}
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmEndOpen(false)}
              className="btn-secondary px-4 min-h-[44px] text-sm"
            >
              Lanjut timer
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmEndOpen(false);
                discardActiveTimer();
                pushToast("Sesi timer dibatalkan dan dihapus.", "info");
              }}
              className="px-4 min-h-[44px] text-sm font-medium rounded-full border"
              style={{
                backgroundColor: "var(--tint-negative)",
                color: "var(--status-negative)",
                borderColor: "var(--status-negative)",
              }}
            >
              {activeTimer.mode === "POMODORO" ? "Hentikan sesi" : "Hapus sesi (buang)"}
            </button>
            {activeTimer.mode !== "POMODORO" ? (
              <button
                type="button"
                onClick={() => {
                  setConfirmEndOpen(false);
                  const committed = finishActiveTimerEarly();
                  if (committed) setEvaluatingSessionId(committed.id);
                }}
                className="btn-primary px-5 min-h-[44px] text-sm"
              >
                Simpan & Evaluasi
              </button>
            ) : null}
          </div>
        </Modal>
      </div>
    );
  }

  // 2. POST-SESSION EVALUATION WORKSPACE (DESIGN.md Section 9.5)
  if (evaluatingSession) {
    const topic = topicMap.get(evaluatingSession.topicId);
    const isTkp = evaluatingSession.section === "TKP";
    const timeoutCount = draftAttempts.filter((a) => a.completionReason === "TIMEOUT").length;
    const evaluatedCount = draftAttempts.filter((a) =>
      isTkp ? a.earnedPoints !== null : a.answerOutcome !== "NOT_EVALUATED"
    ).length;

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="eyebrow">POST-SESSION EVALUATION</p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
              Evaluasi Hasil: {getTopicDisplayName(evaluatingSession.topicId, topicMap, evaluatingSession.section)}
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
              Status waktu (Manual Next / Timeout) disimpan terpisah dari kebenaran jawaban. Semua soal dimulai sebagai Not Evaluated.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setEvaluatingSessionId(null)}
            className="btn-secondary px-4 min-h-[44px] text-sm self-start md:self-auto"
          >
            Kembali ke Timer
          </button>
        </div>

        {/* Session summary strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="instrument-card p-4">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Soal dicoba</p>
            <p className="mt-1 text-xl font-semibold numeric-value">
              {evaluatingSession.attemptedQuestions}/{evaluatingSession.totalQuestions}
            </p>
          </div>
          <div className="instrument-card p-4">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Durasi aktif</p>
            <p className="mt-1 text-xl font-semibold numeric-value">
              {formatSeconds(evaluatingSession.durationSec)}
            </p>
          </div>
          <div className="instrument-card p-4">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Timeout</p>
            <p className="mt-1 text-xl font-semibold numeric-value">{timeoutCount}</p>
          </div>
          <div className="instrument-card p-4">
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Cakupan evaluasi</p>
            <p className="mt-1 text-xl font-semibold numeric-value">
              {evaluatedCount}/{evaluatingSession.totalQuestions}
            </p>
          </div>
        </div>

        <div className="instrument-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PillTabs
              ariaLabel="Mode evaluasi"
              value={evalMode}
              onChange={setEvalMode}
              options={[
                { value: "DETAILED", label: "Detailed Evaluation (per soal)" },
                { value: "QUICK", label: "Quick Evaluation (agregat)" },
              ]}
            />
            {evalMode === "DETAILED" && !isTkp ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setDraftAttempts((prev) =>
                      prev.map((a) =>
                        a.completionReason === "UNATTEMPTED"
                          ? a
                          : { ...a, answerOutcome: "CORRECT" }
                      )
                    )
                  }
                  className="btn-secondary px-3 min-h-[38px] text-xs"
                >
                  Tandai semua dicoba Benar
                </button>
              </div>
            ) : null}
          </div>

          {evalError ? (
            <p className="text-sm font-medium" role="alert" style={{ color: "var(--status-negative)" }}>
              {evalError}
            </p>
          ) : null}

          {evalMode === "DETAILED" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr
                    className="border-b"
                    style={{ borderColor: "var(--divider)", color: "var(--text-muted)" }}
                  >
                    <th className="py-2.5 pr-3 font-medium">No</th>
                    <th className="py-2.5 px-3 font-medium text-right">Alokasi</th>
                    <th className="py-2.5 px-3 font-medium text-right">Waktu aktif</th>
                    <th className="py-2.5 px-3 font-medium">Status waktu</th>
                    <th className="py-2.5 px-3 font-medium">
                      {isTkp ? "Poin TKP (1-5)" : "Hasil jawaban"}
                    </th>
                    <th className="py-2.5 pl-3 font-medium">Kategori salah</th>
                  </tr>
                </thead>
                <tbody>
                  {draftAttempts.map((att, idx) => {
                    const isFilled = isTkp
                      ? att.earnedPoints !== null
                      : att.answerOutcome !== "NOT_EVALUATED";
                    return (
                    <tr
                      key={att.id}
                      className="border-b last:border-b-0 transition-colors"
                      style={{
                        borderColor: "var(--divider)",
                        backgroundColor: isFilled
                          ? "color-mix(in srgb, var(--tint-positive) 45%, transparent)"
                          : "transparent",
                      }}
                    >
                      <td className="py-2.5 pl-2 pr-3 timer-digits font-medium whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                          style={{
                            backgroundColor: isFilled
                              ? "var(--tint-positive)"
                              : "var(--surface-nested)",
                            color: isFilled
                              ? "var(--status-positive)"
                              : "var(--text-muted)",
                          }}
                          title={isFilled ? "Sudah dievaluasi" : "Belum dievaluasi"}
                        >
                          {isFilled ? <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : null}
                          <span>{String(att.questionNumber).padStart(2, "0")}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right numeric-value">
                        {Math.round(att.allocatedTimeMs / 1000)}d
                      </td>
                      <td className="py-2.5 px-3 text-right numeric-value whitespace-nowrap">
                        {(() => {
                          const activeSec = Math.round(att.activeResponseTimeMs / 1000);
                          const allocSec = Math.round(att.allocatedTimeMs / 1000);
                          const overtimeSec = Math.max(0, activeSec - allocSec);
                          return (
                            <>
                              <span>{activeSec}d</span>
                              {overtimeSec > 0 ? (
                                <span
                                  className="ml-1 text-xs font-medium"
                                  style={{ color: "var(--status-caution)" }}
                                >
                                  (+{overtimeSec}d)
                                </span>
                              ) : null}
                            </>
                          );
                        })()}
                      </td>
                      <td className="py-2.5 px-3 text-xs" style={{ color: "var(--text-secondary)" }}>
                        {att.completionReason}
                      </td>
                      <td className="py-2.5 px-3">
                        {isTkp ? (
                          <select
                            aria-label={`Poin soal ${att.questionNumber}`}
                            value={att.earnedPoints ?? ""}
                            onChange={(e) => {
                              const val = e.target.value === "" ? null : Number(e.target.value);
                              setDraftAttempts((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, earnedPoints: val } : item
                                )
                              );
                            }}
                            className="input-control min-h-[38px] py-1 max-w-[140px]"
                          >
                            <option value="">Belum dinilai</option>
                            <option value="5">5 poin</option>
                            <option value="4">4 poin</option>
                            <option value="3">3 poin</option>
                            <option value="2">2 poin</option>
                            <option value="1">1 poin</option>
                            <option value="0">0 (kosong)</option>
                          </select>
                        ) : (
                          <select
                            aria-label={`Hasil jawaban soal ${att.questionNumber}`}
                            value={att.answerOutcome}
                            onChange={(e) => {
                              const val = e.target.value as AnswerOutcome;
                              setDraftAttempts((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, answerOutcome: val } : item
                                )
                              );
                            }}
                            className="input-control min-h-[38px] py-1 max-w-[160px]"
                          >
                            <option value="NOT_EVALUATED">Not Evaluated</option>
                            <option value="CORRECT">Correct (Benar)</option>
                            <option value="INCORRECT">Incorrect (Salah)</option>
                            <option value="UNANSWERED">Unanswered</option>
                          </select>
                        )}
                      </td>
                      <td className="py-2.5 pl-3">
                        <select
                          aria-label={`Kategori kesalahan soal ${att.questionNumber}`}
                          value={att.errorCategory ?? ""}
                          onChange={(e) => {
                            const val = (e.target.value || null) as ErrorCategory | null;
                            setDraftAttempts((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, errorCategory: val } : item
                              )
                            );
                          }}
                          className="input-control min-h-[38px] py-1 max-w-[190px]"
                        >
                          <option value="">Tidak ada</option>
                          {(Object.keys(ERROR_CATEGORY_LABELS) as ErrorCategory[]).map((k) => (
                            <option key={k} value={k}>
                              {ERROR_CATEGORY_LABELS[k].label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Quick Evaluation mencatat total hasil agregat. Timing per soal tetap tersimpan, namun sistem tidak menebak soal mana yang benar atau salah.
              </p>
              {isTkp ? (
                <div className="max-w-xs">
                  <label htmlFor="quick-tkp" className="block text-xs font-medium mb-1.5">
                    Total poin TKP (maks {evaluatingSession.totalQuestions * 5})
                  </label>
                  <input
                    id="quick-tkp"
                    type="number"
                    min={0}
                    max={evaluatingSession.totalQuestions * 5}
                    value={quickTkpPoints}
                    onChange={(e) => setQuickTkpPoints(e.target.value)}
                    className="input-control numeric-value"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl">
                  <div>
                    <label htmlFor="quick-c" className="block text-xs font-medium mb-1.5">
                      Total benar
                    </label>
                    <input
                      id="quick-c"
                      type="number"
                      min={0}
                      value={quickCorrect}
                      onChange={(e) => setQuickCorrect(e.target.value)}
                      className="input-control numeric-value"
                    />
                  </div>
                  <div>
                    <label htmlFor="quick-i" className="block text-xs font-medium mb-1.5">
                      Total salah
                    </label>
                    <input
                      id="quick-i"
                      type="number"
                      min={0}
                      value={quickIncorrect}
                      onChange={(e) => setQuickIncorrect(e.target.value)}
                      className="input-control numeric-value"
                    />
                  </div>
                  <div>
                    <label htmlFor="quick-s" className="block text-xs font-medium mb-1.5">
                      Tidak dijawab
                    </label>
                    <input
                      id="quick-s"
                      type="number"
                      min={0}
                      value={quickSkipped}
                      onChange={(e) => setQuickSkipped(e.target.value)}
                      className="input-control numeric-value"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor="eval-notes" className="block text-xs font-medium mb-1.5">
              Catatan evaluasi sesi
            </label>
            <textarea
              id="eval-notes"
              rows={2}
              value={evalNotes}
              onChange={(e) => setEvalNotes(e.target.value)}
              placeholder="Kendala waktu atau pola kesalahan pada sesi ini..."
              className="input-control py-2.5 h-auto"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteSessionId(evaluatingSession.id)}
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full border text-sm font-medium"
              style={{
                borderColor: "var(--status-negative)",
                color: "var(--status-negative)",
              }}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Hapus sesi</span>
            </button>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleSaveEvaluation(false)}
                className="btn-secondary px-5 min-h-[44px] text-sm"
              >
                Simpan draft (evaluasi nanti)
              </button>
              <button
                type="button"
                onClick={() => handleSaveEvaluation(true)}
                className="btn-primary px-6 min-h-[44px] text-sm"
              >
                Simpan evaluasi
              </button>
            </div>
          </div>
        </div>

        <ConfirmDialog
          open={Boolean(confirmDeleteSessionId)}
          title="Hapus sesi timer ini?"
          message="Sesi timer dan catatan waktunya akan dihapus permanen dari daftar draft maupun Practice Log."
          confirmLabel="Ya, hapus sesi"
          onCancel={() => setConfirmDeleteSessionId(null)}
          onConfirm={() => {
            if (confirmDeleteSessionId) {
              deletePracticeSession(confirmDeleteSessionId);
              if (evaluatingSessionId === confirmDeleteSessionId) {
                setEvaluatingSessionId(null);
              }
            }
            setConfirmDeleteSessionId(null);
          }}
        />
      </div>
    );
  }

  // 3. SETUP VIEW (DESIGN.md Section 9.1)
  const nominalBudgetSec = questionCount * questionTimeSec;

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">SMART PRACTICE TIMER</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
          Timer Latihan & Rekam Waktu per Soal
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          Gunakan bersama buku, modul PDF, atau platform tryout eksternal. Sesi tetap berjalan saat kamu berpindah halaman.
        </p>
      </div>

      <PillTabs
        ariaLabel="Pilih mode timer"
        value={mode}
        onChange={setMode}
        options={[
          { value: "QUESTION_TIMER", label: "Question Timer" },
          { value: "POMODORO", label: "Pomodoro" },
          { value: "EXAM_SIMULATION", label: "Exam Simulation" },
        ]}
      />

      <form onSubmit={handleStart} className="instrument-card p-5 sm:p-6 space-y-5 max-w-3xl">
        {setupError ? (
          <p className="text-sm font-medium" role="alert" style={{ color: "var(--status-negative)" }}>
            {setupError}
          </p>
        ) : null}

        {mode === "QUESTION_TIMER" ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="t-section" className="block text-xs font-medium mb-1.5">
                  Section
                </label>
                <select
                  id="t-section"
                  value={section}
                  onChange={(e) => {
                    const nextSec = e.target.value as SectionCode;
                    setSection(nextSec);
                    if (isMixedTopicId(topicId)) {
                      setTopicId(MIXED_TOPIC_IDS[nextSec]);
                      return;
                    }
                    const firstInSection = db.topics.find(
                      (t) => !t.archived && t.section === nextSec
                    );
                    setTopicId(firstInSection?.id ?? "");
                  }}
                  className="input-control"
                >
                  <option value="TWK">TWK</option>
                  <option value="TIU">TIU</option>
                  <option value="TKP">TKP</option>
                </select>
              </div>
              <div>
                <label htmlFor="t-topic" className="block text-xs font-medium mb-1.5">
                  Topik latihan
                </label>
                <select
                  id="t-topic"
                  value={topicId}
                  onChange={(e) => {
                    setTopicId(e.target.value);
                  }}
                  className="input-control"
                >
                  <optgroup label="Drilling Campuran">
                    <option value={MIXED_TOPIC_IDS[section]}>
                      Campuran / Random ({section})
                    </option>
                  </optgroup>
                  {groupedSectionTopics.map((group) => (
                    <optgroup key={group.category} label={group.category}>
                      {group.items.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
            </div>

            {/* Adaptive speed level presets */}
            <div>
              <p className="text-xs font-medium mb-2">Preset kecepatan (Adaptive Speed Training)</p>
              <div className="flex flex-wrap gap-2">
                {SPEED_LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setQuestionTimeSec(lvl.seconds)}
                    className="min-h-[38px] px-3.5 rounded-full border text-xs font-medium"
                    style={{
                      backgroundColor:
                        questionTimeSec === lvl.seconds ? "var(--tab-active-bg)" : "var(--surface-nested)",
                      color:
                        questionTimeSec === lvl.seconds ? "var(--tab-active-text)" : "var(--text-secondary)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {lvl.label} ({lvl.seconds}d)
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="t-count" className="block text-xs font-medium mb-1.5">
                  Jumlah soal
                </label>
                <input
                  id="t-count"
                  type="number"
                  min={1}
                  max={110}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="input-control numeric-value"
                />
              </div>
              <div>
                <label htmlFor="t-sec" className="block text-xs font-medium mb-1.5">
                  Waktu per soal (detik)
                </label>
                <input
                  id="t-sec"
                  type="number"
                  min={5}
                  max={600}
                  value={questionTimeSec}
                  onChange={(e) => setQuestionTimeSec(Number(e.target.value))}
                  className="input-control numeric-value"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                  <span style={{ color: "var(--text-muted)" }}>
                    Default: {defaultQuestionTimeSec}d
                  </span>
                  {questionTimeSec >= 5 && questionTimeSec !== defaultQuestionTimeSec ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          timerPreferences: {
                            ...prev.timerPreferences,
                            defaultQuestionTimeSec: questionTimeSec,
                            warningThresholdSec: Math.min(
                              prev.timerPreferences.warningThresholdSec,
                              Math.max(0, questionTimeSec - 1)
                            ),
                          },
                        }))
                      }
                      className="font-medium underline"
                      style={{ color: "var(--link)" }}
                    >
                      Jadikan default
                    </button>
                  ) : null}
                </div>
              </div>
              <div>
                <label htmlFor="t-warn" className="block text-xs font-medium mb-1.5">
                  Ambang peringatan (detik)
                </label>
                <input
                  id="t-warn"
                  type="number"
                  min={0}
                  max={Math.max(0, questionTimeSec - 1)}
                  value={warningThresholdSec}
                  onChange={(e) => setWarningThresholdSec(Number(e.target.value))}
                  className="input-control numeric-value"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="t-diff" className="block text-xs font-medium mb-1.5">
                  Kesulitan (estimasi)
                </label>
                <select
                  id="t-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="input-control"
                >
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>
              <div>
                <label htmlFor="t-fam" className="block text-xs font-medium mb-1.5">
                  Familiaritas soal
                </label>
                <select
                  id="t-fam"
                  value={familiarity}
                  onChange={(e) => setFamiliarity(e.target.value as QuestionFamiliarity)}
                  className="input-control"
                >
                  <option value="NEW">New (soal baru)</option>
                  <option value="REPEATED">Repeated</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>
              <div>
                <label htmlFor="t-set" className="block text-xs font-medium mb-1.5">
                  ID paket soal
                </label>
                <QuestionSetIdInput
                  id="t-set"
                  value={questionSetId}
                  onChange={setQuestionSetId}
                  suggestions={topicQuestionSetSuggestions}
                  placeholder="Contoh: Paket-03"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={autoNext}
                  onChange={(e) => setAutoNext(e.target.checked)}
                />
                <span>Auto-next saat timeout</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                />
                <span>Aktifkan suara peringatan</span>
              </label>
            </div>

            <div className="nested-surface p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span style={{ color: "var(--text-secondary)" }}>Estimasi total anggaran waktu</span>
              <span className="font-semibold numeric-value">
                {formatSeconds(nominalBudgetSec)} ({questionCount} soal x {questionTimeSec}d)
              </span>
            </div>
          </>
        ) : null}

        {mode === "POMODORO" ? (
          <>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Sesi Pomodoro mencatat durasi aktivitas belajar dan tidak otomatis mengubah estimasi penguasaan soal.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="p-focus" className="block text-xs font-medium mb-1.5">
                  Fokus (menit)
                </label>
                <input
                  id="p-focus"
                  type="number"
                  min={1}
                  max={120}
                  value={pomoFocusMin}
                  onChange={(e) => setPomoFocusMin(Number(e.target.value))}
                  className="input-control numeric-value"
                />
              </div>
              <div>
                <label htmlFor="p-short" className="block text-xs font-medium mb-1.5">
                  Istirahat singkat (menit)
                </label>
                <input
                  id="p-short"
                  type="number"
                  min={1}
                  max={30}
                  value={pomoShortMin}
                  onChange={(e) => setPomoShortMin(Number(e.target.value))}
                  className="input-control numeric-value"
                />
              </div>
              <div>
                <label htmlFor="p-long" className="block text-xs font-medium mb-1.5">
                  Istirahat panjang (menit)
                </label>
                <input
                  id="p-long"
                  type="number"
                  min={5}
                  max={60}
                  value={pomoLongMin}
                  onChange={(e) => setPomoLongMin(Number(e.target.value))}
                  className="input-control numeric-value"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
              />
              <span>Aktifkan notifikasi suara transisi</span>
            </label>
          </>
        ) : null}

        {mode === "EXAM_SIMULATION" ? (
          <>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Countdown bersama untuk seluruh paket soal. Sisa waktu dari satu soal tetap tersedia untuk soal berikutnya, dan kamu dapat menandai serta mengunjungi ulang soal sebelumnya.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ex-min" className="block text-xs font-medium mb-1.5">
                  Total durasi ujian (menit)
                </label>
                <input
                  id="ex-min"
                  type="number"
                  min={5}
                  max={240}
                  value={examMinutes}
                  onChange={(e) => setExamMinutes(Number(e.target.value))}
                  className="input-control numeric-value"
                />
              </div>
              <div>
                <label htmlFor="ex-q" className="block text-xs font-medium mb-1.5">
                  Jumlah soal
                </label>
                <input
                  id="ex-q"
                  type="number"
                  min={1}
                  max={150}
                  value={examQuestions}
                  onChange={(e) => setExamQuestions(Number(e.target.value))}
                  className="input-control numeric-value"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-5">
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={strictMode}
                  onChange={(e) => setStrictMode(e.target.checked)}
                />
                <span>Mode ujian ketat (nonaktifkan tombol Jeda)</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                />
                <span>Suara selesai ujian</span>
              </label>
            </div>
          </>
        ) : null}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <Link href="/practice" className="text-sm underline" style={{ color: "var(--link)" }}>
            Atau catat latihan manual tanpa timer
          </Link>
          <button type="submit" className="btn-primary px-7 min-h-[48px] text-sm">
            Mulai sesi timer
          </button>
        </div>
      </form>

      {/* Pending Evaluation Queue */}
      {pendingSessions.length > 0 ? (
        <section className="instrument-card p-5 sm:p-6 max-w-3xl space-y-3">
          <div>
            <p className="eyebrow">MENUNGGU EVALUASI</p>
            <h2 className="text-lg font-semibold mt-0.5">
              Sesi timer yang belum dievaluasi ({pendingSessions.length})
            </h2>
          </div>
          <ul className="space-y-2.5">
            {pendingSessions.map((s) => {
              const topic = topicMap.get(s.topicId);
              return (
                <li
                  key={s.id}
                  className="nested-surface p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <SectionTag section={s.section} />
                      <span className="font-medium text-sm">
                        {getTopicDisplayName(s.topicId, topicMap, s.section)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs numeric-value" style={{ color: "var(--text-muted)" }}>
                      {formatDateShort(s.date)} | {s.attemptedQuestions}/{s.totalQuestions} soal |{" "}
                      {formatSeconds(s.durationSec)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEvaluatingSessionId(s.id)}
                      className="btn-primary px-4 min-h-[40px] text-xs"
                    >
                      Evaluasi sekarang
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSessionId(s.id)}
                      aria-label={`Hapus draft sesi ${topic?.name ?? s.topicId}`}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full border"
                      style={{
                        borderColor: "var(--border-subtle)",
                        color: "var(--status-negative)",
                      }}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmDeleteSessionId)}
        title="Hapus draft sesi timer?"
        message="Sesi timer yang belum dievaluasi ini akan dihapus permanen dari daftar draft maupun Practice Log."
        confirmLabel="Ya, hapus"
        onCancel={() => setConfirmDeleteSessionId(null)}
        onConfirm={() => {
          if (confirmDeleteSessionId) {
            deletePracticeSession(confirmDeleteSessionId);
          }
          setConfirmDeleteSessionId(null);
        }}
      />
    </div>
  );
}

export default function SmartPracticeTimerPage() {
  return (
    <Suspense fallback={null}>
      <SmartPracticeTimerContent />
    </Suspense>
  );
}
