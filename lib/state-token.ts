import crypto from "node:crypto";
import { RunStateSchema, type RunState } from "./types";

const globalForSecret = globalThis as unknown as {
  __midpointEphemeralSecret?: string;
};

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!globalForSecret.__midpointEphemeralSecret) {
    globalForSecret.__midpointEphemeralSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalForSecret.__midpointEphemeralSecret;
}

function computeHmac(payloadB64: string, secret: string): Buffer {
  return crypto.createHmac("sha256", secret).update(payloadB64).digest();
}

/**
 * Signs RunState with HMAC-SHA256 so turn/hint counters cannot be tampered with client-side.
 */
export function signState(state: RunState): string {
  const payloadB64 = Buffer.from(JSON.stringify(state), "utf8").toString(
    "base64url"
  );
  const sigB64 = computeHmac(payloadB64, getSessionSecret()).toString(
    "base64url"
  );
  return `${payloadB64}.${sigB64}`;
}

/**
 * Verifies signature in constant time and validates payload schema.
 * Returns null on missing, malformed, or tampered tokens.
 */
export function verifyState(token: string): RunState | null {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, "base64url");
  } catch {
    return null;
  }

  const expectedSig = computeHmac(payloadB64, getSessionSecret());
  if (providedSig.length !== expectedSig.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const jsonText = Buffer.from(payloadB64, "base64url").toString("utf8");
    const parsed = JSON.parse(jsonText);
    const validated = RunStateSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}
