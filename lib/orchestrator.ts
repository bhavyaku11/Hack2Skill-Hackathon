import { z } from "zod";
import { analyzeLearnerMessage } from "./ai/analyst";
import {
  extractClaimsRegex,
  generateFallbackTutorMessage,
  type TutorPromptInput,
} from "./ai/fallback";
import {
  createDefaultAiClient,
  ProviderUnavailableError,
  type AiClient,
} from "./ai/provider";
import { generateTutorReply } from "./ai/tutor";
import { NEXT_STEP_CATALOG } from "./concept";
import { createInitialState, getMaxHints, INTRO_PROMPT_TEXT, stepRun } from "./engine";
import { emptyClaims, gradeClaims, mergeClaims } from "./grader";
import { detectGuardIntent, sanitizeInput } from "./guard";
import {
  checkRateLimitShared,
  claimTurnVersionShared,
  markRunEndedShared,
  registerRunVersionShared,
  releaseTurnVersionShared,
} from "./shared-store";
import {
  registerRunVersion,
  signState,
  verifyState,
} from "./state-token";
import { REFERENCE_TRACE } from "./trace";
import type {
  AnalystOutput,
  ReasoningTrace,
  RunState,
  SummaryData,
  TranscriptEntry,
  TutorAction,
  TutorResponsePayload,
  UnderstandingLabel,
} from "./types";

const RequestBodySchema = z.object({
  stateToken: z.string().optional(),
  message: z.string().optional(),
  action: z.enum(["submit", "show_solution", "new_run"]).optional(),
});

// Best-effort sliding window rate limit per IP (60 requests / 60 seconds)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(clientIp: string, now = Date.now()): boolean {
  if (!clientIp || clientIp === "test") return true;
  const recent = (rateBuckets.get(clientIp) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateBuckets.set(clientIp, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(clientIp, recent);
  if (rateBuckets.size > 500) {
    const firstKey = rateBuckets.keys().next().value;
    if (firstKey) rateBuckets.delete(firstKey);
  }
  return true;
}

function actionToTranscriptKind(action: TutorAction): TranscriptEntry["kind"] {
  switch (action) {
    case "HINT_1":
      return "hint_1";
    case "HINT_2":
      return "hint_2";
    case "CLARIFY":
      return "clarify";
    case "REDIRECT":
      return "redirect";
    case "REVEAL":
      return "reveal";
    case "SUMMARY":
      return "summary";
  }
}

function buildEvidenceReason(state: RunState): string {
  const label = state.label ?? "Getting Started";
  if (label === "Demonstrated Understanding") {
    return state.clarificationUsed
      ? "You traced every middle index (4 → 6 → 5), boundary update (low = 5, high = 5), final index (5), and inspection count (3) accurately after a neutral clarification, with zero hints needed."
      : "You traced every middle index (4 → 6 → 5), boundary update (low = 5, high = 5), final index (5), and inspection count (3) accurately before any hints.";
  }
  if (label === "Developing") {
    return `You reached the complete Binary Search trace (mids 4 → 6 → 5, final index 5, 3 middle elements inspected) after ${state.hintsGiven} progressive hint${state.hintsGiven === 1 ? "" : "s"}.`;
  }
  if (state.endReason === "solution_requested") {
    return "You requested the worked solution before demonstrating the complete trace independently.";
  }
  return "All 3 turns were completed before the full trace was demonstrated, so the worked reference solution was revealed.";
}

function buildSummaryData(state: RunState): SummaryData | null {
  if (state.status !== "ended" || !state.label) return null;
  const nextStepId = state.nextStep ?? "trace_absent_target";
  const nextInfo = NEXT_STEP_CATALOG[nextStepId];
  return {
    label: state.label as UnderstandingLabel,
    reason: buildEvidenceReason(state),
    nextStepId,
    nextStepTitle: nextInfo.title,
    nextStepPrompt: nextInfo.prompt,
    referenceSteps: REFERENCE_TRACE.steps,
    foundIndex: REFERENCE_TRACE.foundIndex,
    inspected: REFERENCE_TRACE.inspected,
  };
}

export function buildInitialPayload(runId?: string): TutorResponsePayload {
  const state = createInitialState(runId);
  registerRunVersion(state.runId, state.turn);
  return {
    stateToken: signState(state),
    stateSummary: {
      runId: state.runId,
      turn: state.turn,
      maxTurns: 3,
      hintsGiven: state.hintsGiven,
      maxHints: getMaxHints(state),
      clarificationUsed: state.clarificationUsed,
      status: state.status,
    },
    transcript: state.transcript,
    tutorMessage: INTRO_PROMPT_TEXT,
    action: "INTRO",
    reasoning: null,
    mirrorClaims: state.claims,
    summaryData: null,
    fallbackMode: false,
  };
}

export interface HandleTutorPostDeps {
  aiClient?: AiClient;
  clientIp?: string;
  skipRateLimit?: boolean;
}

export type OrchestratorResult =
  | { status: 200; body: TutorResponsePayload }
  | {
      status: 400 | 409 | 429;
      body: { error: string; resetRequired?: boolean };
    };

export async function handleTutorPost(
  rawBody: unknown,
  deps: HandleTutorPostDeps = {}
): Promise<OrchestratorResult> {
  if (
    !deps.skipRateLimit &&
    !(await checkRateLimitShared(
      deps.clientIp ?? "unknown",
      RATE_LIMIT_MAX_REQUESTS,
      RATE_LIMIT_WINDOW_MS,
      checkRateLimit
    ))
  ) {
    return {
      status: 429,
      body: { error: "Too many requests. Please pause a few seconds and retry." },
    };
  }

  const parsedBody = RequestBodySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return {
      status: 400,
      body: { error: "Invalid request payload." },
    };
  }

  const { stateToken, message, action } = parsedBody.data;

  if (action === "new_run") {
    const initial = buildInitialPayload();
    await registerRunVersionShared(initial.stateSummary.runId, 0);
    return { status: 200, body: initial };
  }

  if (!stateToken) {
    return {
      status: 400,
      body: {
        error: "Missing session token. Starting a fresh run.",
        resetRequired: true,
      },
    };
  }

  const state = verifyState(stateToken);
  if (!state) {
    return {
      status: 400,
      body: {
        error: "Invalid session state. Starting a fresh run.",
        resetRequired: true,
      },
    };
  }

  if (state.status === "ended" || state.turn >= 3) {
    return {
      status: 409,
      body: {
        error: "This run has ended. Click Start New Run to begin a fresh scenario.",
        resetRequired: true,
      },
    };
  }

  if (!(await claimTurnVersionShared(state.runId, state.turn))) {
    return {
      status: 409,
      body: {
        error:
          "This turn was already submitted (stale session token). Continue from your latest view or click Start New Run.",
        resetRequired: false,
      },
    };
  }

  try {
    const aiClient = deps.aiClient ?? createDefaultAiClient();
  const actionType = action === "show_solution" ? "show_solution" : "submit";
  const sanitizedMessage = sanitizeInput(message ?? "");
  const guardIntent =
    actionType === "show_solution"
      ? "solution_request"
      : detectGuardIntent(sanitizedMessage);

  let analystOutput: AnalystOutput;
  let fallbackMode = false;

  if (
    guardIntent === "empty" ||
    guardIntent === "injection" ||
    guardIntent === "solution_request"
  ) {
    analystOutput = {
      intent: guardIntent,
      needsClarification: false,
      claims: emptyClaims(),
      misconceptions: [],
    };
  } else {
    try {
      analystOutput = await analyzeLearnerMessage({
        aiClient,
        currentText: sanitizedMessage,
        previousLearnerTexts: state.learnerTexts,
      });
    } catch (err) {
      if (err instanceof ProviderUnavailableError) {
        fallbackMode = true;
      } else {
        fallbackMode = true;
      }
      analystOutput = extractClaimsRegex(sanitizedMessage);
    }
  }

  // Keep untrusted empty/injection text out of evidence-checking corpus
  const includeTextInCorpus =
    analystOutput.intent !== "empty" && analystOutput.intent !== "injection";

  const updatedLearnerTexts = includeTextInCorpus
    ? [...state.learnerTexts, sanitizedMessage]
    : [...state.learnerTexts];

  const mergedClaims = includeTextInCorpus
    ? mergeClaims(state.claims, analystOutput.claims)
    : state.claims;

  const grade = gradeClaims(
    mergedClaims,
    updatedLearnerTexts.join("\n"),
    analystOutput.misconceptions
  );

  const stepOutcome = stepRun(state, {
    actionType,
    intent: analystOutput.intent,
    needsClarification: analystOutput.needsClarification,
    grade,
  });

  if (!stepOutcome.ok) {
    return {
      status: 409,
      body: {
        error: "This run has ended. Click Start New Run to begin a fresh scenario.",
        resetRequired: true,
      },
    };
  }

  const { nextState, tutorAction, label, nextStep } = stepOutcome;

  const promptInput: TutorPromptInput = {
    action: tutorAction,
    verifiedClaims: nextState.claims,
    matchedSteps: grade.matchedSteps,
    primaryGap: grade.gaps[0] ?? null,
    misconceptions: grade.misconceptions,
    hintsHistory: state.hintsHistory,
    turn: nextState.turn,
    hintsGiven: nextState.hintsGiven,
    clarificationUsed: nextState.clarificationUsed,
    label,
    nextStep,
    endReason: nextState.endReason,
  };

  let tutorText: string;
  let leakCheckPassed = true;

  // Explicit Show Solution requests trigger immediately without waiting on an LLM call.
  if (fallbackMode || nextState.endReason === "solution_requested") {
    tutorText = generateFallbackTutorMessage(promptInput);
  } else {
    const reply = await generateTutorReply({
      aiClient,
      input: promptInput,
    });
    tutorText = reply.message;
    leakCheckPassed = reply.leakCheckPassed;
    fallbackMode = reply.fallbackMode;
  }

  const learnerDisplayText =
    actionType === "show_solution"
      ? sanitizedMessage || "Show me the solution."
      : sanitizedMessage || "(empty message)";

  const updatedHintsHistory =
    tutorAction === "HINT_1" || tutorAction === "HINT_2"
      ? [...state.hintsHistory, tutorText]
      : [...state.hintsHistory];

  const finalState: RunState = {
    ...nextState,
    learnerTexts: updatedLearnerTexts,
    hintsHistory: updatedHintsHistory,
    transcript: [
      ...state.transcript,
      { role: "learner", text: learnerDisplayText, kind: "attempt" },
      {
        role: "tutor",
        text: tutorText,
        kind: actionToTranscriptKind(tutorAction),
      },
    ],
  };

  const reasoning: ReasoningTrace = {
    intent: analystOutput.intent,
    matchedSteps: grade.matchedSteps,
    primaryGap: grade.gaps[0] ?? null,
    misconceptions: grade.misconceptions,
    action: tutorAction,
    turn: finalState.turn,
    hintsGiven: finalState.hintsGiven,
    clarificationUsed: finalState.clarificationUsed,
    leakCheckPassed,
    fallbackMode,
    evidenceOk: grade.evidenceOk,
  };

  if (finalState.status === "ended") {
    await markRunEndedShared(finalState.runId);
  }

  return {
    status: 200,
    body: {
      stateToken: signState(finalState),
      stateSummary: {
        runId: finalState.runId,
        turn: finalState.turn,
        maxTurns: 3,
        hintsGiven: finalState.hintsGiven,
        maxHints: getMaxHints(finalState),
        clarificationUsed: finalState.clarificationUsed,
        status: finalState.status,
        endReason: finalState.endReason,
      },
      transcript: finalState.transcript,
      tutorMessage: tutorText,
      action: tutorAction,
      reasoning,
      mirrorClaims: finalState.claims,
      summaryData: buildSummaryData(finalState),
      fallbackMode,
    },
  };
  } catch (err) {
    await releaseTurnVersionShared(state.runId, state.turn);
    throw err;
  }
}
