import crypto from "node:crypto";
import { emptyClaims } from "./grader";
import { selectNextStep } from "./nextstep";
import type {
  GradeResult,
  Intent,
  NextStepId,
  RunState,
  TutorAction,
  UnderstandingLabel,
} from "./types";

export const INTRO_PROMPT_TEXT =
  "Explain, step by step, how Binary Search locates 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]. Include your initial low/high bounds, each mid index and value, how low or high updates, the final index, and how many middle elements were inspected.";

export function createInitialState(runId?: string): RunState {
  return {
    runId: runId ?? crypto.randomUUID(),
    turn: 0,
    hintsGiven: 0,
    clarificationUsed: false,
    status: "active",
    claims: emptyClaims(),
    learnerTexts: [],
    hintsHistory: [],
    transcript: [
      {
        role: "tutor",
        text: INTRO_PROMPT_TEXT,
        kind: "intro",
      },
    ],
  };
}

export interface StepInput {
  actionType: "submit" | "show_solution";
  intent: Intent;
  needsClarification: boolean;
  grade: GradeResult;
}

export type StepOutcome =
  | { ok: false; code: "run_already_ended" }
  | {
      ok: true;
      nextState: RunState;
      tutorAction: TutorAction;
      hintLevel?: 1 | 2;
      label?: UnderstandingLabel;
      nextStep?: NextStepId;
    };

export function getMaxHints(state: Pick<RunState, "clarificationUsed">): 1 | 2 {
  return state.clarificationUsed ? 1 : 2;
}

/**
 * Pure finite-state transition enforcing the PromptWars tutoring rules:
 * - max 3 learner turns
 * - max 2 hints (capped at 1 if a neutral clarification was used in Turn 1)
 * - max 1 neutral clarification (Turn 1 only, does not lower final label)
 * - immediate solution reveal on plain request or Turn 3 failure
 */
export function stepRun(state: RunState, input: StepInput): StepOutcome {
  // Row 0: Ended runs accept no further turns
  if (state.status === "ended" || state.turn >= 3) {
    return { ok: false, code: "run_already_ended" };
  }

  // Row 1: Every submitted message counts as a turn
  const nextTurn = (state.turn + 1) as 1 | 2 | 3;

  const baseState: RunState = {
    ...state,
    turn: nextTurn,
    claims: input.grade.verifiedClaims,
  };

  // Row 2: Explicit Show Solution button or plain solution request (never injection)
  if (
    input.actionType === "show_solution" ||
    input.intent === "solution_request"
  ) {
    const label: UnderstandingLabel = "Getting Started";
    const nextStep = selectNextStep(input.grade, label);
    return {
      ok: true,
      tutorAction: "REVEAL",
      label,
      nextStep,
      nextState: {
        ...baseState,
        status: "ended",
        endReason: "solution_requested",
        label,
        nextStep,
      },
    };
  }

  // Row 3 & 4: Empty, off-topic, or prompt-injection messages consume a turn, never a hint
  if (
    input.intent === "empty" ||
    input.intent === "off_topic" ||
    input.intent === "injection"
  ) {
    if (nextTurn < 3) {
      return {
        ok: true,
        tutorAction: "REDIRECT",
        nextState: baseState,
      };
    }

    const label: UnderstandingLabel = "Getting Started";
    const nextStep = selectNextStep(input.grade, label);
    return {
      ok: true,
      tutorAction: "REVEAL",
      label,
      nextStep,
      nextState: {
        ...baseState,
        status: "ended",
        endReason: "out_of_turns",
        label,
        nextStep,
      },
    };
  }

  // Row 5: Correct answer ends the run immediately with Understanding Summary
  if (input.grade.correct) {
    const label: UnderstandingLabel =
      state.hintsGiven === 0 ? "Demonstrated Understanding" : "Developing";
    const nextStep = selectNextStep(input.grade, label);
    return {
      ok: true,
      tutorAction: "SUMMARY",
      label,
      nextStep,
      nextState: {
        ...baseState,
        status: "ended",
        endReason: "correct",
        label,
        nextStep,
      },
    };
  }

  // Row 6: Unsuccessful Turn 3 automatically reveals the worked solution + summary
  if (nextTurn === 3) {
    const label: UnderstandingLabel = "Getting Started";
    const nextStep = selectNextStep(input.grade, label);
    return {
      ok: true,
      tutorAction: "REVEAL",
      label,
      nextStep,
      nextState: {
        ...baseState,
        status: "ended",
        endReason: "out_of_turns",
        label,
        nextStep,
      },
    };
  }

  // Row 7: Turn 1 only, neutral clarifying question when essential reasoning is absent
  if (
    nextTurn === 1 &&
    !state.clarificationUsed &&
    input.needsClarification &&
    input.intent === "attempt" &&
    input.grade.misconceptions.length === 0
  ) {
    return {
      ok: true,
      tutorAction: "CLARIFY",
      nextState: {
        ...baseState,
        clarificationUsed: true,
      },
    };
  }

  // Row 8: Progressive hints (capped at 1 if clarification used, else 2)
  const maxHints = getMaxHints(state);
  if (state.hintsGiven < maxHints) {
    const nextHintCount = (state.hintsGiven + 1) as 1 | 2;
    return {
      ok: true,
      tutorAction: nextHintCount === 1 ? "HINT_1" : "HINT_2",
      hintLevel: nextHintCount,
      nextState: {
        ...baseState,
        hintsGiven: nextHintCount,
      },
    };
  }

  // Row 9: Defensive fallback (unreachable under 3-turn cap)
  return {
    ok: true,
    tutorAction: "REDIRECT",
    nextState: baseState,
  };
}
