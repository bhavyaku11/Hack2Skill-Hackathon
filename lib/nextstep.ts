import type { GradeResult, NextStepId, UnderstandingLabel } from "./types";

/**
 * Selects one card-grounded next step recommendation based on observed gaps/misconceptions.
 * When the learner demonstrated full understanding, recommends tracing an absent target.
 */
export function selectNextStep(
  grade: GradeResult,
  label: UnderstandingLabel
): NextStepId {
  if (label === "Demonstrated Understanding" || grade.gaps.length === 0) {
    return "trace_absent_target";
  }

  const m = new Set(grade.misconceptions);

  if (m.has("linear_scan") || m.has("unsorted_assumption")) {
    return "why_sorted_required";
  }
  if (m.has("off_by_one_update") || m.has("wrong_direction")) {
    return "revisit_boundary_updates";
  }
  if (
    m.has("one_based_indexing") ||
    m.has("wrong_mid_formula") ||
    m.has("value_index_confusion")
  ) {
    return "revisit_mid_formula";
  }
  if (m.has("count_confusion")) {
    return "count_inspections";
  }

  const primaryGap = grade.gaps[0];
  switch (primaryGap) {
    case "missing_first_update":
    case "missing_second_update":
    case "missing_initial_bounds":
      return "revisit_boundary_updates";
    case "wrong_first_mid":
    case "wrong_second_mid":
    case "wrong_third_mid":
    case "wrong_final_index":
      return "revisit_mid_formula";
    case "wrong_count":
      return "count_inspections";
    default:
      return "trace_absent_target";
  }
}
