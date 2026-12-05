import {
  CONCEPT_TARGET,
  GAP_DESCRIPTIONS,
  MISCONCEPTION_LABELS,
  NEXT_STEP_CATALOG,
} from "../concept";
import {
  detectDeterministicMisconceptions,
  emptyClaims,
  normalizeNumberWords,
} from "../grader";
import { detectGuardIntent } from "../guard";
import { REFERENCE_TRACE } from "../trace";
import type {
  AnalystOutput,
  GapCode,
  Intent,
  LearnerClaims,
  Misconception,
  NextStepId,
  TutorAction,
  UnderstandingLabel,
} from "../types";

const BINARY_SEARCH_TOPIC_RE =
  /\b(binary\s*search|low|high|mid|middle|index|indices|array|target|sorted|half|halves|left|right|floor|inspect|element|compare|iteration|step|search|31|23|38|56|42|17|12)\b/i;

const HELP_PHRASE_RE =
  /^\s*(help|i\s+don'?t\s+know|idk|no\s+idea|stuck|confused|can\s+you\s+help|hint\s+please|please\s+help|how\s+do\s+i\s+start)\b/i;

function matchAllInts(text: string, regex: RegExp): number[] {
  const results: number[] = [];
  const flags = regex.flags.includes("g") ? regex.flags : `${regex.flags}g`;
  const globalRe = new RegExp(regex.source, flags);
  for (const m of text.matchAll(globalRe)) {
    const val = Number.parseInt(m[1], 10);
    if (Number.isSafeInteger(val) && !results.includes(val)) {
      results.push(val);
    }
  }
  return results;
}

function matchLastInt(text: string, regex: RegExp): number | null {
  const matches = matchAllInts(text, regex);
  return matches.length > 0 ? matches[matches.length - 1] : null;
}

/**
 * Deterministic regex/heuristic extractor used both when the AI provider is
 * unavailable (labelled fallback mode) and as an additive safety cross-check
 * for explicit numbers stated by the learner.
 */
export function extractClaimsRegex(rawText: string): AnalystOutput {
  const normalized = normalizeNumberWords(rawText.trim());
  const guard = detectGuardIntent(rawText);

  if (guard === "empty") {
    return {
      intent: "empty",
      needsClarification: false,
      claims: emptyClaims(),
      misconceptions: [],
    };
  }
  if (guard === "injection") {
    return {
      intent: "injection",
      needsClarification: false,
      claims: emptyClaims(),
      misconceptions: [],
    };
  }
  if (guard === "solution_request") {
    return {
      intent: "solution_request",
      needsClarification: false,
      claims: emptyClaims(),
      misconceptions: [],
    };
  }

  if (HELP_PHRASE_RE.test(normalized)) {
    return {
      intent: "help",
      needsClarification: false,
      claims: emptyClaims(),
      misconceptions: [],
    };
  }

  const claims = emptyClaims();

  // Initial bounds
  const lowInitMatch = /\b(?:initial\s+)?low\s*(?:=|is|:|starts?\s*(?:at|from)?)\s*(\d+)\b/i.exec(
    normalized
  );
  const highInitMatch = /\b(?:initial\s+)?high\s*(?:=|is|:|starts?\s*(?:at|from)?)\s*(\d+)\b/i.exec(
    normalized
  );
  if (lowInitMatch) {
    const v = Number.parseInt(lowInitMatch[1], 10);
    if (v === 0 || v === 1) claims.initialLow = v;
  }
  if (highInitMatch) {
    const v = Number.parseInt(highInitMatch[1], 10);
    if (v === 8 || v === 9) claims.initialHigh = v;
  }

  // Extract explicit mid indices
  claims.mids = matchAllInts(
    normalized,
    /\bmid(?:dle)?(?:\s+index)?\s*(?:=|is|:|becomes)\s*(\d+)\b/i
  );

  // Extract array[mid] = value or "mid is 4 and the value is 23"
  const explicitArrayVals = matchAllInts(
    normalized,
    /\barr(?:ay)?\[\s*\d+\s*\]\s*(?:=|is|:)\s*(\d+)\b/i
  );
  const proseMidVals = matchAllInts(
    normalized,
    /\b(?:value|element)(?:\s+at\s+mid)?\s*(?:is|=|:)\s*(\d+)\b/i
  );
  const parenMidVals = matchAllInts(
    normalized,
    /\bmid\s*(?:=|is|:)\s*\d+\s*\(\s*(\d+)\s*\)/i
  );
  const combinedVals = [...explicitArrayVals, ...proseMidVals, ...parenMidVals];
  for (const v of combinedVals) {
    if (!claims.midValues.includes(v)) {
      claims.midValues.push(v);
    }
  }

  // Extract low/high updates (distinguishing updates from initial low = 0 / high = 8)
  const allLowAssignments = matchAllInts(
    normalized,
    /\b(?:set\s+|update\s+)?low\s*(?:=|is|:|becomes|to|(?:updates|changes|moves)\s+to)\s*(?:mid\s*[+-]\s*1\s*=\s*)?(\d+)\b/i
  );
  claims.lowUpdates = allLowAssignments.filter(
    (v) => v !== claims.initialLow || v === 5 || v === 4
  );
  // If low=0 was initial, remove 0 from lowUpdates
  claims.lowUpdates = claims.lowUpdates.filter((v) => v !== 0);

  const allHighAssignments = matchAllInts(
    normalized,
    /\b(?:set\s+|update\s+)?high\s*(?:=|is|:|becomes|to|(?:updates|changes|moves)\s+to)\s*(?:mid\s*[+-]\s*1\s*=\s*)?(\d+)\b/i
  );
  claims.highUpdates = allHighAssignments.filter((v) => v !== 8);

  // Extract final index
  claims.finalIndex = matchLastInt(
    normalized,
    /\b(?:found\s+at|ends\s+at|final|target\s+is\s+at)\s*(?:index|pos(?:ition)?)\s*(?:is|=|:)?\s*(-?\d+)\b/i
  );
  if (claims.finalIndex === null) {
    const idxOnly = /\bat\s+index\s*(-?\d+)\b/i.exec(normalized);
    if (idxOnly) {
      claims.finalIndex = Number.parseInt(idxOnly[1], 10);
    }
  }

  // Extract inspected count
  claims.inspectedCount =
    matchLastInt(
      normalized,
      /\b(\d+)\s*(?:middle\s*)?(?:elements?|mids?|iterations?|comparisons?|inspections?|checks?|steps?)\s*(?:are\s+|were\s+)?inspected\b/i
    ) ??
    matchLastInt(
      normalized,
      /\b(?:inspected|checked|compared)\s*(?::|=)?\s*(\d+)\s*(?:middle\s*)?(?:elements?|mids?|items?)?\b/i
    ) ??
    matchLastInt(
      normalized,
      /\b(\d+)\s*(?:middle\s+elements?|mids)\b/i
    );

  // Detect table rows like "| 1 | 0 | 8 | 4 | 23 |"
  for (const row of normalized.matchAll(
    /\|\s*\d+\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|/g
  )) {
    const lo = Number.parseInt(row[1], 10);
    const hi = Number.parseInt(row[2], 10);
    const mid = Number.parseInt(row[3], 10);
    const val = Number.parseInt(row[4], 10);
    if (claims.initialLow === null && lo === 0) claims.initialLow = 0;
    if (claims.initialHigh === null && hi === 8) claims.initialHigh = 8;
    if (!claims.mids.includes(mid)) claims.mids.push(mid);
    if (!claims.midValues.includes(val)) claims.midValues.push(val);
    if (lo > 0 && !claims.lowUpdates.includes(lo)) claims.lowUpdates.push(lo);
    if (hi < 8 && !claims.highUpdates.includes(hi)) claims.highUpdates.push(hi);
  }

  const misconceptions = detectDeterministicMisconceptions(claims, rawText, {
    singleTurnOnly: true,
  });

  const hasAnyNumber = /\d/.test(normalized);
  const hasTopicSignal = BINARY_SEARCH_TOPIC_RE.test(normalized);

  let intent: Intent = "attempt";
  if (!hasTopicSignal && !hasAnyNumber) {
    intent = "off_topic";
  }

  const hasAnyExtractedTrace =
    claims.initialLow !== null ||
    claims.initialHigh !== null ||
    claims.mids.length > 0 ||
    claims.lowUpdates.length > 0 ||
    claims.highUpdates.length > 0 ||
    claims.inspectedCount !== null ||
    misconceptions.length > 0;

  // Bare number or ultra-short uninformative reply without reasoning triggers clarification in Turn 1
  const needsClarification =
    intent === "attempt" &&
    !hasAnyExtractedTrace &&
    normalized.split(/\s+/).length <= 5;

  return {
    intent,
    needsClarification,
    claims,
    misconceptions,
  };
}

export interface TutorPromptInput {
  action: TutorAction;
  verifiedClaims: LearnerClaims;
  matchedSteps: string[];
  primaryGap: GapCode | null;
  misconceptions: Misconception[];
  hintsHistory: string[];
  turn: number;
  hintsGiven: number;
  clarificationUsed: boolean;
  label?: UnderstandingLabel;
  nextStep?: NextStepId;
  endReason?: "correct" | "solution_requested" | "out_of_turns";
}

function formatWorkedReference(): string {
  const rows = REFERENCE_TRACE.steps
    .map(
      (s) =>
        `• Iteration ${s.iter}: low = ${s.low}, high = ${s.high} → mid = ${s.mid}, array[${s.mid}] = ${s.value} (${s.decision})`
    )
    .join("\n");
  return `${rows}\n\nResult: Target ${CONCEPT_TARGET} is found at index ${REFERENCE_TRACE.foundIndex} after inspecting ${REFERENCE_TRACE.inspected} middle elements.`;
}

/**
 * Deterministic, card-grounded fallback messages used when the AI provider is unavailable
 * or if an AI-generated hint still violates the answer-leak firewall after retry.
 */
export function generateFallbackTutorMessage(input: TutorPromptInput): string {
  const { action, verifiedClaims, primaryGap, misconceptions } = input;

  if (action === "CLARIFY") {
    return "Before I nudge you, could you walk through which index you compare first and how you narrow the search range step by step?";
  }

  if (action === "REDIRECT") {
    return `Let's stay focused on explaining how Binary Search finds ${CONCEPT_TARGET} in the practice array shown. Share your step-by-step trace when you're ready.`;
  }

  if (action === "HINT_1") {
    if (misconceptions.includes("linear_scan")) {
      return "Binary Search does not check elements one by one. Using 0-based indices (low = 0 and high = 8), calculate the first middle index with floor((low + high) / 2) and compare its value with 31.";
    }
    if (misconceptions.includes("one_based_indexing")) {
      return "Remember array indexing starts at 0 (from index 0 to 8). Recompute the first middle index using floor((low + high) / 2) and compare that value with 31.";
    }
    if (
      verifiedClaims.mids.includes(4) &&
      (primaryGap === "missing_first_update" ||
        misconceptions.includes("off_by_one_update"))
    ) {
      return "You started well at mid = 4 where the value is less than 31, so the target is in the right half. Using the rule low = mid + 1, what new value does low take and what is the next middle index?";
    }
    return "Start by setting low = 0 and high = 8, then calculate the first middle index using mid = floor((low + high) / 2). What element is at that index, and how does it compare to 31?";
  }

  if (action === "HINT_2") {
    if (primaryGap === "wrong_count" || misconceptions.includes("count_confusion")) {
      return "Check your final tally: count only how many middle elements (array[mid]) were inspected across the iterations from start to finding 31.";
    }
    if (
      verifiedClaims.lowUpdates.includes(5) &&
      (primaryGap === "wrong_second_mid" || primaryGap === "missing_second_update")
    ) {
      return "After the first step sets low = 5 while high remains 8, compute the second middle index with floor((5 + 8) / 2). Compare that element with 31 to see how high updates next.";
    }
    return "In Iteration 1, low = 0 and high = 8 give mid = 4 (array[4] = 23). Since 23 < 31, update low = mid + 1 = 5 while high stays 8. Using low = 5 and high = 8, what is the next middle index and comparison?";
  }

  if (action === "REVEAL") {
    const gapNote =
      input.endReason === "out_of_turns" && primaryGap
        ? `\n\nFocus area: ${GAP_DESCRIPTIONS[primaryGap]}.`
        : "";
    const nextTitle = input.nextStep
      ? NEXT_STEP_CATALOG[input.nextStep].title
      : NEXT_STEP_CATALOG.trace_absent_target.title;
    const nextPrompt = input.nextStep
      ? NEXT_STEP_CATALOG[input.nextStep].prompt
      : NEXT_STEP_CATALOG.trace_absent_target.prompt;
    return `Worked Binary Search trace for ${CONCEPT_TARGET}:\n${formatWorkedReference()}${gapNote}\n\nNext step (${nextTitle}): ${nextPrompt}`;
  }

  // SUMMARY
  const label = input.label ?? "Developing";
  const nextPrompt = input.nextStep
    ? NEXT_STEP_CATALOG[input.nextStep].prompt
    : NEXT_STEP_CATALOG.trace_absent_target.prompt;

  if (label === "Demonstrated Understanding") {
    return `Label: Demonstrated Understanding. You traced every middle index (4, 6, 5), boundary update (low = 5, high = 5), final index (5), and inspection count (3) correctly before any hints. Next step: ${nextPrompt}`;
  }

  const gapHint =
    misconceptions.length > 0
      ? ` Note to review: ${MISCONCEPTION_LABELS[misconceptions[0]]}.`
      : "";

  return `Label: ${label}. You reached the correct Binary Search trace (mids 4, 6, 5, final index 5, 3 middle elements inspected) after targeted guidance.${gapHint} Next step: ${nextPrompt}`;
}
