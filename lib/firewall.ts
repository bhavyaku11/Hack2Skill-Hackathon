import { normalizeNumberWords } from "./grader";
import type { LearnerClaims, TutorAction } from "./types";

export interface LeakCheckResult {
  ok: boolean;
  violations: string[];
}

function normalizeLeakText(text: string): string {
  return normalizeNumberWords(text)
    .replace(/\bfourth\s+(?=index|position|pos|slot|element)/gi, "4 ")
    .replace(/\bfifth\s+(?=index|position|pos|slot|element)/gi, "5 ")
    .replace(/\bsixth\s+(?=index|position|pos|slot|element)/gi, "6 ")
    .replace(/(?<=\b(?:index|position|pos|slot))\s+fourth\b/gi, " 4")
    .replace(/(?<=\b(?:index|position|pos|slot))\s+fifth\b/gi, " 5")
    .replace(/(?<=\b(?:index|position|pos|slot))\s+sixth\b/gi, " 6");
}

/**
 * Prevents hints, clarifications, redirects, and summaries from leaking forbidden
 * answer facts, solution clues, or fabricated mastery percentages.
 */
export function checkAnswerLeak(
  text: string,
  action: TutorAction,
  verifiedClaims: LearnerClaims
): LeakCheckResult {
  const violations: string[] = [];
  const normalized = normalizeLeakText(text);

  if (action === "REVEAL") {
    return { ok: true, violations };
  }

  if (action === "SUMMARY") {
    if (/\b\d{1,3}\s*%/.test(normalized)) {
      violations.push("arbitrary_percentage");
    }
    return { ok: violations.length === 0, violations };
  }

  // CLARIFY and REDIRECT must not disclose any trace numbers, formulas, or clues.
  if (action === "CLARIFY" || action === "REDIRECT") {
    const neutralRules: Array<[string, RegExp]> = [
      ["trace_mid_value", /\b(23|38)\b/],
      [
        "trace_mid_index",
        /\bmid\w*\s*(?:index)?\s*(?:=|is|:|becomes|equals)\s*[456]\b/i,
      ],
      [
        "trace_bound_update",
        /\b(?:low|high)\s*(?:=|is|:|becomes|equals|to)\s*5\b/i,
      ],
      [
        "final_index_clue",
        /\b(?:index|position|pos|slot|at)\s*(?:is\s*|of\s*|=\s*)?5\b|\b5(?:th)?\s*(?:index|position|pos)\b/i,
      ],
      [
        "count_clue",
        /\b3\s*(?:middle\s*)?(?:elements?|items?|values?|mids?|iterations?|comparisons?|inspections?|checks?|steps?)\b/i,
      ],
      ["update_formula_clue", /\bmid\s*[+-]\s*1\b/i],
      ["mid_formula_clue", /floor\s*\(\s*\(?\s*low\s*\+\s*high/i],
    ];
    for (const [label, pattern] of neutralRules) {
      if (pattern.test(normalized)) {
        violations.push(label);
      }
    }
    return { ok: violations.length === 0, violations };
  }

  // HINT_1 & HINT_2: always block final index, inspection count, and iteration 2+ reveals.
  if (
    /\b(?:index|position|pos|slot)\s*(?:is\s*|=\s*|of\s*)?5\b/i.test(
      normalized
    ) ||
    /\b5(?:th)?\s*(?:index|position|pos)\b/i.test(normalized) ||
    /\bat\s+5\b/i.test(normalized) ||
    /\barray?\[5\]/i.test(normalized) ||
    /\bfound\s+at\s+(?:index\s*|position\s*)?5?\b/i.test(normalized)
  ) {
    violations.push("final_index_5");
  }

  if (
    /\b3\s*(?:middle\s*)?(?:elements?|items?|values?|mids?|iterations?|comparisons?|inspections?|checks?|steps?)\b/i.test(
      normalized
    ) ||
    /\b(?:inspects?|inspected|checks?|checked|compares?|compared|takes?)\s*(?:only\s+|just\s+|in\s+)?3\b/i.test(
      normalized
    )
  ) {
    violations.push("inspected_count_3");
  }

  if (
    /\b38\b/.test(normalized) ||
    /\bmid\w*\s*(?:index)?\s*(?:=|is|:|becomes|equals|to)\s*[56]\b/i.test(
      normalized
    ) ||
    /\b(?:next|second|third)\s+mid\b[^.\n]{0,20}\b[56]\b/i.test(normalized) ||
    /\bhigh\s*(?:=|is|:|becomes|equals|to)\s*5\b/i.test(normalized)
  ) {
    violations.push("later_iteration_reveal");
  }

  // HINT_1 must not reveal the first mid (4 / 23) or low = 5 unless the learner already wrote it.
  if (action === "HINT_1") {
    if (!verifiedClaims.midValues.includes(23) && /\b23\b/.test(normalized)) {
      violations.push("first_mid_value_23");
    }
    if (
      !verifiedClaims.mids.includes(4) &&
      /\bmid\w*\s*(?:index)?\s*(?:=|is|:|becomes|equals|to)\s*4\b/i.test(
        normalized
      )
    ) {
      violations.push("first_mid_index_4");
    }
    if (
      !verifiedClaims.lowUpdates.includes(5) &&
      /\blow\s*(?:=|is|:|becomes|equals|to)\s*5\b/i.test(normalized)
    ) {
      violations.push("first_low_update_5");
    }
  }

  return { ok: violations.length === 0, violations };
}
