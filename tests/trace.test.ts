import { describe, expect, it } from "vitest";
import { CONCEPT_ARRAY, CONCEPT_TARGET, LEARNING_NOTES } from "@/lib/concept";
import { binarySearchTrace, REFERENCE_TRACE } from "@/lib/trace";

describe("binarySearchTrace", () => {
  it("computes the exact reference trace for the Concept Card practice problem", () => {
    expect(REFERENCE_TRACE.found).toBe(true);
    expect(REFERENCE_TRACE.foundIndex).toBe(5);
    expect(REFERENCE_TRACE.inspected).toBe(3);
    expect(REFERENCE_TRACE.steps).toEqual([
      {
        iter: 1,
        low: 0,
        high: 8,
        mid: 4,
        value: 23,
        decision: "31 is greater. Set low = 5",
        nextLow: 5,
        nextHigh: 8,
        found: false,
      },
      {
        iter: 2,
        low: 5,
        high: 8,
        mid: 6,
        value: 38,
        decision: "31 is smaller. Set high = 5",
        nextLow: 5,
        nextHigh: 5,
        found: false,
      },
      {
        iter: 3,
        low: 5,
        high: 5,
        mid: 5,
        value: 31,
        decision: "Target found",
        nextLow: 5,
        nextHigh: 5,
        found: true,
      },
    ]);
  });

  it("matches all six optional coding extension test cases from the Concept Card", () => {
    for (const tc of LEARNING_NOTES.optionalTestCases) {
      const res = binarySearchTrace(tc.array, tc.target);
      expect(res.foundIndex).toBe(tc.expected);
    }
  });

  it("returns -1 for absent targets and empty arrays", () => {
    expect(binarySearchTrace(CONCEPT_ARRAY, CONCEPT_TARGET).foundIndex).toBe(5);
    expect(binarySearchTrace([], 9)).toEqual({
      steps: [],
      foundIndex: -1,
      inspected: 0,
      found: false,
    });
    expect(binarySearchTrace([1, 4, 7, 10, 13], 6).foundIndex).toBe(-1);
  });
});
