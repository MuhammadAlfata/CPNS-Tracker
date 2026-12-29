import type {
  DifficultyLevel,
  ErrorCategory,
  EvidenceStrength,
  ExamProfile,
  PerformanceStatus,
  PracticeSession,
  ScoreTargets,
  SectionCode,
  Topic,
  TryoutSession,
  UserSettings,
} from "@/types/domain";
import { ANALYTICS_VERSION } from "@/lib/seed";

export interface ConsistencyResult {
  sd: number | null;
  label: "Stabil" | "Cukup stabil" | "Tidak stabil" | "Sangat fluktuatif" | "Belum cukup data";
  highest: number | null;
  lowest: number | null;
  range: number | null;
  sampleSessions: number;
}

export interface DifficultyBreakdownItem {
  difficulty: DifficultyLevel;
  sessions: number;
  questions: number;
  accuracy: number | null;
  avgTimeSec: number | null;
}

export interface TopicAnalytics {
  topicId: string;
  section: SectionCode;
  category: string;
  name: string;
  learningStatus: Topic["learningStatus"];
  performanceStatus: PerformanceStatus;
  evidenceStrength: EvidenceStrength;
  totalSessions: number;
  eligibleSessionsCount: number;
  assistedOrRepeatedCount: number;
  eligibleQuestions: number;
  distinctSets: number;
  distinctDays: number;
  accuracy: number | null;
  recentAccuracy: number | null;
  previousAccuracy: number | null;
  improvementDelta: number | null;
  avgTimePerQuestionSec: number | null;
  medianResponseTimeSec: number | null;
  avgCorrectResponseTimeSec: number | null;
  avgIncorrectResponseTimeSec: number | null;
  timeoutRate: number | null;
  skipRate: number | null;
  correctPerMinute: number | null;
  pointsPerMinute: number | null;
  consistency: ConsistencyResult;
  difficultyBreakdown: DifficultyBreakdownItem[];
  lastPracticedAt: string | null;
  retentionPassed: boolean;
  masteryMissingReasons: string[];
  analyticsVersion: string;
}

export interface DiagnosticRecommendation {
  id: string;
  topicId: string;
  topicName: string;
  section: SectionCode;
  priority: number;
  ruleType:
    | "INSUFFICIENT_EVIDENCE"
    | "CONCEPT_RELEARN"
    | "SPEED_DRILL"
    | "ACCURACY_FOCUS"
    | "STRUCTURED_CONSISTENCY"
    | "CALCULATION_DRILL"
    | "RETENTION_PRACTICE"
    | "INCREASE_DIFFICULTY"
    | "COMPLETE_EVALUATION"
    | "MAINTENANCE";
  title: string;
  exerciseType: string;
  suggestedQuestions: number;
  successTarget: string;
  evidenceSummary: string;
}

export interface TryoutAnalyticsSummary {
  totalTryouts: number;
  comparableTryouts: number;
  latest: TryoutSession | null;
  personalBest: TryoutSession | null;
  averageLastFive: {
    twk: number;
    tiu: number;
    tkp: number;
    total: number;
    sampleSize: number;
  } | null;
  passingGradeMetCount: number;
  personalTargetMetCount: number;
  passingGradeStatus: string;
  personalTargetStatus: string;
  targetGap: {
    twk: number;
    tiu: number;
    tkp: number;
    total: number;
  } | null;
}

export function isSessionEvaluated(session: PracticeSession): boolean {
  if (session.status === "ABANDONED" || session.status === "RUNNING" || session.status === "PAUSED") {
    return false;
  }
  if (session.evaluationMode === "PENDING") return false;
  if (session.section === "TKP") {
    return session.earnedPoints !== null && session.totalQuestions > 0;
  }
  return session.correctAnswers !== null && session.totalQuestions > 0;
}

export function isEvidenceEligible(session: PracticeSession): boolean {
  if (!isSessionEvaluated(session)) return false;
  if (session.status !== "COMPLETED") return false;
  const isIndependent =
    session.practiceMode === "INDEPENDENT_UNTIMED" || session.practiceMode === "TIMED";
  const isNew = session.familiarity === "NEW";
  const hasKnownDifficulty = session.difficulty !== "UNKNOWN";
  return isIndependent && isNew && hasKnownDifficulty;
}

export function computeSessionAccuracy(session: PracticeSession): number | null {
  if (!isSessionEvaluated(session) || session.totalQuestions <= 0) return null;
  if (session.section === "TKP") {
    const maxPts = session.maxPoints > 0 ? session.maxPoints : session.totalQuestions * 5;
    if (session.earnedPoints === null || maxPts <= 0) return null;
    return Number(((session.earnedPoints / maxPts) * 100).toFixed(2));
  }
  if (session.correctAnswers === null) return null;
  return Number(((session.correctAnswers / session.totalQuestions) * 100).toFixed(2));
}

export function computeWeightedAccuracy(sessions: PracticeSession[], section: SectionCode): number | null {
  const evaluated = sessions.filter(isSessionEvaluated);
  if (evaluated.length === 0) return null;

  if (section === "TKP") {
    let earned = 0;
    let max = 0;
    for (const s of evaluated) {
      if (s.earnedPoints !== null) {
        earned += s.earnedPoints;
        max += s.maxPoints > 0 ? s.maxPoints : s.totalQuestions * 5;
      }
    }
    return max > 0 ? Number(((earned / max) * 100).toFixed(2)) : null;
  }

  let correct = 0;
  let total = 0;
  for (const s of evaluated) {
    if (s.correctAnswers !== null) {
      correct += s.correctAnswers;
      total += s.totalQuestions;
    }
  }
  return total > 0 ? Number(((correct / total) * 100).toFixed(2)) : null;
}

export function computeStandardDeviation(values: number[]): number | null {
  if (values.length < 2) return null;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Number(Math.sqrt(variance).toFixed(2));
}

export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const med = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return Number(med.toFixed(2));
}

export function computeConsistency(sessions: PracticeSession[]): ConsistencyResult {
  const sorted = [...sessions]
    .filter(isSessionEvaluated)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const accuracies = sorted
    .map(computeSessionAccuracy)
    .filter((v): v is number => v !== null);

  if (accuracies.length < 2) {
    return {
      sd: null,
      label: "Belum cukup data",
      highest: accuracies[0] ?? null,
      lowest: accuracies[0] ?? null,
      range: null,
      sampleSessions: accuracies.length,
    };
  }

  const sd = computeStandardDeviation(accuracies) ?? 0;
  const highest = Math.max(...accuracies);
  const lowest = Math.min(...accuracies);
  const range = Number((highest - lowest).toFixed(2));

  let label: ConsistencyResult["label"] = "Stabil";
  if (sd > 15) label = "Sangat fluktuatif";
  else if (sd > 10) label = "Tidak stabil";
  else if (sd > 5) label = "Cukup stabil";

  return {
    sd,
    label,
    highest,
    lowest,
    range,
    sampleSessions: accuracies.length,
  };
}

export function computeEvidenceStrength(eligibleSessions: PracticeSession[]): {
  strength: EvidenceStrength;
  questions: number;
  sessions: number;
  distinctSets: number;
  distinctDays: number;
} {
  const questions = eligibleSessions.reduce((sum, s) => sum + s.totalQuestions, 0);
  const sessions = eligibleSessions.length;
  const distinctSets = new Set(
    eligibleSessions.map((s) => (s.questionSetId.trim() ? s.questionSetId.trim().toLowerCase() : s.id))
  ).size;
  const distinctDays = new Set(eligibleSessions.map((s) => s.date.slice(0, 10))).size;

  let strength: EvidenceStrength = "LOW";
  if (questions >= 100 && sessions >= 5 && distinctSets >= 3 && distinctDays >= 2) {
    strength = "STRONGER";
  } else if (questions >= 30 && sessions >= 3 && distinctSets >= 2) {
    strength = "MODERATE";
  }

  return { strength, questions, sessions, distinctSets, distinctDays };
}

export function computeTopicAnalytics(
  topic: Topic,
  allSessions: PracticeSession[],
  settings: UserSettings
): TopicAnalytics {
  const topicSessions = allSessions
    .filter((s) => s.topicId === topic.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const evaluatedSessions = topicSessions.filter(isSessionEvaluated);
  const eligibleSessions = topicSessions.filter(isEvidenceEligible);
  const assistedOrRepeatedCount = evaluatedSessions.length - eligibleSessions.length;

  const evidence = computeEvidenceStrength(eligibleSessions);

  // Recent 5 eligible sessions (prefer within 30 days, fallback to latest 5 eligible)
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent30d = eligibleSessions.filter((s) => new Date(s.date).getTime() >= thirtyDaysAgo);
  const recentWindow = (recent30d.length > 0 ? recent30d : eligibleSessions).slice(0, 5);
  const previousWindow = eligibleSessions.slice(recentWindow.length, recentWindow.length + 5);

  const accuracy = computeWeightedAccuracy(eligibleSessions, topic.section);
  const recentAccuracy = computeWeightedAccuracy(recentWindow, topic.section);
  const previousAccuracy = computeWeightedAccuracy(previousWindow, topic.section);
  const improvementDelta =
    recentAccuracy !== null && previousAccuracy !== null
      ? Number((recentAccuracy - previousAccuracy).toFixed(2))
      : null;

  // Speed analytics (only sessions with valid non-null duration)
  const sessionsWithDuration = eligibleSessions.filter((s) => s.durationSec !== null && s.durationSec > 0);
  const totalDurationSec = sessionsWithDuration.reduce((sum, s) => sum + (s.durationSec ?? 0), 0);
  const totalDurationQuestions = sessionsWithDuration.reduce((sum, s) => sum + s.totalQuestions, 0);
  const avgTimePerQuestionSec =
    totalDurationQuestions > 0 ? Number((totalDurationSec / totalDurationQuestions).toFixed(1)) : null;

  let correctPerMinute: number | null = null;
  let pointsPerMinute: number | null = null;
  if (totalDurationSec > 0) {
    const minutes = totalDurationSec / 60;
    if (topic.section === "TKP") {
      const totalPts = sessionsWithDuration.reduce((sum, s) => sum + (s.earnedPoints ?? 0), 0);
      pointsPerMinute = Number((totalPts / minutes).toFixed(2));
    } else {
      const totalCorrect = sessionsWithDuration.reduce((sum, s) => sum + (s.correctAnswers ?? 0), 0);
      correctPerMinute = Number((totalCorrect / minutes).toFixed(2));
    }
  }

  // Question-level timing (strictly from detailed attempts; never infer correctness from total duration)
  const allAttempts = eligibleSessions.flatMap((s) => s.attempts);
  const startedAttempts = allAttempts.filter((a) => a.completionReason !== "UNATTEMPTED");
  const timedNonTimeoutAttempts = startedAttempts.filter(
    (a) =>
      a.activeResponseTimeMs > 0 &&
      !a.suspendedFlag &&
      (a.completionReason !== "TIMEOUT" || a.activeResponseTimeMs > a.allocatedTimeMs)
  );
  const medianResponseTimeSec = computeMedian(
    timedNonTimeoutAttempts.map((a) => a.activeResponseTimeMs / 1000)
  );

  const correctMatchedAttempts = timedNonTimeoutAttempts.filter((a) => a.answerOutcome === "CORRECT");
  const avgCorrectResponseTimeSec =
    correctMatchedAttempts.length > 0
      ? Number(
          (
            correctMatchedAttempts.reduce((s, a) => s + a.activeResponseTimeMs / 1000, 0) /
            correctMatchedAttempts.length
          ).toFixed(1)
        )
      : null;

  const incorrectMatchedAttempts = timedNonTimeoutAttempts.filter((a) => a.answerOutcome === "INCORRECT");
  const avgIncorrectResponseTimeSec =
    incorrectMatchedAttempts.length > 0
      ? Number(
          (
            incorrectMatchedAttempts.reduce((s, a) => s + a.activeResponseTimeMs / 1000, 0) /
            incorrectMatchedAttempts.length
          ).toFixed(1)
        )
      : null;

  const timeoutRate =
    startedAttempts.length > 0
      ? Number(
          (
            (startedAttempts.filter((a) => a.completionReason === "TIMEOUT").length /
              startedAttempts.length) *
            100
          ).toFixed(1)
        )
      : null;

  const skipRate =
    startedAttempts.length > 0
      ? Number(
          (
            (startedAttempts.filter((a) => a.completionReason === "MANUAL_SKIP").length /
              startedAttempts.length) *
            100
          ).toFixed(1)
        )
      : null;

  const consistency = computeConsistency(eligibleSessions);

  // Difficulty breakdown
  const difficulties: DifficultyLevel[] = ["EASY", "MEDIUM", "HARD", "UNKNOWN"];
  const difficultyBreakdown: DifficultyBreakdownItem[] = difficulties.map((diff) => {
    const group = evaluatedSessions.filter((s) => s.difficulty === diff);
    const durGroup = group.filter((s) => s.durationSec !== null && s.durationSec > 0);
    const dSec = durGroup.reduce((sum, s) => sum + (s.durationSec ?? 0), 0);
    const dQ = durGroup.reduce((sum, s) => sum + s.totalQuestions, 0);
    return {
      difficulty: diff,
      sessions: group.length,
      questions: group.reduce((sum, s) => sum + s.totalQuestions, 0),
      accuracy: computeWeightedAccuracy(group, topic.section),
      avgTimeSec: dQ > 0 ? Number((dSec / dQ).toFixed(1)) : null,
    };
  });

  // Retention check (PRD 6.5: >= 7 days, independent, new, no intervening practice)
  const thresholds = topic.section === "TKP" ? settings.tkpThresholds : settings.standardThresholds;
  const retentionSessions = eligibleSessions.filter(
    (s) => s.isRetentionCheck && (s.retentionIntervalDays ?? 0) >= 7 && !s.interveningPractice
  );
  const retentionPassed = retentionSessions.some((s) => {
    const acc = computeSessionAccuracy(s);
    return acc !== null && acc >= thresholds.developingMax;
  });

  // Performance classification (PRD 7.2 & 7.3)
  let performanceStatus: PerformanceStatus = "NOT_ASSESSED";
  const masteryMissingReasons: string[] = [];

  if (evaluatedSessions.length === 0) {
    performanceStatus = "NOT_ASSESSED";
  } else if (evidence.questions < 30 || evidence.sessions < 3 || evidence.distinctSets < 2) {
    performanceStatus = "INSUFFICIENT_EVIDENCE";
  } else {
    const scoreToClassify = recentAccuracy ?? accuracy ?? 0;
    if (scoreToClassify < thresholds.weakMax) {
      performanceStatus = "WEAK";
    } else if (scoreToClassify < thresholds.developingMax) {
      performanceStatus = "DEVELOPING";
    } else if (scoreToClassify < thresholds.proficientMax) {
      performanceStatus = "PROFICIENT";
    } else {
      // Candidate for Mastered: verify stability, speed, target difficulty, and retention
      if (consistency.sd === null || consistency.sd > 10) {
        masteryMissingReasons.push("Performa belum cukup stabil (SD <= 10 poin persentase)");
      }
      if (avgTimePerQuestionSec === null || avgTimePerQuestionSec > topic.targetTimeSec) {
        masteryMissingReasons.push(`Rata-rata waktu belum memenuhi target (${topic.targetTimeSec}d/soal)`);
      }
      const hasTargetDiff = eligibleSessions.some((s) => s.difficulty === topic.targetDifficulty);
      if (!hasTargetDiff) {
        masteryMissingReasons.push(`Belum ada bukti di tingkat kesulitan target (${topic.targetDifficulty})`);
      }
      if (!retentionPassed) {
        masteryMissingReasons.push("Belum lulus evaluasi retensi >= 7 hari tanpa latihan sela");
      }

      performanceStatus = masteryMissingReasons.length === 0 ? "MASTERED" : "PROFICIENT";
    }
  }

  return {
    topicId: topic.id,
    section: topic.section,
    category: topic.category,
    name: topic.name,
    learningStatus: topic.learningStatus,
    performanceStatus,
    evidenceStrength: evidence.strength,
    totalSessions: topicSessions.length,
    eligibleSessionsCount: eligibleSessions.length,
    assistedOrRepeatedCount,
    eligibleQuestions: evidence.questions,
    distinctSets: evidence.distinctSets,
    distinctDays: evidence.distinctDays,
    accuracy,
    recentAccuracy,
    previousAccuracy,
    improvementDelta,
    avgTimePerQuestionSec,
    medianResponseTimeSec,
    avgCorrectResponseTimeSec,
    avgIncorrectResponseTimeSec,
    timeoutRate,
    skipRate,
    correctPerMinute,
    pointsPerMinute,
    consistency,
    difficultyBreakdown,
    lastPracticedAt: topicSessions[0]?.date ?? null,
    retentionPassed,
    masteryMissingReasons,
    analyticsVersion: ANALYTICS_VERSION,
  };
}

export function computeTryoutAnalytics(
  tryouts: TryoutSession[],
  profile: ExamProfile,
  targets: ScoreTargets
): TryoutAnalyticsSummary {
  const sorted = [...tryouts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const comparable = sorted.filter(
    (t) => t.examProfileId === profile.id && t.condition === "TIMED_FULL"
  );

  const latest = comparable[0] ?? sorted[0] ?? null;
  const personalBest =
    comparable.length > 0
      ? comparable.reduce((best, curr) => (curr.totalScore > best.totalScore ? curr : best))
      : sorted.length > 0
        ? sorted.reduce((best, curr) => (curr.totalScore > best.totalScore ? curr : best))
        : null;

  const lastFive = comparable.slice(0, 5);
  const averageLastFive =
    lastFive.length > 0
      ? {
          twk: Number((lastFive.reduce((s, t) => s + t.twkScore, 0) / lastFive.length).toFixed(1)),
          tiu: Number((lastFive.reduce((s, t) => s + t.tiuScore, 0) / lastFive.length).toFixed(1)),
          tkp: Number((lastFive.reduce((s, t) => s + t.tkpScore, 0) / lastFive.length).toFixed(1)),
          total: Number((lastFive.reduce((s, t) => s + t.totalScore, 0) / lastFive.length).toFixed(1)),
          sampleSize: lastFive.length,
        }
      : null;

  const passingGradeMetCount = lastFive.filter(
    (t) =>
      t.twkScore >= profile.sections.TWK.passingGrade &&
      t.tiuScore >= profile.sections.TIU.passingGrade &&
      t.tkpScore >= profile.sections.TKP.passingGrade
  ).length;

  const personalTargetMetCount = lastFive.filter(
    (t) =>
      t.twkScore >= targets.twk &&
      t.tiuScore >= targets.tiu &&
      t.tkpScore >= targets.tkp &&
      t.totalScore >= targets.total
  ).length;

  let passingGradeStatus = "Belum ada tryout penuh sebanding";
  if (lastFive.length > 0 && lastFive.length < 5) {
    passingGradeStatus = `Memenuhi ambang batas ${passingGradeMetCount}/${lastFive.length} tryout (butuh 5 untuk status konsisten)`;
  } else if (lastFive.length >= 5) {
    passingGradeStatus =
      passingGradeMetCount >= 4
        ? `Konsisten memenuhi ambang batas (${passingGradeMetCount}/5)`
        : `Belum konsisten memenuhi ambang batas (${passingGradeMetCount}/5)`;
  }

  let personalTargetStatus = "Belum cukup data (0/5 tryout penuh)";
  if (lastFive.length > 0 && lastFive.length < 5) {
    personalTargetStatus = `Bukti belum cukup (${lastFive.length}/5 tryout penuh sebanding)`;
  } else if (lastFive.length >= 5) {
    personalTargetStatus =
      personalTargetMetCount >= 4
        ? `Consistently Meeting Target (${personalTargetMetCount}/5)`
        : `Target tercapai ${personalTargetMetCount}/5 tryout terakhir`;
  }

  const targetGap = averageLastFive
    ? {
        twk: Number((averageLastFive.twk - targets.twk).toFixed(1)),
        tiu: Number((averageLastFive.tiu - targets.tiu).toFixed(1)),
        tkp: Number((averageLastFive.tkp - targets.tkp).toFixed(1)),
        total: Number((averageLastFive.total - targets.total).toFixed(1)),
      }
    : null;

  return {
    totalTryouts: sorted.length,
    comparableTryouts: comparable.length,
    latest,
    personalBest,
    averageLastFive,
    passingGradeMetCount,
    personalTargetMetCount,
    passingGradeStatus,
    personalTargetStatus,
    targetGap,
  };
}

export function generateRecommendations(
  topics: Topic[],
  topicAnalyticsList: TopicAnalytics[],
  sessions: PracticeSession[],
  mistakes: { topicId: string; errorCategory: ErrorCategory | null }[]
): DiagnosticRecommendation[] {
  const recs: DiagnosticRecommendation[] = [];
  const topicMap = new Map(topics.map((t) => [t.id, t]));

  // Pending evaluation sessions get top actionable priority
  const pendingEvalSessions = sessions.filter((s) => s.status === "AWAITING_EVALUATION");
  for (const s of pendingEvalSessions.slice(0, 3)) {
    const topic = topicMap.get(s.topicId);
    if (!topic) continue;
    recs.push({
      id: `rec-eval-${s.id}`,
      topicId: topic.id,
      topicName: topic.name,
      section: topic.section,
      priority: 100,
      ruleType: "COMPLETE_EVALUATION",
      title: `Selesaikan evaluasi sesi ${topic.name}`,
      exerciseType: "Evaluasi hasil timer",
      suggestedQuestions: s.totalQuestions,
      successTarget: "100% soal terevaluasi agar metrik akurasi dan kecepatan aktif",
      evidenceSummary: `Sesi ${s.date.slice(0, 10)} (${s.attemptedQuestions}/${s.totalQuestions} soal) masih berstatus Awaiting Evaluation.`,
    });
  }

  for (const ta of topicAnalyticsList) {
    const topic = topicMap.get(ta.topicId);
    if (!topic || topic.archived) continue;

    const acc = ta.recentAccuracy ?? ta.accuracy;
    const avgTime = ta.avgTimePerQuestionSec;
    const targetTime = topic.targetTimeSec;
    const calcErrors = mistakes.filter(
      (m) => m.topicId === topic.id && m.errorCategory === "CALCULATION"
    ).length;

    if (ta.performanceStatus === "INSUFFICIENT_EVIDENCE") {
      recs.push({
        id: `rec-ev-${topic.id}`,
        topicId: topic.id,
        topicName: topic.name,
        section: topic.section,
        priority: 65,
        ruleType: "INSUFFICIENT_EVIDENCE",
        title: `Lengkapi diagnostic assessment: ${topic.name}`,
        exerciseType: "Diagnostic set (mandiri, soal baru)",
        suggestedQuestions: Math.max(10, 30 - ta.eligibleQuestions),
        successTarget: "Minimal 30 soal, 3 sesi, dan 2 paket berbeda",
        evidenceSummary: `Baru tersedia ${ta.eligibleQuestions}/30 soal dari ${ta.eligibleSessionsCount}/3 sesi mandiri soal baru.`,
      });
      continue;
    }

    if (ta.performanceStatus === "NOT_ASSESSED") {
      if (topic.learningStatus === "COMPLETED" || topic.learningStatus === "IN_PROGRESS") {
        recs.push({
          id: `rec-na-${topic.id}`,
          topicId: topic.id,
          topicName: topic.name,
          section: topic.section,
          priority: 72,
          ruleType: "INSUFFICIENT_EVIDENCE",
          title: `Uji pemahaman awal: ${topic.name}`,
          exerciseType: "Diagnostic assessment",
          suggestedQuestions: 15,
          successTarget: "Mendapatkan baseline akurasi mandiri",
          evidenceSummary: `Status materi ${topic.learningStatus}, namun belum ada sesi latihan mandiri terevaluasi.`,
        });
      }
      continue;
    }

    if (acc !== null && acc < 65 && avgTime !== null && avgTime <= targetTime * 0.85) {
      recs.push({
        id: `rec-careless-${topic.id}`,
        topicId: topic.id,
        topicName: topic.name,
        section: topic.section,
        priority: 90,
        ruleType: "ACCURACY_FOCUS",
        title: `Fokus ketelitian pada ${topic.name}`,
        exerciseType: "Latihan mandiri tanpa terburu-buru",
        suggestedQuestions: 15,
        successTarget: "Akurasi >= 75% dengan pengecekan langkah",
        evidenceSummary: `Akurasi ${acc}% pada ${ta.eligibleQuestions} soal dengan rata-rata ${avgTime}d/soal (lebih cepat dari target ${targetTime}d).`,
      });
    } else if (acc !== null && acc < 65) {
      recs.push({
        id: `rec-concept-${topic.id}`,
        topicId: topic.id,
        topicName: topic.name,
        section: topic.section,
        priority: 92,
        ruleType: "CONCEPT_RELEARN",
        title: `Pelajari kembali konsep dasar ${topic.name}`,
        exerciseType: "Review materi + latihan bertahap",
        suggestedQuestions: 15,
        successTarget: "Akurasi mencapai >= 70% pada soal baru",
        evidenceSummary: `Akurasi terkini ${acc}% dari ${ta.eligibleQuestions} soal mandiri (${ta.eligibleSessionsCount} sesi).`,
      });
    } else if (acc !== null && acc >= 75 && avgTime !== null && avgTime > targetTime) {
      recs.push({
        id: `rec-speed-${topic.id}`,
        topicId: topic.id,
        topicName: topic.name,
        section: topic.section,
        priority: 82,
        ruleType: "SPEED_DRILL",
        title: `Latihan speed drill: ${topic.name}`,
        exerciseType: "Question Timer mode",
        suggestedQuestions: 15,
        successTarget: `Rata-rata waktu <= ${targetTime}d/soal dengan akurasi >= 80%`,
        evidenceSummary: `Akurasi ${acc}% sudah baik, namun waktu rata-rata ${avgTime}d/soal masih di atas target ${targetTime}d.`,
      });
    } else if (ta.consistency.sd !== null && ta.consistency.sd > 10) {
      recs.push({
        id: `rec-cons-${topic.id}`,
        topicId: topic.id,
        topicName: topic.name,
        section: topic.section,
        priority: 78,
        ruleType: "STRUCTURED_CONSISTENCY",
        title: `Stabilkan performa ${topic.name}`,
        exerciseType: "Latihan terstruktur kesulitan sebanding",
        suggestedQuestions: 20,
        successTarget: "Standar deviasi <= 10 poin persentase",
        evidenceSummary: `Variasi akurasi ${ta.consistency.label} (SD ${ta.consistency.sd} pp, rentang ${ta.consistency.lowest}% sampai ${ta.consistency.highest}%).`,
      });
    } else if (calcErrors >= 3) {
      recs.push({
        id: `rec-calc-${topic.id}`,
        topicId: topic.id,
        topicName: topic.name,
        section: topic.section,
        priority: 75,
        ruleType: "CALCULATION_DRILL",
        title: `Latihan aritmetika dasar untuk ${topic.name}`,
        exerciseType: "Drill berhitung cepat & teliti",
        suggestedQuestions: 20,
        successTarget: "Kesalahan perhitungan turun menjadi 0 pada sesi berikutnya",
        evidenceSummary: `Tercatat ${calcErrors} kesalahan kategori Calculation error pada topik ini.`,
      });
    } else if (ta.performanceStatus === "MASTERED") {
      recs.push({
        id: `rec-maint-${topic.id}`,
        topicId: topic.id,
        topicName: topic.name,
        section: topic.section,
        priority: 30,
        ruleType: "MAINTENANCE",
        title: `Maintenance practice: ${topic.name}`,
        exerciseType: "Retention check berkala",
        suggestedQuestions: 10,
        successTarget: "Pertahankan akurasi >= 85% dan waktu sesuai target",
        evidenceSummary: `Topik sudah Mastered (${acc}% dari ${ta.eligibleQuestions} soal). Jadwalkan pemeliharaan berkala.`,
      });
    }
  }

  return recs.sort((a, b) => b.priority - a.priority);
}
