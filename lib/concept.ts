import type { GapCode, Misconception, NextStepId } from "./types";

export const CONCEPT_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const;
export const CONCEPT_TARGET = 31;

export const LEARNING_OBJECTIVE =
  "By the end of the learning interaction, the learner should be able to explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.";

export const LEARNING_NOTES = {
  whatIs:
    "Binary Search is an efficient searching algorithm used to find an element in a sorted collection. Instead of checking every element one by one, it repeatedly divides the search range into two halves.",
  steps: [
    "Initialise low to the first index and high to the last index.",
    "Calculate the middle index: mid = floor((low + high) / 2).",
    "Compare the middle element with the target: if equal, found; if middle element < target, update low = mid + 1 (search right half); if middle element > target, update high = mid - 1 (search left half).",
    "Repeat while low <= high.",
    "If low > high, the target is not present.",
  ],
  importantPoints: [
    "The input must be sorted in ascending order.",
    "Array indexing starts from zero.",
    "Each iteration eliminates approximately half of the remaining search range.",
    "Time complexity: O(log n). Auxiliary space (iterative): O(1).",
    "All array elements are distinct.",
  ],
  checklist: [
    "The initial values of low and high.",
    "The mid index and corresponding array element in every iteration.",
    "How low or high changes after each comparison.",
    "The final index at which the target is found.",
    "The number of middle elements inspected.",
  ],
  evaluationCheckpoints: [
    "Why Binary Search requires sorted input.",
    "How the middle index is calculated.",
    "Why one half of the search range can be discarded.",
    "How low and high are updated.",
    "Why the algorithm terminates when the target is found or the search range becomes invalid.",
  ],
  suggestedHints: {
    hint1:
      "Guide the learner to calculate the first middle index and compare its value with the target.",
    hint2:
      "Help the learner narrow the remaining search range based on the first comparison, without directly revealing the final answer.",
  },
  optionalTestCases: [
    { array: [3, 8, 12, 17, 23, 31, 38, 42, 56], target: 31, expected: 5 },
    { array: [2, 5, 9, 14, 18, 21, 27], target: 2, expected: 0 },
    { array: [2, 5, 9, 14, 18, 21, 27], target: 27, expected: 6 },
    { array: [1, 4, 7, 10, 13], target: 6, expected: -1 },
    { array: [], target: 9, expected: -1 },
    { array: [8], target: 8, expected: 0 },
  ],
} as const;

export const CONCEPT_CARD_SUMMARY = `
CONCEPT CARD — BINARY SEARCH (ONLY SOURCE OF TRUTH)
Array (0-indexed, ascending, distinct): [${CONCEPT_ARRAY.join(", ")}] (indices 0 to ${CONCEPT_ARRAY.length - 1})
Target: ${CONCEPT_TARGET}

Rules:
1. Initialise low = 0, high = ${CONCEPT_ARRAY.length - 1}.
2. Mid formula: mid = floor((low + high) / 2).
3. Compare array[mid] with target:
   - If array[mid] == target: target found at mid.
   - If array[mid] < target: search right half by setting low = mid + 1.
   - If array[mid] > target: search left half by setting high = mid - 1.
4. Repeat while low <= high. If low > high, target is not present.
5. Time complexity: O(log n), iterative auxiliary space: O(1), input must be sorted ascending, 0-based indexing.

Practice Task Requirements:
1. Initial low and high
2. mid index and array[mid] in every iteration
3. How low or high changes after each comparison
4. Final index where target is found
5. Number of middle elements inspected
`.trim();

export const NEXT_STEP_CATALOG: Record<
  NextStepId,
  { title: string; prompt: string }
> = {
  trace_absent_target: {
    title: "Trace an absent target",
    prompt:
      "Trace Binary Search on [1, 4, 7, 10, 13] for target 6 and notice the exact iteration where low > high ends the loop.",
  },
  edge_empty_array: {
    title: "Check the empty-array termination condition",
    prompt:
      "Trace Binary Search on [] for target 9 to see how low = 0 and high = -1 satisfies low > high immediately.",
  },
  edge_single_element: {
    title: "Trace a single-element boundary",
    prompt:
      "Trace Binary Search on [8] for target 8 and verify why low <= high must include equality.",
  },
  revisit_mid_formula: {
    title: "Revisit 0-based indexing and mid = floor((low + high) / 2)",
    prompt:
      "Practice computing mid = floor((low + high) / 2) with 0-based indices on [2, 5, 9, 14, 18, 21, 27] for target 2.",
  },
  revisit_boundary_updates: {
    title: "Practice low = mid + 1 and high = mid - 1 updates",
    prompt:
      "Trace [2, 5, 9, 14, 18, 21, 27] for target 27, writing out why mid itself is excluded with mid + 1 / mid - 1.",
  },
  why_sorted_required: {
    title: "Contrast Binary Search vs. linear checking",
    prompt:
      "Compare inspecting middle elements and halving the range in [3, 8, 12, 17, 23, 31, 38, 42, 56] against checking 1-by-1, and explain why sorted order makes discarding half safe.",
  },
  count_inspections: {
    title: "Track middle elements inspected",
    prompt:
      "Re-trace [2, 5, 9, 14, 18, 21, 27] for target 27 and count only the mid elements compared against the target.",
  },
  try_coding_extension: {
    title: "Trace boundary elements (index 0 and last index)",
    prompt:
      "Trace [2, 5, 9, 14, 18, 21, 27] for both target 2 (first index) and target 27 (last index) to solidify boundary updates.",
  },
};

export const MISCONCEPTION_LABELS: Record<Misconception, string> = {
  linear_scan: "Linear scan (checking elements one by one)",
  wrong_mid_formula: "Incorrect middle index calculation",
  off_by_one_update: "Off-by-one boundary update (risk of reusing mid)",
  wrong_direction: "Searched the wrong half after comparison",
  one_based_indexing: "1-based indexing instead of 0-based",
  value_index_confusion: "Confused array value with array index",
  count_confusion: "Miscounted middle elements inspected",
  unsorted_assumption: "Missed sorted-order precondition",
};

export const GAP_DESCRIPTIONS: Record<GapCode, string> = {
  missing_initial_bounds: "Initial low (0) and high (8) bounds",
  wrong_first_mid: "First middle index calculation and array[mid] comparison",
  missing_first_update: "Updating low = mid + 1 after the first comparison",
  wrong_second_mid: "Second middle index and value comparison",
  missing_second_update: "Updating high = mid - 1 after the second comparison",
  wrong_third_mid: "Third middle index where the target is located",
  wrong_final_index: "Final 0-based index where target 31 is found",
  wrong_count: "Total count of middle elements inspected",
};
