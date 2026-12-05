import {
  claimTurnVersion,
  markRunEnded,
  registerRunVersion,
  releaseTurnVersion,
} from "./state-token";

const RUN_TTL_SECONDS = 7200; // 2 hours
const REDIS_TIMEOUT_MS = 1500;

interface RedisRestConfig {
  url: string;
  token: string;
}

export function getSharedStoreConfig(): RedisRestConfig | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();

  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function isSharedStoreConfigured(): boolean {
  return getSharedStoreConfig() !== null;
}

async function execRedisCommand(
  command: (string | number)[],
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: true; result: unknown } | { ok: false }> {
  const config = getSharedStoreConfig();
  if (!config) return { ok: false };

  try {
    const res = await fetchImpl(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { result?: unknown; error?: string };
    if (data.error) return { ok: false };
    return { ok: true, result: data.result };
  } catch {
    return { ok: false };
  }
}

const CLAIM_TURN_LUA = `
local cur = redis.call('GET', KEYS[1])
if cur and tonumber(cur) ~= tonumber(ARGV[1]) then
  return 0
end
redis.call('SET', KEYS[1], tonumber(ARGV[1]) + 1, 'EX', tonumber(ARGV[2]))
return 1
`.trim();

const RATE_LIMIT_LUA = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then
  redis.call('PEXPIRE', KEYS[1], tonumber(ARGV[1]))
end
return count
`.trim();

export async function registerRunVersionShared(
  runId: string,
  expectedTurn = 0,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  registerRunVersion(runId, expectedTurn);
  if (!isSharedStoreConfigured()) return;
  await execRedisCommand(
    ["SET", `midpoint:run:${runId}`, String(expectedTurn), "EX", RUN_TTL_SECONDS],
    fetchImpl
  );
}

/**
 * Atomically claims the expected turn version for a run.
 * Uses shared Upstash/Vercel KV Redis when configured, falling back transparently
 * to the process-local store when no shared KV env vars are set or on transient errors.
 */
export async function claimTurnVersionShared(
  runId: string,
  tokenTurn: number,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  if (isSharedStoreConfigured()) {
    const res = await execRedisCommand(
      [
        "EVAL",
        CLAIM_TURN_LUA,
        1,
        `midpoint:run:${runId}`,
        String(tokenTurn),
        String(RUN_TTL_SECONDS),
      ],
      fetchImpl
    );
    if (res.ok) {
      const allowed = Number(res.result) === 1;
      if (allowed) {
        registerRunVersion(runId, tokenTurn + 1);
      }
      return allowed;
    }
  }

  return claimTurnVersion(runId, tokenTurn);
}

export async function markRunEndedShared(
  runId: string,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  markRunEnded(runId);
  if (!isSharedStoreConfigured()) return;
  await execRedisCommand(
    ["SET", `midpoint:run:${runId}`, "-1", "EX", RUN_TTL_SECONDS],
    fetchImpl
  );
}

export async function releaseTurnVersionShared(
  runId: string,
  previousTurn: number,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  releaseTurnVersion(runId, previousTurn);
  if (!isSharedStoreConfigured()) return;
  await execRedisCommand(
    ["SET", `midpoint:run:${runId}`, String(previousTurn), "EX", RUN_TTL_SECONDS],
    fetchImpl
  );
}

export async function checkRateLimitShared(
  clientIp: string,
  maxRequests: number,
  windowMs: number,
  localFallback: (ip: string) => boolean,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  if (!clientIp || clientIp === "test") return true;

  if (isSharedStoreConfigured()) {
    const res = await execRedisCommand(
      ["EVAL", RATE_LIMIT_LUA, 1, `midpoint:rl:${clientIp}`, String(windowMs)],
      fetchImpl
    );
    if (res.ok) {
      return Number(res.result) <= maxRequests;
    }
  }

  return localFallback(clientIp);
}
