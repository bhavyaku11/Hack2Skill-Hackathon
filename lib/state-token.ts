import crypto from "node:crypto";
import { RunStateSchema, type RunState } from "./types";

const globalForState = globalThis as unknown as {
  __midpointEphemeralSecret?: string;
  __midpointRunVersions?: Map<string, number>;
};

const MAX_TRACKED_RUNS = 2000;

function getRunVersionStore(): Map<string, number> {
  if (!globalForState.__midpointRunVersions) {
    globalForState.__midpointRunVersions = new Map<string, number>();
  }
  return globalForState.__midpointRunVersions;
}

export function registerRunVersion(runId: string, expectedTurn = 0): void {
  const store = getRunVersionStore();
  if (!store.has(runId) && store.size >= MAX_TRACKED_RUNS) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  store.set(runId, expectedTurn);
}

/**
 * Best-effort, per-instance turn-version tracking: when this server instance has
 * seen the run before, verifies that the token's turn matches the latest version
 * and advances it atomically before processing, blocking stale token replay and
 * duplicate submissions within that instance. In multi-instance serverless
 * deployments (e.g. Vercel without shared KV/Redis), cross-instance replay checks
 * fall back to stateless HMAC signature and turn-cap verification.
 */
export function claimTurnVersion(runId: string, tokenTurn: number): boolean {
  const store = getRunVersionStore();
  if (store.has(runId)) {
    const expected = store.get(runId)!;
    if (expected !== tokenTurn) {
      return false;
    }
  } else if (store.size >= MAX_TRACKED_RUNS) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  store.set(runId, tokenTurn + 1);
  return true;
}

export function markRunEnded(runId: string): void {
  getRunVersionStore().set(runId, -1);
}

export function releaseTurnVersion(runId: string, previousTurn: number): void {
  getRunVersionStore().set(runId, previousTurn);
}

export function resetRunVersionStore(): void {
  getRunVersionStore().clear();
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET (at least 16 characters) must be configured in production."
    );
  }
  if (!globalForState.__midpointEphemeralSecret) {
    globalForState.__midpointEphemeralSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalForState.__midpointEphemeralSecret;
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
