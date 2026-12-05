import { REFERENCE_TRACE } from "./trace";
import type {
  GapCode,
  GradeResult,
  LearnerClaims,
  Misconception,
} from "./types";

export function emptyClaims(): LearnerClaims {
  return {
    initialLow: null,
    initialHigh: null,
    mids: [],
    midValues: [],
    lowUpdates: [],
    highUpdates: [],
    finalIndex: null,
    inspectedCount: null,
  };
}

const COMPOUND_NUMBER_WORDS: Array<[RegExp, string]> = [
  [/\btwenty[\s-]+three\b/gi, "23"],
  [/\bthirty[\s-]+one\b/gi, "31"],
  [/\bthirty[\s-]+eight\b/gi, "38"],
  [/\bforty[\s-]+two\b/gi, "42"],
  [/\bfifty[\s-]+six\b/gi, "56"],
  [/\bseventeen\b/gi, "17"],
  [/\btwelve\b/gi, "12"],
];

const SINGLE_NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
};

/**
 * Replaces English cardinal number words with digits so numeric evidence checks
 * recognise written counts/indices such as "three middle elements" or "four".
 */
export function normalizeNumberWords(text: string): string {
  let out = text;
  for (const [pattern, replacement] of COMPOUND_NUMBER_WORDS) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|thirteen|fourteen|fifteen|sixteen|eighteen|nineteen|twenty)\b/gi,
    (match) => SINGLE_NUMBER_WORDS[match.toLowerCase()] ?? match
  );
  return out;
}

export function extractNumbersInText(text: string): Set<number> {
  const normalized = normalizeNumberWords(text);
  const matches = normalized.match(/-?\d+/g) ?? [];
  const nums = new Set<number>();
  for (const token of matches) {
    const parsed = Number.parseInt(token, 10);
    if (Number.isSafeInteger(parsed)) {
      nums.add(parsed);
    }
  }
  return nums;
}

function dedupePreserveOrder(values: number[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const v of values) {
    if (!seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

function mergeSequence(
  prev: number[],
  next: number[],
  expectedSeq: readonly number[]
): number[] {
  if (next.length === 0) return [...prev];
  // If learner previously gave a wrong start and now starts cleanly on the expected path, replace.
  if (prev.length > 0 && prev[0] !== expectedSeq[0] && next[0] === expectedSeq[0]) {
    return dedupePreserveOrder(next);
  }
  // If the latest response already contains the complete 3-step sequence, prefer it.
  if (next.length >= 3 && next[0] === expectedSeq[0]) {
    return dedupePreserveOrder(next);
  }
  // Allow correcting a wrong later step (e.g. [4, 5] -> [6, 5] => [4, 6, 5])
  if (prev[0] === expectedSeq[0] && next[0] === expectedSeq[1]) {
    return dedupePreserveOrder([prev[0], ...next]);
  }
  if (
    prev.length >= 2 &&
    prev[0] === expectedSeq[0] &&
    prev[1] === expectedSeq[1] &&
    next[0] === expectedSeq[2]
  ) {
    return dedupePreserveOrder([prev[0], prev[1], ...next]);
  }
  return dedupePreserveOrder([...prev, ...next]);
}

function mergeUpdateArray(prev: number[], next: number[], expectedVal: number): number[] {
  if (next.length === 0) return [...prev];
  if (prev.length > 0 && !prev.includes(expectedVal) && next.includes(expectedVal)) {
    return dedupePreserveOrder(next);
  }
  return dedupePreserveOrder([...prev, ...next]);
}

/**
 * Merges newly extracted claims into prior run claims across turns so learners
 * who fix only the missing part keep credit for earlier verified steps.
 */
export function mergeClaims(prev: LearnerClaims, next: LearnerClaims): LearnerClaims {
  const expectedMids = REFERENCE_TRACE.steps.map((s) => s.mid);
  const expectedVals = REFERENCE_TRACE.steps.map((s) => s.value);

  return {
    initialLow: next.initialLow !== null ? next.initialLow : prev.initialLow,
    initialHigh: next.initialHigh !== null ? next.initialHigh : prev.initialHigh,
    mids: mergeSequence(prev.mids, next.mids, expectedMids),
    midValues: mergeSequence(prev.midValues, next.midValues, expectedVals),
    lowUpdates: mergeUpdateArray(prev.lowUpdates, next.lowUpdates, 5),
    highUpdates: mergeUpdateArray(prev.highUpdates, next.highUpdates, 5),
    finalIndex: next.finalIndex !== null ? next.finalIndex : prev.finalIndex,
    inspectedCount:
      next.inspectedCount !== null ? next.inspectedCount : prev.inspectedCount,
  };
}

/**
 * Strips any claimed numbers that never appeared in the learner's own messages.
 * Guards against an LLM analyst being tricked into hallucinating a passing trace.
 */
export function verifyEvidence(
  claims: LearnerClaims,
  allLearnerText: string
): { evidenceOk: boolean; verifiedClaims: LearnerClaims } {
  const present = extractNumbersInText(allLearnerText);
  let evidenceOk = true;

  const checkScalar = (val: number | null): number | null => {
    if (val === null) return null;
    if (present.has(val)) return val;
    evidenceOk = false;
    return null;
  };

  const checkArray = (arr: number[]): number[] => {
    const kept: number[] = [];
    for (const v of arr) {
      if (present.has(v)) {
        kept.push(v);
      } else {
        evidenceOk = false;
      }
    }
    return kept;
  };

  const verifiedClaims: LearnerClaims = {
    initialLow: checkScalar(claims.initialLow),
    initialHigh: checkScalar(claims.initialHigh),
    mids: checkArray(claims.mids),
    midValues: checkArray(claims.midValues),
    lowUpdates: checkArray(claims.lowUpdates),
    highUpdates: checkArray(claims.highUpdates),
    finalIndex: checkScalar(claims.finalIndex),
    inspectedCount: checkScalar(claims.inspectedCount),
  };

  return {
    evidenceOk,
    verifiedClaims,
  };
}

export function detectDeterministicMisconceptions(
  claims: LearnerClaims,
  allLearnerText: string,
  options: { singleTurnOnly?: boolean } = {}
): Misconception[] {
  const lower = allLearnerText.toLowerCase();
  const found = new Set<Misconception>();

  if (
    /\bone[\s-]+by[\s-]+one\b|\blinear\b|\bevery element\b|\bsequentially\b|\bcheck(s|ing)?\s+3\s*,\s*8\s*,\s*12/.test(
      lower
    ) ||
    (claims.mids.length >= 3 &&
      claims.mids[0] === 0 &&
      claims.mids[1] === 1 &&
      claims.mids[2] === 2)
  ) {
    found.add("linear_scan");
  }

  if (
    /\b1[-\s]?based\b|\bindex\s+1\s+to\s+9\b|\blow\s*=\s*1\b.*\bhigh\s*=\s*9\b/.test(
      lower
    ) ||
    (claims.initialLow === 1 && claims.initialHigh === 9) ||
    (claims.mids.length > 0 && claims.mids[0] === 5 && claims.finalIndex === 6)
  ) {
    found.add("one_based_indexing");
  }

  if (
    claims.lowUpdates.includes(4) ||
    claims.highUpdates.includes(6) ||
    /\blow\s*=\s*mid\b(?!\s*[+-])|\bhigh\s*=\s*mid\b(?!\s*[+-])/.test(lower)
  ) {
    found.add("off_by_one_update");
  }

  if (claims.finalIndex === 31) {
    found.add("value_index_confusion");
  }

  if (
    !options.singleTurnOnly &&
    claims.mids.length > 0 &&
    claims.mids[0] !== 4 &&
    !found.has("one_based_indexing") &&
    !found.has("linear_scan")
  ) {
    found.add("wrong_mid_formula");
  }

  // Strip negated or discarded-half phrases ("eliminate/discard the left half", "don't go left")
  // before checking whether the learner claimed the wrong search direction.
  const directionSurface = lower
    .replace(
      /\b(?:discard(?:s|ed|ing)?|eliminat(?:e|es|ed|ing)|drop(?:s|ped|ping)?|ignor(?:e|es|ed|ing)|skip(?:s|ped|ping)?|exclud(?:e|es|ed|ing)|remov(?:e|es|ed|ing)|reject(?:s|ed|ing)?|rul(?:e|es|ed|ing)\s+out)\s+(?:the\s+|that\s+|this\s+)?(?:left|right)\s+half\b/g,
      " "
    )
    .replace(
      /\b(?:don'?t|do\s+not|never|not)\s+(?:go|move|search)\s+(?:to\s+)?(?:the\s+)?(?:left|right)(?:\s+half)?\b/g,
      " "
    );

  if (
    /\b(?:23|mid\s*=?\s*4)\b[^.\n]{0,45}\b(?:go\s+left|search\s+(?:the\s+)?left|left\s+half|set\s+high\s*=|high\s*=\s*[0-4])\b/i.test(
      directionSurface
    ) ||
    /\b23\s*(?:>|is\s+(?:greater|bigger|larger)\s+than)\s*31\b/i.test(lower) ||
    /\b31\s*(?:<|is\s+(?:smaller|less)\s+than)\s*23\b/i.test(lower) ||
    /\b(?:38|mid\s*=?\s*6)\b[^.\n]{0,45}\b(?:go\s+right|search\s+(?:the\s+)?right|right\s+half|set\s+low\s*=|low\s*=\s*[6-9])\b/i.test(
      directionSurface
    ) ||
    /\b38\s*(?:<|is\s+(?:smaller|less)\s+than)\s*31\b/i.test(lower) ||
    /\b31\s*(?:>|is\s+(?:greater|bigger|larger)\s+than)\s*38\b/i.test(lower)
  ) {
    found.add("wrong_direction");
  }

  if (
    !options.singleTurnOnly &&
    claims.inspectedCount !== null &&
    claims.inspectedCount !== REFERENCE_TRACE.inspected &&
    (claims.mids.includes(4) || claims.finalIndex === 5)
  ) {
    found.add("count_confusion");
  }

  if (/\bunsorted\b|\bno need to sort\b|\bdoes not need to be sorted\b/.test(lower)) {
    found.add("unsorted_assumption");
  }

  return [...found];
}

export function gradeClaims(
  rawClaims: LearnerClaims,
  allLearnerText: string,
  analystMisconceptions: Misconception[] = []
): GradeResult {
  const { evidenceOk, verifiedClaims } = verifyEvidence(rawClaims, allLearnerText);
  const expectedMids = REFERENCE_TRACE.steps.map((s) => s.mid); // [4, 6, 5]
  const expectedVals = REFERENCE_TRACE.steps.map((s) => s.value); // [23, 38, 31]

  const matchedSteps: string[] = [];
  const gaps: GapCode[] = [];

  const hasInitialBounds =
    verifiedClaims.initialLow === 0 && verifiedClaims.initialHigh === 8;
  if (hasInitialBounds) {
    matchedSteps.push("Initial bounds: low = 0, high = 8");
  }

  const firstMidOk =
    verifiedClaims.mids[0] === expectedMids[0] &&
    verifiedClaims.midValues[0] === expectedVals[0];
  if (firstMidOk) {
    matchedSteps.push("Iteration 1: mid = 4 (value 23)");
  } else {
    gaps.push("wrong_first_mid");
  }

  const firstUpdateOk = verifiedClaims.lowUpdates.includes(5);
  if (firstUpdateOk) {
    matchedSteps.push("Update 1: low = 5");
  } else {
    gaps.push("missing_first_update");
  }

  const secondMidOk =
    verifiedClaims.mids[1] === expectedMids[1] &&
    verifiedClaims.midValues[1] === expectedVals[1];
  if (secondMidOk) {
    matchedSteps.push("Iteration 2: mid = 6 (value 38)");
  } else {
    gaps.push("wrong_second_mid");
  }

  const secondUpdateOk = verifiedClaims.highUpdates.includes(5);
  if (secondUpdateOk) {
    matchedSteps.push("Update 2: high = 5");
  } else {
    gaps.push("missing_second_update");
  }

  const thirdMidOk =
    verifiedClaims.mids[2] === expectedMids[2] &&
    verifiedClaims.midValues[2] === expectedVals[2];
  if (thirdMidOk) {
    matchedSteps.push("Iteration 3: mid = 5 (value 31)");
  } else {
    gaps.push("wrong_third_mid");
  }

  const finalIndexOk = verifiedClaims.finalIndex === REFERENCE_TRACE.foundIndex;
  if (finalIndexOk) {
    matchedSteps.push("Final index: 5");
  } else {
    gaps.push("wrong_final_index");
  }

  const countOk = verifiedClaims.inspectedCount === REFERENCE_TRACE.inspected;
  if (countOk) {
    matchedSteps.push("Inspected count: 3");
  } else {
    gaps.push("wrong_count");
  }

  if (!hasInitialBounds) {
    gaps.push("missing_initial_bounds");
  }

  const midsExact =
    verifiedClaims.mids.length === expectedMids.length &&
    verifiedClaims.mids.every((m, idx) => m === expectedMids[idx]);
  const midValuesExact =
    verifiedClaims.midValues.length === expectedVals.length &&
    verifiedClaims.midValues.every((v, idx) => v === expectedVals[idx]);

  const deterministicMisconceptions = detectDeterministicMisconceptions(
    verifiedClaims,
    allLearnerText
  );
  const noWrongDirection = !deterministicMisconceptions.includes("wrong_direction");

  // Validate all 5 Concept Card §3.C checklist items + comparison direction
  const correct =
    evidenceOk &&
    hasInitialBounds &&
    midsExact &&
    midValuesExact &&
    firstUpdateOk &&
    secondUpdateOk &&
    finalIndexOk &&
    countOk &&
    noWrongDirection;

  const misconceptions = Array.from(
    new Set<Misconception>([
      ...deterministicMisconceptions,
      ...analystMisconceptions,
    ])
  ).filter((m) => !(correct && m === "wrong_mid_formula"));

  return {
    correct,
    evidenceOk,
    verifiedClaims,
    matchedSteps,
    gaps,
    misconceptions,
  };
}
