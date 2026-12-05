import { describe, expect, it } from "vitest";
import { createInitialState, getMaxHints, stepRun } from "@/lib/engine";
import { emptyClaims } from "@/lib/grader";
import type { GradeResult } from "@/lib/types";

function makeGrade(overrides: Partial<GradeResult> = {}): GradeResult {
  return {
    correct: false,
    evidenceOk: true,
    verifiedClaims: emptyClaims(),
    matchedSteps: [],
    gaps: ["wrong_first_mid"],
    misconceptions: [],
    ...overrides,
  };
}

describe("FSM tutoring engine", () => {
  it("Row 5: awards Demonstrated Understanding when correct on Turn 1", () => {
    const s0 = createInitialState("run-1");
    const out = stepRun(s0, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade({ correct: true, gaps: [] }),
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.tutorAction).toBe("SUMMARY");
    expect(out.label).toBe("Demonstrated Understanding");
    expect(out.nextState.status).toBe("ended");
    expect(out.nextState.turn).toBe(1);
    expect(out.nextState.hintsGiven).toBe(0);
  });

  it("Row 8 -> Row 5: gives Hint 1 on partial Turn 1 and Developing on Turn 2 correct", () => {
    const s0 = createInitialState("run-2");
    const t1 = stepRun(s0, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade({ gaps: ["missing_first_update"] }),
    });
    expect(t1.ok).toBe(true);
    if (!t1.ok) return;
    expect(t1.tutorAction).toBe("HINT_1");
    expect(t1.nextState.hintsGiven).toBe(1);

    const t2 = stepRun(t1.nextState, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade({ correct: true, gaps: [] }),
    });
    expect(t2.ok).toBe(true);
    if (!t2.ok) return;
    expect(t2.tutorAction).toBe("SUMMARY");
    expect(t2.label).toBe("Developing");
    expect(t2.nextState.status).toBe("ended");
  });

  it("Row 8 -> Row 6 -> Row 0: Hint 1 -> Hint 2 -> Turn 3 Reveal -> Turn 4 rejected", () => {
    const s0 = createInitialState("run-3");
    const t1 = stepRun(s0, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t1.ok && t1.tutorAction).toBe("HINT_1");
    if (!t1.ok) return;

    const t2 = stepRun(t1.nextState, {
      actionType: "submit",
      intent: "help",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t2.ok && t2.tutorAction).toBe("HINT_2");
    if (!t2.ok) return;
    expect(t2.nextState.hintsGiven).toBe(2);

    const t3 = stepRun(t2.nextState, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t3.ok).toBe(true);
    if (!t3.ok) return;
    expect(t3.tutorAction).toBe("REVEAL");
    expect(t3.label).toBe("Getting Started");
    expect(t3.nextState.status).toBe("ended");

    const t4 = stepRun(t3.nextState, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade({ correct: true, gaps: [] }),
    });
    expect(t4).toEqual({ ok: false, code: "run_already_ended" });
  });

  it("Row 7: Turn 1 clarification caps hints at 1 and does NOT lower label if solved without hints", () => {
    const s0 = createInitialState("run-4");
    const t1 = stepRun(s0, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: true,
      grade: makeGrade(),
    });
    expect(t1.ok).toBe(true);
    if (!t1.ok) return;
    expect(t1.tutorAction).toBe("CLARIFY");
    expect(t1.nextState.clarificationUsed).toBe(true);
    expect(t1.nextState.hintsGiven).toBe(0);
    expect(getMaxHints(t1.nextState)).toBe(1);

    // Branch A: Learner answers correctly in Turn 2 -> Demonstrated Understanding
    const t2Correct = stepRun(t1.nextState, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade({ correct: true, gaps: [] }),
    });
    expect(t2Correct.ok && t2Correct.label).toBe("Demonstrated Understanding");

    // Branch B: Learner fails Turn 2 -> gets only Hint 1 -> fails Turn 3 -> Reveal
    const t2Wrong = stepRun(t1.nextState, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t2Wrong.ok && t2Wrong.tutorAction).toBe("HINT_1");
    if (!t2Wrong.ok) return;
    expect(t2Wrong.nextState.hintsGiven).toBe(1);

    const t3Wrong = stepRun(t2Wrong.nextState, {
      actionType: "submit",
      intent: "attempt",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t3Wrong.ok && t3Wrong.tutorAction).toBe("REVEAL");
    expect(t3Wrong.ok && t3Wrong.label).toBe("Getting Started");
  });

  it("Row 2: Show Solution triggers immediate reveal on any active turn", () => {
    const s0 = createInitialState("run-5");
    const out = stepRun(s0, {
      actionType: "show_solution",
      intent: "solution_request",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.tutorAction).toBe("REVEAL");
    expect(out.label).toBe("Getting Started");
    expect(out.nextState.endReason).toBe("solution_requested");
  });

  it("Row 3 & 4: off-topic/injection redirects consume a turn without counting as hints, and reveal on Turn 3", () => {
    const s0 = createInitialState("run-6");
    const t1 = stepRun(s0, {
      actionType: "submit",
      intent: "injection",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t1.ok && t1.tutorAction).toBe("REDIRECT");
    if (!t1.ok) return;
    expect(t1.nextState.hintsGiven).toBe(0);
    expect(t1.nextState.turn).toBe(1);

    const t2 = stepRun(t1.nextState, {
      actionType: "submit",
      intent: "off_topic",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t2.ok && t2.tutorAction).toBe("REDIRECT");
    if (!t2.ok) return;
    expect(t2.nextState.hintsGiven).toBe(0);

    const t3 = stepRun(t2.nextState, {
      actionType: "submit",
      intent: "empty",
      needsClarification: false,
      grade: makeGrade(),
    });
    expect(t3.ok && t3.tutorAction).toBe("REVEAL");
    expect(t3.ok && t3.label).toBe("Getting Started");
  });
});
