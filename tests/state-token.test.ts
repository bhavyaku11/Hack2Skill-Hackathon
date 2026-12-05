import { describe, expect, it } from "vitest";
import { createInitialState } from "@/lib/engine";
import { signState, verifyState } from "@/lib/state-token";

describe("state-token", () => {
  it("round-trips valid RunState through sign and verify", () => {
    const state = createInitialState("run-verify");
    const token = signState(state);
    const verified = verifyState(token);
    expect(verified).toEqual(state);
  });

  it("rejects tampered payloads, altered signatures, and malformed tokens", () => {
    const state = createInitialState("run-tamper");
    const token = signState(state);
    const [payload, sig] = token.split(".");

    // Tamper payload turn count
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    decoded.turn = 2;
    decoded.hintsGiven = 1;
    const tamperedPayload = Buffer.from(JSON.stringify(decoded)).toString("base64url");
    expect(verifyState(`${tamperedPayload}.${sig}`)).toBeNull();

    // Tamper signature
    const flippedSig = sig.slice(0, -1) + (sig.endsWith("A") ? "B" : "A");
    expect(verifyState(`${payload}.${flippedSig}`)).toBeNull();

    // Malformed strings
    expect(verifyState("")).toBeNull();
    expect(verifyState("abc")).toBeNull();
  });
});
