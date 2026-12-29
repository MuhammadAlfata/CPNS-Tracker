import { describe, expect, it } from "vitest";
import {
  completeCurrentQuestion,
  createQuestionTimerState,
  endSessionEarly,
  getCurrentQuestionElapsedMs,
  getRemainingMs,
  pauseTimer,
  resumeTimer,
} from "./engine";

describe("Smart Practice Timer Engine", () => {
  it("calculates deadline-based remaining time and excludes pause duration", () => {
    const t0 = 1_000_000;
    let state = createQuestionTimerState({
      sessionId: "sess-t1",
      mode: "QUESTION_TIMER",
      section: "TIU",
      topicId: "tiu-numerik-deret",
      topicName: "Deret angka",
      difficulty: "MEDIUM",
      familiarity: "NEW",
      source: "Modul",
      questionSetId: "set-1",
      totalQuestions: 3,
      questionTimeSec: 60,
      warningThresholdSec: 5,
      autoNext: true,
      transitionDelaySec: 0,
      soundEnabled: false,
      nowMs: t0,
    });

    // After 15 seconds
    expect(getRemainingMs(state, t0 + 15_000)).toBe(45_000);
    expect(getCurrentQuestionElapsedMs(state, t0 + 15_000)).toBe(15_000);

    // Pause at t0 + 15s for 20s
    state = pauseTimer(state, t0 + 15_000);
    expect(state.status).toBe("PAUSED");
    expect(getRemainingMs(state, t0 + 35_000)).toBe(45_000);

    // Resume at t0 + 35s
    state = resumeTimer(state, t0 + 35_000);
    expect(state.status).toBe("RUNNING");
    expect(state.totalPausedMs).toBe(20_000);
    expect(getRemainingMs(state, t0 + 35_000)).toBe(45_000);
    expect(getCurrentQuestionElapsedMs(state, t0 + 40_000)).toBe(20_000);
  });

  it("does not infer answer correctness on Manual Next or Timeout and prevents duplicate completion", () => {
    const t0 = 2_000_000;
    let state = createQuestionTimerState({
      sessionId: "sess-t2",
      mode: "QUESTION_TIMER",
      section: "TWK",
      topicId: "twk-pilar-negara",
      topicName: "Pilar negara",
      difficulty: "MEDIUM",
      familiarity: "NEW",
      source: "",
      questionSetId: "set-2",
      totalQuestions: 2,
      questionTimeSec: 60,
      warningThresholdSec: 5,
      autoNext: false,
      transitionDelaySec: 0,
      soundEnabled: false,
      nowMs: t0,
    });

    // Timeout on Q1 with autoNext=false
    state = completeCurrentQuestion(state, "TIMEOUT", t0 + 60_000);
    expect(state.attempts[0].completionReason).toBe("TIMEOUT");
    expect(state.attempts[0].answerOutcome).toBe("NOT_EVALUATED");
    expect(state.currentIndex).toBe(0);

    // Duplicate timeout race must be idempotent
    const afterRace = completeCurrentQuestion(state, "TIMEOUT", t0 + 61_000);
    expect(afterRace.events.length).toBe(state.events.length);

    // Pressing Next after timeout (autoNext=false) must advance to Q2 while preserving Q1 TIMEOUT
    // and recording the full overtime duration (60s + 18s = 78s)
    const afterNext = completeCurrentQuestion(afterRace, "MANUAL_NEXT", t0 + 78_000);
    expect(afterNext.currentIndex).toBe(1);
    expect(afterNext.attempts[0].completionReason).toBe("TIMEOUT");
    expect(afterNext.attempts[0].activeResponseTimeMs).toBe(78_000);
    expect(afterNext.attempts[0].answerOutcome).toBe("NOT_EVALUATED");
  });

  it("preserves unattempted questions on early termination", () => {
    const t0 = 3_000_000;
    let state = createQuestionTimerState({
      sessionId: "sess-t3",
      mode: "QUESTION_TIMER",
      section: "TIU",
      topicId: "tiu-figural",
      topicName: "Figural",
      difficulty: "EASY",
      familiarity: "NEW",
      source: "",
      questionSetId: "set-3",
      totalQuestions: 5,
      questionTimeSec: 45,
      warningThresholdSec: 5,
      autoNext: true,
      transitionDelaySec: 0,
      soundEnabled: false,
      nowMs: t0,
    });

    state = completeCurrentQuestion(state, "MANUAL_NEXT", t0 + 20_000);
    state = endSessionEarly(state, t0 + 30_000);

    expect(state.status).toBe("AWAITING_EVALUATION");
    expect(state.attempts[0].completionReason).toBe("MANUAL_NEXT");
    expect(state.attempts[1].completionReason).toBe("SESSION_END");
    expect(state.attempts[2].completionReason).toBe("UNATTEMPTED");
    expect(state.attempts[2].answerOutcome).toBe("NOT_EVALUATED");
  });
});
