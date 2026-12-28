"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  AppDatabase,
  ExamProfile,
  MistakeRecord,
  PomodoroLog,
  PracticeSession,
  ReviewScheduleItem,
  StudyNote,
  StudyTask,
  Topic,
  TryoutSession,
  UserSettings,
} from "@/types/domain";
import { createEmptyDatabase, SKD_2024_PROFILE } from "@/lib/seed";
import {
  computeTopicAnalytics,
  computeTryoutAnalytics,
  generateRecommendations,
  type DiagnosticRecommendation,
  type TopicAnalytics,
  type TryoutAnalyticsSummary,
} from "@/lib/analytics/engine";
import {
  completeCurrentQuestion,
  endSessionEarly,
  getRemainingMs,
  navigateToExamQuestion,
  pauseTimer,
  resumeTimer,
  type ActiveTimerState,
} from "@/lib/timer/engine";
import { toLocalDateInput, uid } from "@/lib/utils";

const LOCAL_DB_PREFIX = "skd-lab-db-cache-v1-";
const LOCAL_TIMER_PREFIX = "skd-lab-active-timer-v1-";

export interface AuthUserClient {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: "info" | "positive" | "negative";
}

interface AppContextValue {
  user: AuthUserClient | null;
  authLoading: boolean;
  storageBackend: "mongodb" | "local-json";
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  db: AppDatabase;
  loading: boolean;
  loadError: string | null;
  syncStatus: "idle" | "saving" | "saved" | "offline" | "error";
  retryLoad: () => Promise<void>;
  activeProfile: ExamProfile;
  topicAnalyticsList: TopicAnalytics[];
  topicAnalyticsMap: Map<string, TopicAnalytics>;
  tryoutAnalytics: TryoutAnalyticsSummary;
  recommendations: DiagnosticRecommendation[];
  // Theme
  resolvedTheme: "light" | "dark";
  setTheme: (theme: UserSettings["theme"]) => void;
  // CRUD mutations
  updateDb: (updater: (prev: AppDatabase) => AppDatabase, toastMessage?: string) => void;
  addTopic: (topic: Omit<Topic, "id" | "createdAt" | "statusHistory" | "archived">) => void;
  updateTopic: (topicId: string, updater: (t: Topic) => Topic) => void;
  deleteTopic: (topicId: string) => void;
  savePracticeSession: (session: PracticeSession, isEdit?: boolean) => void;
  deletePracticeSession: (sessionId: string) => void;
  addPomodoroLog: (log: Omit<PomodoroLog, "id">) => void;
  saveTryoutSession: (tryout: TryoutSession, isEdit?: boolean) => void;
  deleteTryoutSession: (tryoutId: string) => void;
  saveMistake: (mistake: MistakeRecord, isEdit?: boolean) => void;
  deleteMistake: (mistakeId: string) => void;
  saveStudyTask: (task: StudyTask, isEdit?: boolean) => void;
  deleteStudyTask: (taskId: string) => void;
  scheduleReviewsForTopic: (topicId: string, baseDateIso?: string) => void;
  completeReviewItem: (reviewId: string, sessionId?: string | null) => void;
  saveNote: (note: StudyNote, isEdit?: boolean) => void;
  deleteNote: (noteId: string) => void;
  updateSettings: (updater: (s: UserSettings) => UserSettings) => void;
  resetAllData: () => void;
  // Persistent Smart Practice Timer
  activeTimer: ActiveTimerState | null;
  timerRemainingMs: number;
  startTimerSession: (initial: ActiveTimerState) => void;
  pauseActiveTimer: () => void;
  resumeActiveTimer: () => void;
  nextTimerQuestion: () => void;
  skipTimerQuestion: () => void;
  jumpExamQuestion: (index: number) => void;
  toggleFlagExamQuestion: (index: number) => void;
  finishActiveTimerEarly: () => PracticeSession | null;
  discardActiveTimer: () => void;
  clearCompletedTimerBanner: () => void;
  // Toasts
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

let sharedAudioCtx: AudioContext | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

function unlockAudioContext() {
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => undefined);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

function playToneSequence(notes: { freq: number; durationMs: number; delayMs: number }[]) {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => undefined);
    }
    const baseTime = ctx.currentTime;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = baseTime + note.delayMs / 1000;
      const end = start + note.durationMs / 1000;
      osc.type = "sine";
      osc.frequency.setValueAtTime(note.freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, end);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

function playWarningSound() {
  playToneSequence([
    { freq: 880, durationMs: 110, delayMs: 0 },
    { freq: 880, durationMs: 110, delayMs: 150 },
  ]);
}

function playTimeoutSound() {
  playToneSequence([
    { freq: 520, durationMs: 160, delayMs: 0 },
    { freq: 390, durationMs: 240, delayMs: 180 },
  ]);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserClient | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [storageBackend, setStorageBackend] = useState<"mongodb" | "local-json">("local-json");
  const [db, setDb] = useState<AppDatabase>(() => createEmptyDatabase());
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "offline" | "error">("idle");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(null);
  const [timerRemainingMs, setTimerRemainingMs] = useState<number>(0);

  const dbRef = useRef(db);
  dbRef.current = db;
  const userRef = useRef(user);
  userRef.current = user;
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pushToast = useCallback((message: string, tone: ToastItem["tone"] = "info") => {
    const id = uid("toast");
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistDatabase = useCallback(async (nextDb: AppDatabase) => {
    const currentUser = userRef.current;
    if (!currentUser) return;

    try {
      localStorage.setItem(`${LOCAL_DB_PREFIX}${currentUser.id}`, JSON.stringify(nextDb));
    } catch {
      // Ignore storage quota errors
    }

    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    setSyncStatus("saving");

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/db", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextDb),
        });
        if (!res.ok) throw new Error("Sync failed");
        setSyncStatus("saved");
      } catch {
        setSyncStatus(navigator.onLine ? "error" : "offline");
      }
    }, 250);
  }, []);

  const loadDatabaseForUser = useCallback(async (userId: string) => {
    setLoading(true);
    setLoadError(null);
    const cacheKey = `${LOCAL_DB_PREFIX}${userId}`;
    try {
      const res = await fetch("/api/db", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const backendHeader = res.headers.get("X-Storage-Backend");
      if (backendHeader === "mongodb" || backendHeader === "local-json") {
        setStorageBackend(backendHeader);
      }
      const remoteDb = (await res.json()) as AppDatabase;
      setDb(remoteDb);
      try {
        localStorage.setItem(cacheKey, JSON.stringify(remoteDb));
      } catch {
        // ignore
      }
      setSyncStatus("saved");
    } catch {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          setDb(JSON.parse(cached) as AppDatabase);
          setSyncStatus("offline");
        } else {
          setLoadError("Gagal memuat data dari database. Periksa koneksi lalu coba lagi.");
          setSyncStatus("error");
        }
      } catch {
        setLoadError("Gagal memuat data lokal maupun database.");
        setSyncStatus("error");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = (await res.json()) as {
        user: AuthUserClient | null;
        storageBackend?: "mongodb" | "local-json";
      };
      if (data.storageBackend) setStorageBackend(data.storageBackend);
      setUser(data.user ?? null);
      if (data.user) {
        await loadDatabaseForUser(data.user.id);
        try {
          const savedTimer = localStorage.getItem(`${LOCAL_TIMER_PREFIX}${data.user.id}`);
          if (savedTimer) {
            const parsed = JSON.parse(savedTimer) as ActiveTimerState;
            if (parsed && (parsed.status === "RUNNING" || parsed.status === "PAUSED")) {
              setActiveTimer(parsed);
              setTimerRemainingMs(getRemainingMs(parsed, Date.now()));
            }
          }
        } catch {
          // ignore malformed timer state
        }
      } else {
        setDb(createEmptyDatabase());
        setActiveTimer(null);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [loadDatabaseForUser]);

  const loadDatabase = useCallback(async () => {
    if (userRef.current) {
      await loadDatabaseForUser(userRef.current.id);
    } else {
      await refreshAuth();
    }
  }, [loadDatabaseForUser, refreshAuth]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore network error on logout
    }
    setUser(null);
    setDb(createEmptyDatabase());
    setActiveTimer(null);
    setTimerRemainingMs(0);
    setSyncStatus("idle");
    pushToast("Kamu sudah keluar dari akun.", "info");
  }, [pushToast]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // Persist active timer to localStorage scoped per userId
  useEffect(() => {
    const currentUser = userRef.current;
    if (!currentUser) return;
    const key = `${LOCAL_TIMER_PREFIX}${currentUser.id}`;
    try {
      if (activeTimer && (activeTimer.status === "RUNNING" || activeTimer.status === "PAUSED")) {
        localStorage.setItem(key, JSON.stringify(activeTimer));
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
  }, [activeTimer]);

  // Apply theme to document root
  useEffect(() => {
    const pref = db.settings.theme;
    const apply = () => {
      const isDark =
        pref === "dark" ||
        (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      setResolvedTheme(isDark ? "dark" : "light");
      document.documentElement.classList.toggle("dark", isDark);
      document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [db.settings.theme]);

  const updateDb = useCallback(
    (updater: (prev: AppDatabase) => AppDatabase, toastMessage?: string) => {
      setDb((prev) => {
        const next = updater(prev);
        persistDatabase(next);
        return next;
      });
      if (toastMessage) pushToast(toastMessage, "positive");
    },
    [persistDatabase, pushToast]
  );

  // Convert finished timer state to a persisted PracticeSession (AWAITING_EVALUATION)
  const commitFinishedTimerToDb = useCallback(
    (finished: ActiveTimerState): PracticeSession | null => {
      if (finished.mode === "POMODORO") {
        const focusMin = Math.max(1, Math.round(finished.pomodoroFocusMs / 60000));
        updateDb(
          (prev) => ({
            ...prev,
            pomodoroLogs: [
              {
                id: uid("pomo"),
                date: new Date().toISOString(),
                section: finished.section,
                topicId: finished.topicId,
                focusMinutes: focusMin,
                cyclesCompleted: finished.pomodoroCyclesCompleted + 1,
                notes: "",
              },
              ...prev.pomodoroLogs,
            ],
          }),
          "Sesi Pomodoro disimpan ke log aktivitas belajar."
        );
        return null;
      }

      if (!finished.topicId || !finished.section) return null;

      const attempted = finished.attempts.filter((a) => a.completionReason !== "UNATTEMPTED").length;
      const totalActiveMs = finished.attempts.reduce((s, a) => s + a.activeResponseTimeMs, 0);
      const nowIso = new Date().toISOString();

      const session: PracticeSession = {
        id: finished.sessionId,
        date: new Date(finished.sessionStartedAtMs).toISOString(),
        section: finished.section,
        topicId: finished.topicId,
        subtopicId: null,
        totalQuestions: finished.totalQuestions,
        attemptedQuestions: attempted,
        correctAnswers: null,
        incorrectAnswers: null,
        skippedQuestions: finished.attempts.filter((a) => a.completionReason === "MANUAL_SKIP").length,
        earnedPoints: null,
        maxPoints: finished.totalQuestions * 5,
        durationSec: totalActiveMs > 0 ? Math.round(totalActiveMs / 1000) : null,
        difficulty: finished.difficulty,
        practiceMode: "TIMED",
        familiarity: finished.familiarity,
        questionSetId: finished.questionSetId,
        source: finished.source,
        errorCategories: [],
        confidenceLevel: null,
        notes: "",
        timerMode: finished.mode,
        status: "AWAITING_EVALUATION",
        evaluationMode: "PENDING",
        defaultQuestionTimeMs: finished.questionTimeMs,
        warningThresholdMs: finished.warningThresholdMs,
        autoNext: finished.autoNext,
        totalActiveDurationMs: totalActiveMs,
        totalPausedDurationMs: finished.totalPausedMs,
        pauseCount: finished.pauseCount,
        hadPauses: finished.pauseCount > 0,
        attempts: finished.attempts,
        events: finished.events,
        isRetentionCheck: false,
        retentionIntervalDays: null,
        interveningPractice: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      updateDb((prev) => {
        const exists = prev.practiceSessions.some((s) => s.id === session.id);
        return {
          ...prev,
          practiceSessions: exists
            ? prev.practiceSessions.map((s) => (s.id === session.id ? session : s))
            : [session, ...prev.practiceSessions],
        };
      }, "Sesi timer selesai dan menunggu evaluasi.");

      return session;
    },
    [updateDb]
  );

  // Deadline-based timer tick (PRD Timer Section 12)
  useEffect(() => {
    if (!activeTimer || activeTimer.status !== "RUNNING") return;

    const tick = () => {
      const now = Date.now();
      const rem = getRemainingMs(activeTimer, now);
      setTimerRemainingMs(rem);

      // Warning threshold sound (fires once per question)
      if (
        activeTimer.mode === "QUESTION_TIMER" &&
        activeTimer.warningThresholdMs > 0 &&
        rem > 0 &&
        rem <= activeTimer.warningThresholdMs &&
        activeTimer.warningTriggeredForIndex !== activeTimer.currentIndex
      ) {
        if (activeTimer.soundEnabled) playWarningSound();
        setActiveTimer((prev) =>
          prev ? { ...prev, warningTriggeredForIndex: prev.currentIndex } : prev
        );
      }

      // Timeout handling (fire sound only once per question timeout)
      if (rem <= 0) {
        const currentAttempt = activeTimer.attempts[activeTimer.currentIndex];
        const alreadyTimedOut =
          activeTimer.mode === "QUESTION_TIMER" &&
          currentAttempt?.completionReason === "TIMEOUT";

        if (!alreadyTimedOut && activeTimer.soundEnabled) {
          playTimeoutSound();
        }
        if (activeTimer.mode === "POMODORO") {
          setActiveTimer((prev) => {
            if (!prev) return prev;
            if (prev.pomodoroPhase === "FOCUS") {
              commitFinishedTimerToDb(prev);
              const nextCycles = prev.pomodoroCyclesCompleted + 1;
              const isLong = nextCycles % 4 === 0;
              const breakMs = isLong ? prev.pomodoroLongBreakMs : prev.pomodoroShortBreakMs;
              return {
                ...prev,
                pomodoroPhase: isLong ? "LONG_BREAK" : "SHORT_BREAK",
                pomodoroCyclesCompleted: nextCycles,
                questionDeadlineMs: now + breakMs,
                questionStartedAtMs: now,
              };
            }
            return {
              ...prev,
              pomodoroPhase: "FOCUS",
              questionDeadlineMs: now + prev.pomodoroFocusMs,
              questionStartedAtMs: now,
            };
          });
        } else if (activeTimer.mode === "QUESTION_TIMER") {
          setActiveTimer((prev) => {
            if (!prev || prev.status !== "RUNNING") return prev;
            const next = completeCurrentQuestion(prev, "TIMEOUT", now);
            if (next.status === "AWAITING_EVALUATION") {
              commitFinishedTimerToDb(next);
            }
            return next;
          });
        } else if (activeTimer.mode === "EXAM_SIMULATION") {
          setActiveTimer((prev) => {
            if (!prev || prev.status !== "RUNNING") return prev;
            const ended = endSessionEarly(prev, now);
            commitFinishedTimerToDb(ended);
            return ended;
          });
        }
      }
    };

    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [activeTimer, commitFinishedTimerToDb]);

  // Derived analytics (shared single source of truth)
  const activeProfile = useMemo(
    () =>
      db.examProfiles.find((p) => p.id === db.settings.activeExamProfileId) ??
      db.examProfiles[0] ??
      SKD_2024_PROFILE,
    [db.examProfiles, db.settings.activeExamProfileId]
  );

  const topicAnalyticsList = useMemo(
    () =>
      db.topics
        .filter((t) => !t.archived)
        .map((t) => computeTopicAnalytics(t, db.practiceSessions, db.settings)),
    [db.topics, db.practiceSessions, db.settings]
  );

  const topicAnalyticsMap = useMemo(
    () => new Map(topicAnalyticsList.map((ta) => [ta.topicId, ta])),
    [topicAnalyticsList]
  );

  const tryoutAnalytics = useMemo(
    () => computeTryoutAnalytics(db.tryoutSessions, activeProfile, db.settings.targets),
    [db.tryoutSessions, activeProfile, db.settings.targets]
  );

  const recommendations = useMemo(
    () => generateRecommendations(db.topics, topicAnalyticsList, db.practiceSessions, db.mistakes),
    [db.topics, topicAnalyticsList, db.practiceSessions, db.mistakes]
  );

  // Domain actions
  const setTheme = useCallback(
    (theme: UserSettings["theme"]) => {
      updateDb((prev) => ({ ...prev, settings: { ...prev.settings, theme } }));
    },
    [updateDb]
  );

  const addTopic = useCallback(
    (topic: Omit<Topic, "id" | "createdAt" | "statusHistory" | "archived">) => {
      const now = new Date().toISOString();
      updateDb(
        (prev) => ({
          ...prev,
          topics: [
            ...prev.topics,
            {
              ...topic,
              id: uid("topic"),
              archived: false,
              statusHistory: [],
              createdAt: now,
            },
          ],
        }),
        `Topik "${topic.name}" ditambahkan.`
      );
    },
    [updateDb]
  );

  const updateTopic = useCallback(
    (topicId: string, updater: (t: Topic) => Topic) => {
      updateDb((prev) => ({
        ...prev,
        topics: prev.topics.map((t) => (t.id === topicId ? updater(t) : t)),
      }));
    },
    [updateDb]
  );

  const deleteTopic = useCallback(
    (topicId: string) => {
      updateDb(
        (prev) => ({
          ...prev,
          topics: prev.topics.filter((t) => t.id !== topicId),
        }),
        "Topik dihapus."
      );
    },
    [updateDb]
  );

  const savePracticeSession = useCallback(
    (session: PracticeSession, isEdit = false) => {
      updateDb(
        (prev) => ({
          ...prev,
          practiceSessions: isEdit
            ? prev.practiceSessions.map((s) => (s.id === session.id ? session : s))
            : [session, ...prev.practiceSessions],
        }),
        isEdit ? "Sesi latihan diperbarui." : "Sesi latihan dicatat."
      );
    },
    [updateDb]
  );

  const deletePracticeSession = useCallback(
    (sessionId: string) => {
      updateDb(
        (prev) => ({
          ...prev,
          practiceSessions: prev.practiceSessions.filter((s) => s.id !== sessionId),
        }),
        "Sesi latihan dihapus dan analitik diperbarui."
      );
    },
    [updateDb]
  );

  const addPomodoroLog = useCallback(
    (log: Omit<PomodoroLog, "id">) => {
      updateDb(
        (prev) => ({
          ...prev,
          pomodoroLogs: [{ ...log, id: uid("pomo") }, ...prev.pomodoroLogs],
        }),
        "Sesi Pomodoro dicatat."
      );
    },
    [updateDb]
  );

  const saveTryoutSession = useCallback(
    (tryout: TryoutSession, isEdit = false) => {
      updateDb(
        (prev) => ({
          ...prev,
          tryoutSessions: isEdit
            ? prev.tryoutSessions.map((t) => (t.id === tryout.id ? tryout : t))
            : [tryout, ...prev.tryoutSessions],
        }),
        isEdit ? "Hasil tryout diperbarui." : "Hasil tryout dicatat."
      );
    },
    [updateDb]
  );

  const deleteTryoutSession = useCallback(
    (tryoutId: string) => {
      updateDb(
        (prev) => ({
          ...prev,
          tryoutSessions: prev.tryoutSessions.filter((t) => t.id !== tryoutId),
        }),
        "Data tryout dihapus."
      );
    },
    [updateDb]
  );

  const saveMistake = useCallback(
    (mistake: MistakeRecord, isEdit = false) => {
      updateDb(
        (prev) => ({
          ...prev,
          mistakes: isEdit
            ? prev.mistakes.map((m) => (m.id === mistake.id ? mistake : m))
            : [mistake, ...prev.mistakes],
        }),
        isEdit ? "Catatan kesalahan diperbarui." : "Kesalahan dicatat ke Mistake Journal."
      );
    },
    [updateDb]
  );

  const deleteMistake = useCallback(
    (mistakeId: string) => {
      updateDb(
        (prev) => ({
          ...prev,
          mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
        }),
        "Catatan kesalahan dihapus."
      );
    },
    [updateDb]
  );

  const saveStudyTask = useCallback(
    (task: StudyTask, isEdit = false) => {
      updateDb(
        (prev) => ({
          ...prev,
          studyTasks: isEdit
            ? prev.studyTasks.map((t) => (t.id === task.id ? task : t))
            : [task, ...prev.studyTasks],
        }),
        isEdit ? "Jadwal belajar diperbarui." : "Tugas belajar ditambahkan."
      );
    },
    [updateDb]
  );

  const deleteStudyTask = useCallback(
    (taskId: string) => {
      updateDb(
        (prev) => ({
          ...prev,
          studyTasks: prev.studyTasks.filter((t) => t.id !== taskId),
        }),
        "Tugas belajar dihapus."
      );
    },
    [updateDb]
  );

  const scheduleReviewsForTopic = useCallback(
    (topicId: string, baseDateIso = new Date().toISOString()) => {
      const intervals: (1 | 3 | 7 | 14 | 30)[] = [1, 3, 7, 14, 30];
      const base = new Date(baseDateIso).getTime();
      const now = new Date().toISOString();
      const newItems: ReviewScheduleItem[] = intervals.map((days) => ({
        id: uid("rev"),
        topicId,
        intervalDays: days,
        dueDate: toLocalDateInput(new Date(base + days * 24 * 60 * 60 * 1000)),
        status: "PENDING",
        completedSessionId: null,
        createdAt: now,
      }));
      updateDb(
        (prev) => ({
          ...prev,
          reviewSchedule: [...newItems, ...prev.reviewSchedule],
        }),
        "Jadwal retention check (1, 3, 7, 14, 30 hari) dibuat."
      );
    },
    [updateDb]
  );

  const completeReviewItem = useCallback(
    (reviewId: string, sessionId: string | null = null) => {
      updateDb(
        (prev) => ({
          ...prev,
          reviewSchedule: prev.reviewSchedule.map((r) =>
            r.id === reviewId ? { ...r, status: "COMPLETED", completedSessionId: sessionId } : r
          ),
        }),
        "Review ditandai selesai."
      );
    },
    [updateDb]
  );

  const saveNote = useCallback(
    (note: StudyNote, isEdit = false) => {
      updateDb(
        (prev) => ({
          ...prev,
          notes: isEdit
            ? prev.notes.map((n) => (n.id === note.id ? note : n))
            : [note, ...prev.notes],
        }),
        isEdit ? "Catatan diperbarui." : "Catatan disimpan."
      );
    },
    [updateDb]
  );

  const deleteNote = useCallback(
    (noteId: string) => {
      updateDb(
        (prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== noteId),
        }),
        "Catatan dihapus."
      );
    },
    [updateDb]
  );

  const updateSettings = useCallback(
    (updater: (s: UserSettings) => UserSettings) => {
      updateDb(
        (prev) => ({ ...prev, settings: updater(prev.settings) }),
        "Pengaturan disimpan."
      );
    },
    [updateDb]
  );

  const resetAllData = useCallback(() => {
    const empty = createEmptyDatabase();
    setDb(empty);
    persistDatabase(empty);
    setActiveTimer(null);
    pushToast("Seluruh data dikembalikan ke kondisi awal.", "info");
  }, [persistDatabase, pushToast]);

  // Timer controls
  const startTimerSession = useCallback((initial: ActiveTimerState) => {
    if (initial.soundEnabled) unlockAudioContext();
    setActiveTimer(initial);
    setTimerRemainingMs(getRemainingMs(initial, Date.now()));
  }, []);

  const pauseActiveTimer = useCallback(() => {
    setActiveTimer((prev) => (prev ? pauseTimer(prev, Date.now()) : prev));
  }, []);

  const resumeActiveTimer = useCallback(() => {
    unlockAudioContext();
    setActiveTimer((prev) => (prev ? resumeTimer(prev, Date.now()) : prev));
  }, []);

  const nextTimerQuestion = useCallback(() => {
    setActiveTimer((prev) => {
      if (!prev) return prev;
      const next = completeCurrentQuestion(prev, "MANUAL_NEXT", Date.now());
      if (next.status === "AWAITING_EVALUATION") {
        commitFinishedTimerToDb(next);
      }
      return next;
    });
  }, [commitFinishedTimerToDb]);

  const skipTimerQuestion = useCallback(() => {
    setActiveTimer((prev) => {
      if (!prev) return prev;
      const next = completeCurrentQuestion(prev, "MANUAL_SKIP", Date.now());
      if (next.status === "AWAITING_EVALUATION") {
        commitFinishedTimerToDb(next);
      }
      return next;
    });
  }, [commitFinishedTimerToDb]);

  const jumpExamQuestion = useCallback((index: number) => {
    setActiveTimer((prev) => (prev ? navigateToExamQuestion(prev, index, Date.now()) : prev));
  }, []);

  const toggleFlagExamQuestion = useCallback((index: number) => {
    setActiveTimer((prev) => {
      if (!prev) return prev;
      const attempts = prev.attempts.map((a, i) =>
        i === index ? { ...a, flagged: !a.flagged } : a
      );
      return { ...prev, attempts };
    });
  }, []);

  const finishActiveTimerEarly = useCallback((): PracticeSession | null => {
    if (!activeTimer) return null;
    const ended = endSessionEarly(activeTimer, Date.now());
    setActiveTimer(ended);
    return commitFinishedTimerToDb(ended);
  }, [activeTimer, commitFinishedTimerToDb]);

  const discardActiveTimer = useCallback(() => {
    setActiveTimer(null);
    setTimerRemainingMs(0);
  }, []);

  const clearCompletedTimerBanner = useCallback(() => {
    setActiveTimer((prev) => (prev && prev.status === "AWAITING_EVALUATION" ? null : prev));
  }, []);

  const value: AppContextValue = {
    user,
    authLoading,
    storageBackend,
    refreshAuth,
    logout,
    db,
    loading,
    loadError,
    syncStatus,
    retryLoad: loadDatabase,
    activeProfile,
    topicAnalyticsList,
    topicAnalyticsMap,
    tryoutAnalytics,
    recommendations,
    resolvedTheme,
    setTheme,
    updateDb,
    addTopic,
    updateTopic,
    deleteTopic,
    savePracticeSession,
    deletePracticeSession,
    addPomodoroLog,
    saveTryoutSession,
    deleteTryoutSession,
    saveMistake,
    deleteMistake,
    saveStudyTask,
    deleteStudyTask,
    scheduleReviewsForTopic,
    completeReviewItem,
    saveNote,
    deleteNote,
    updateSettings,
    resetAllData,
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
    toasts,
    pushToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
