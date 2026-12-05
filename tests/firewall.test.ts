import { describe, expect, it } from "vitest";
import { checkAnswerLeak } from "@/lib/firewall";
import { emptyClaims } from "@/lib/grader";

describe("firewall", () => {
  it("blocks Hint 1 leaks unless the learner already stated that fact", () => {
    const empty = emptyClaims();
    expect(
      checkAnswerLeak("Start with mid = 4 and look at 23.", "HINT_1", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Try setting low = 5 next.", "HINT_1", empty).ok
    ).toBe(false);

    // Clean Socratic Hint 1 passes
    expect(
      checkAnswerLeak(
        "Calculate the first middle index using floor((low + high) / 2) and compare that value with 31.",
        "HINT_1",
        empty
      ).ok
    ).toBe(true);

    // Acknowledging what learner already wrote is allowed, while final index 5 is still blocked
    const learnerStatedMid4 = { ...empty, mids: [4], midValues: [23] };
    expect(
      checkAnswerLeak(
        "Good start noting mid = 4 (value 23). How should low update when moving to the right half?",
        "HINT_1",
        learnerStatedMid4
      ).ok
    ).toBe(true);
    expect(
      checkAnswerLeak(
        "Yes, it will end at index 5 after 3 elements.",
        "HINT_1",
        { ...learnerStatedMid4, finalIndex: 5 }
      ).ok
    ).toBe(false);
  });

  it("blocks iteration 2+, final index, and count leaks on Hint 2", () => {
    const empty = emptyClaims();
    expect(
      checkAnswerLeak("Next mid = 6 where array[6] is 38, so set high = 5.", "HINT_2", empty)
        .ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Only 3 middle elements are inspected.", "HINT_2", empty).ok
    ).toBe(false);

    // Clean Hint 2 walking first comparison only passes
    expect(
      checkAnswerLeak(
        "In step 1, mid = 4 gives 23 < 31, so update low = mid + 1 = 5 while high stays 8. What is the new mid?",
        "HINT_2",
        empty
      ).ok
    ).toBe(true);
  });

  it("blocks any clue on CLARIFY and REDIRECT, and blocks mastery % on SUMMARY", () => {
    const empty = emptyClaims();
    expect(
      checkAnswerLeak("Try mid = 4 or low = mid + 1.", "REDIRECT", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Can you explain the steps you used?", "CLARIFY", empty).ok
    ).toBe(true);
    expect(
      checkAnswerLeak("You showed 85% mastery of binary search.", "SUMMARY", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak(
        "You walked through every iteration independently before any hints.",
        "SUMMARY",
        empty
      ).ok
    ).toBe(true);
  });

  it("blocks spelled-out numbers and ordinal paraphrases", () => {
    const empty = emptyClaims();
    expect(
      checkAnswerLeak("It is at position five.", "HINT_2", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Check the fifth position.", "HINT_1", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Your next mid is six.", "HINT_2", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("The search takes three iterations.", "HINT_2", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Compare thirty-eight against 31.", "HINT_2", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Try mid is four or twenty-three.", "HINT_1", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak("Then low becomes five.", "HINT_1", empty).ok
    ).toBe(false);
    expect(
      checkAnswerLeak(
        "Ask how low updates before the target is found at the end.",
        "HINT_1",
        empty
      ).ok
    ).toBe(true);
  });
});
