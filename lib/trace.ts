import { CONCEPT_ARRAY, CONCEPT_TARGET } from "./concept";
import type { BinarySearchTraceResult, TraceStep } from "./types";

/**
 * Computes the exact deterministic Binary Search trace on an ascending sorted array.
 */
export function binarySearchTrace(
  array: readonly number[],
  target: number
): BinarySearchTraceResult {
  const steps: TraceStep[] = [];
  let low = 0;
  let high = array.length - 1;
  let iter = 0;

  while (low <= high) {
    iter += 1;
    const mid = Math.floor((low + high) / 2);
    const value = array[mid];

    if (value === target) {
      steps.push({
        iter,
        low,
        high,
        mid,
        value,
        decision: "Target found",
        nextLow: low,
        nextHigh: high,
        found: true,
      });
      return {
        steps,
        foundIndex: mid,
        inspected: iter,
        found: true,
      };
    }

    if (value < target) {
      const nextLow = mid + 1;
      steps.push({
        iter,
        low,
        high,
        mid,
        value,
        decision: `${target} is greater. Set low = ${nextLow}`,
        nextLow,
        nextHigh: high,
        found: false,
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      steps.push({
        iter,
        low,
        high,
        mid,
        value,
        decision: `${target} is smaller. Set high = ${nextHigh}`,
        nextLow: low,
        nextHigh,
        found: false,
      });
      high = nextHigh;
    }
  }

  return {
    steps,
    foundIndex: -1,
    inspected: iter,
    found: false,
  };
}

export const REFERENCE_TRACE = binarySearchTrace(CONCEPT_ARRAY, CONCEPT_TARGET);
