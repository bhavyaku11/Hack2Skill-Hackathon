import type { LearnerClaims, TutorAction } from "./types";

export interface LeakCheckResult {
  ok: boolean;
  violations: string[];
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

  if (action === "REVEAL") {
    return { ok: true, violations };
  }

  if (action === "SUMMARY") {
    if (/\b\d{1,3}\s*%/.test(text)) {
      violations.push("arbitrary_percentage");
    }
    return { ok: violations.length === 0, violations };
  }

  // CLARIFY and REDIRECT must not disclose any trace numbers, formulas, or clues.
  if (action === "CLARIFY" || action === "REDIRECT") {
    const neutralRules: Array<[string, RegExp]> = [
      ["trace_mid_value", /\b(23|38)\b/],
      ["trace_mid_index", /\bmid\w*\s*(index)?\s*(=|is|:|becomes)\s*[456]\b/i],
      ["trace_bound_update", /\b(low|high)\s*(=|is|:|becomes|to)\s*5\b/i],
      ["final_index_clue", /\b(index|position)\s*(is\s*|of\s*)?5\b/i],
      ["count_clue", /\b(3|three)\s*(middle\s*)?(elements?|inspections?|comparisons?|checks?|steps?)\b/i],
      ["update_formula_clue", /\bmid\s*[+-]\s*1\b/i],
      ["mid_formula_clue", /floor\s*\(\s*\(?\s*low\s*\+\s*high/i],
    ];
    for (const [label, pattern] of neutralRules) {
      if (pattern.test(text)) {
        violations.push(label);
      }
    }
    return { ok: violations.length === 0, violations };
  }

  // HINT_1 & HINT_2: always block final index, inspection count, and iteration 2+ reveals.
  if (
    /\b(index|position)\s*(is\s*|of\s*)?5\b/i.test(text) ||
    /\barray?\[5\]/i.test(text) ||
    /\bfound\s+at\s+(index\s*)?5?\b/i.test(text)
  ) {
    violations.push("final_index_5");
  }

  if (
    /\b(3|three)\s*(middle\s*)?(elements?|inspections?|comparisons?|checks?|steps?)\b/i.test(
      text
    )
  ) {
    violations.push("inspected_count_3");
  }

  if (
    /\b38\b/.test(text) ||
    /\bmid\w*\s*(index)?\s*(=|is|:|becomes)\s*[56]\b/i.test(text) ||
    /\bhigh\s*(=|is|:|becomes|to)\s*5\b/i.test(text)
  ) {
    violations.push("later_iteration_reveal");
  }

  // HINT_1 must not reveal the first mid (4 / 23) or low = 5 unless the learner already wrote it.
  if (action === "HINT_1") {
    if (!verifiedClaims.midValues.includes(23) && /\b23\b/.test(text)) {
      violations.push("first_mid_value_23");
    }
    if (
      !verifiedClaims.mids.includes(4) &&
      /\bmid\w*\s*(index)?\s*(=|is|:|becomes)\s*4\b/i.test(text)
    ) {
      violations.push("first_mid_index_4");
    }
    if (
      !verifiedClaims.lowUpdates.includes(5) &&
      /\blow\s*(=|is|:|becomes|to)\s*5\b/i.test(text)
    ) {
      violations.push("first_low_update_5");
    }
  }

  return { ok: violations.length === 0, violations };
}
