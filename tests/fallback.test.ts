import { describe, expect, it } from "vitest";
import {
  extractClaimsRegex,
  generateFallbackTutorMessage,
  type TutorPromptInput,
} from "@/lib/ai/fallback";
import { generateTutorReply } from "@/lib/ai/tutor";
import { ProviderUnavailableError, type AiClient } from "@/lib/ai/provider";
import { checkAnswerLeak } from "@/lib/firewall";
import { emptyClaims, gradeClaims } from "@/lib/grader";

describe("fallback & AI safety pipeline", () => {
  it("extracts all 3 PDF sample answers accurately with regex fallback", () => {
    const sample1 =
      "low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 is greater, so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 is smaller, so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected.";
    const p1 = extractClaimsRegex(sample1);
    expect(p1.intent).toBe("attempt");
    expect(gradeClaims(p1.claims, sample1, p1.misconceptions).correct).toBe(true);

    const sample2 =
      "The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5.";
    const p2 = extractClaimsRegex(sample2);
    expect(p2.intent).toBe("attempt");
    const g2 = gradeClaims(p2.claims, sample2, p2.misconceptions);
    expect(g2.correct).toBe(false);
    expect(g2.gaps[0]).toBe("missing_first_update");

    const sample3 =
      "Binary Search checks 3, 8, 12, 17, 23 and 31 one by one, so 6 elements are inspected.";
    const p3 = extractClaimsRegex(sample3);
    expect(p3.intent).toBe("attempt");
    expect(p3.misconceptions).toContain("linear_scan");
    expect(p3.claims.inspectedCount).toBe(6);

    const turn2Continuation = extractClaimsRegex(
      "Okay, low = 5 and high = 8, so mid = 6 where array[6] = 38. Since 31 is smaller, high = 5. Next mid = 5 where array[5] = 31, found at index 5 after 3 middle elements inspected."
    );
    expect(turn2Continuation.misconceptions).not.toContain("wrong_mid_formula");
  });

  it("ensures every fallback hint/clarify/redirect/summary message passes checkAnswerLeak", () => {
    const empty = emptyClaims();
    const base: Omit<TutorPromptInput, "action"> = {
      verifiedClaims: empty,
      matchedSteps: [],
      primaryGap: "wrong_first_mid",
      misconceptions: ["linear_scan"],
      hintsHistory: [],
      turn: 1,
      hintsGiven: 1,
      clarificationUsed: false,
      label: "Developing",
      nextStep: "trace_absent_target",
    };

    for (const action of ["HINT_1", "HINT_2", "CLARIFY", "REDIRECT", "SUMMARY"] as const) {
      const msg = generateFallbackTutorMessage({ ...base, action });
      expect(checkAnswerLeak(msg, action, empty).ok).toBe(true);
    }
  });

  it("rewrites a leaky AI hint once and falls back to safe template if AI leaks twice", async () => {
    let calls = 0;
    const leakyClient: AiClient = {
      async generateStructuredJson() {
        calls += 1;
        return { message: "The target is found at index 5 after 3 elements." } as never;
      },
    };

    const res = await generateTutorReply({
      aiClient: leakyClient,
      input: {
        action: "HINT_1",
        verifiedClaims: emptyClaims(),
        matchedSteps: [],
        primaryGap: "wrong_first_mid",
        misconceptions: [],
        hintsHistory: [],
        turn: 1,
        hintsGiven: 1,
        clarificationUsed: false,
      },
    });

    expect(calls).toBe(2);
    expect(res.leakStatus).toBe("safe_template");
    expect(checkAnswerLeak(res.message, "HINT_1", emptyClaims()).ok).toBe(true);
  });

  it("falls back cleanly with fallbackMode=true when AI provider is unavailable", async () => {
    const failingClient: AiClient = {
      async generateStructuredJson() {
        throw new ProviderUnavailableError("429 quota exceeded");
      },
    };

    const res = await generateTutorReply({
      aiClient: failingClient,
      input: {
        action: "HINT_1",
        verifiedClaims: emptyClaims(),
        matchedSteps: [],
        primaryGap: "wrong_first_mid",
        misconceptions: [],
        hintsHistory: [],
        turn: 1,
        hintsGiven: 1,
        clarificationUsed: false,
      },
    });

    expect(res.fallbackMode).toBe(true);
    expect(res.leakCheckPassed).toBe(true);
  });
});
