import { describe, expect, it } from "vitest";
import {
  computeConsistency,
  computeSessionAccuracy,
  computeTopicAnalytics,
  computeTryoutAnalytics,
  computeWeightedAccuracy,
  isEvidenceEligible,
} from "./engine";
import { createEmptyDatabase, SKD_2024_PROFILE } from "@/lib/seed";
import type { PracticeSession, TryoutSession } from "@/types/domain";

function makeSession(overrides: Partial<PracticeSession>): PracticeSession {
  const now = new Date().toISOString();
  return {
    id: overrides.id ?? "sess-1",
    date: overrides.date ?? now,
    section: overrides.section ?? "TIU",
    topicId: overrides.topicId ?? "tiu-numerik-deret",
    subtopicId: null,
    totalQuestions: 10,
    attemptedQuestions: 10,
    correctAnswers: 8,
    incorrectAnswers: 2,
    skippedQuestions: 0,
    earnedPoints: null,
    maxPoints: 50,
    durationSec: 500,
    difficulty: "MEDIUM",
    practiceMode: "TIMED",
    familiarity: "NEW",
    questionSetId: "set-a",
    source: "Buku SKD",
    errorCategories: [],
    confidenceLevel: 4,
    notes: "",
    timerMode: null,
    status: "COMPLETED",
    evaluationMode: "QUICK",
    defaultQuestionTimeMs: null,
    warningThresholdMs: null,
    autoNext: false,
    totalActiveDurationMs: 500000,
    totalPausedDurationMs: 0,
    pauseCount: 0,
    hadPauses: false,
    attempts: [],
    events: [],
    isRetentionCheck: false,
    retentionIntervalDays: null,
    interveningPractice: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe("Analytics Engine (PRD Sections 6, 7, 9, 10)", () => {
  it("computes weighted accuracy by question count, not simple average of session percentages", () => {
    const s1 = makeSession({ id: "s1", totalQuestions: 10, correctAnswers: 5, incorrectAnswers: 5 }); // 50%
    const s2 = makeSession({ id: "s2", totalQuestions: 40, correctAnswers: 40, incorrectAnswers: 0 }); // 100%
    // Simple average would be 75%. Weighted = 45/50 = 90%.
    expect(computeWeightedAccuracy([s1, s2], "TIU")).toBe(90);
  });

  it("computes TKP accuracy from earned points divided by maximum possible points", () => {
    const tkp = makeSession({
      section: "TKP",
      topicId: "tkp-pelayanan-publik",
      totalQuestions: 10,
      correctAnswers: null,
      incorrectAnswers: null,
      earnedPoints: 42,
      maxPoints: 50,
    });
    expect(computeSessionAccuracy(tkp)).toBe(84);
  });

  it("excludes assisted and repeated sessions from independent mastery evidence", () => {
    const assisted = makeSession({ practiceMode: "ASSISTED" });
    const repeated = makeSession({ familiarity: "REPEATED" });
    const unknownDiff = makeSession({ difficulty: "UNKNOWN" });
    const eligible = makeSession({ practiceMode: "TIMED", familiarity: "NEW", difficulty: "MEDIUM" });

    expect(isEvidenceEligible(assisted)).toBe(false);
    expect(isEvidenceEligible(repeated)).toBe(false);
    expect(isEvidenceEligible(unknownDiff)).toBe(false);
    expect(isEvidenceEligible(eligible)).toBe(true);
  });

  it("does not treat missing duration as 0 seconds", () => {
    const db = createEmptyDatabase();
    const topic = db.topics.find((t) => t.id === "tiu-numerik-deret")!;
    const s1 = makeSession({ id: "s1", durationSec: null, questionSetId: "set-1" });
    const s2 = makeSession({ id: "s2", durationSec: 500, totalQuestions: 10, questionSetId: "set-2" });
    const s3 = makeSession({ id: "s3", durationSec: null, questionSetId: "set-3" });

    const ta = computeTopicAnalytics(topic, [s1, s2, s3], db.settings);
    expect(ta.avgTimePerQuestionSec).toBe(50);
  });

  it("requires minimum 30 questions, 3 sessions, and 2 distinct sets before classifying mastery", () => {
    const db = createEmptyDatabase();
    const topic = db.topics.find((t) => t.id === "tiu-numerik-deret")!;
    topic.learningStatus = "COMPLETED"; // Completing material must NOT make performance Mastered

    const twoSessions = [
      makeSession({ id: "s1", totalQuestions: 15, correctAnswers: 15, incorrectAnswers: 0, questionSetId: "set-1" }),
      makeSession({ id: "s2", totalQuestions: 15, correctAnswers: 15, incorrectAnswers: 0, questionSetId: "set-2" }),
    ];

    const insufficient = computeTopicAnalytics(topic, twoSessions, db.settings);
    expect(insufficient.performanceStatus).toBe("INSUFFICIENT_EVIDENCE");

    const threeSessions = [
      ...twoSessions,
      makeSession({ id: "s3", totalQuestions: 10, correctAnswers: 9, incorrectAnswers: 1, questionSetId: "set-2" }),
    ];
    const proficient = computeTopicAnalytics(topic, threeSessions, db.settings);
    // >= 85% but no retention check yet -> stays PROFICIENT with missing reasons
    expect(proficient.performanceStatus).toBe("PROFICIENT");
    expect(proficient.masteryMissingReasons.length).toBeGreaterThan(0);
  });

  it("classifies consistency standard deviation according to PRD 6.3", () => {
    const stable = [
      makeSession({ id: "1", correctAnswers: 8, incorrectAnswers: 2 }),
      makeSession({ id: "2", correctAnswers: 8, incorrectAnswers: 2 }),
      makeSession({ id: "3", correctAnswers: 9, incorrectAnswers: 1 }),
    ];
    expect(computeConsistency(stable).label).toBe("Stabil");
  });

  it("evaluates tryout readiness across 5 comparable full tryouts", () => {
    const db = createEmptyDatabase();
    const tryouts: TryoutSession[] = Array.from({ length: 5 }, (_, i) => ({
      id: `to-${i}`,
      date: `2026-12-0${i + 1}`,
      name: `TO ${i + 1}`,
      platform: "CAT BKN",
      examProfileId: SKD_2024_PROFILE.id,
      twkScore: 130,
      tiuScore: 150,
      tkpScore: 205,
      totalScore: 485,
      totalQuestions: 110,
      durationMinutes: 95,
      unansweredCount: 0,
      condition: "TIMED_FULL",
      notes: "",
      createdAt: new Date().toISOString(),
    }));

    const summary = computeTryoutAnalytics(tryouts, SKD_2024_PROFILE, db.settings.targets);
    expect(summary.comparableTryouts).toBe(5);
    expect(summary.personalTargetStatus).toContain("Consistently Meeting Target");
  });
});
