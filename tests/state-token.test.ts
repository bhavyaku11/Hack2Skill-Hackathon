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

    // Tamper signature (flip first character so we never hit base64url trailing padding bits)
    const flippedSig = (sig.startsWith("A") ? "B" : "A") + sig.slice(1);
    expect(verifyState(`${payload}.${flippedSig}`)).toBeNull();

    // Malformed strings
    expect(verifyState("")).toBeNull();
    expect(verifyState("abc")).toBeNull();
  });

  it("requires SESSION_SECRET in production instead of falling back to an ephemeral key", () => {
    const env = process.env as Record<string, string | undefined>;
    const prevNodeEnv = env.NODE_ENV;
    const prevSecret = env.SESSION_SECRET;
    try {
      env.NODE_ENV = "production";
      delete env.SESSION_SECRET;
      expect(() => signState(createInitialState("prod-check"))).toThrow(
        /SESSION_SECRET/
      );
    } finally {
      env.NODE_ENV = prevNodeEnv;
      if (prevSecret === undefined) {
        delete env.SESSION_SECRET;
      } else {
        env.SESSION_SECRET = prevSecret;
      }
    }
  });
});
