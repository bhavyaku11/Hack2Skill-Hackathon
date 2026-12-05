import { afterEach, describe, expect, it } from "vitest";
import {
  checkRateLimitShared,
  claimTurnVersionShared,
  isSharedStoreConfigured,
  markRunEndedShared,
  registerRunVersionShared,
} from "@/lib/shared-store";
import { resetRunVersionStore } from "@/lib/state-token";

describe("shared-store (Upstash/Vercel KV REST adapter + in-memory fallback)", () => {
  const env = process.env as Record<string, string | undefined>;
  const origUrl = env.UPSTASH_REDIS_REST_URL;
  const origToken = env.UPSTASH_REDIS_REST_TOKEN;
  const origKvUrl = env.KV_REST_API_URL;
  const origKvToken = env.KV_REST_API_TOKEN;

  afterEach(() => {
    if (origUrl === undefined) delete env.UPSTASH_REDIS_REST_URL;
    else env.UPSTASH_REDIS_REST_URL = origUrl;
    if (origToken === undefined) delete env.UPSTASH_REDIS_REST_TOKEN;
    else env.UPSTASH_REDIS_REST_TOKEN = origToken;
    if (origKvUrl === undefined) delete env.KV_REST_API_URL;
    else env.KV_REST_API_URL = origKvUrl;
    if (origKvToken === undefined) delete env.KV_REST_API_TOKEN;
    else env.KV_REST_API_TOKEN = origKvToken;
    resetRunVersionStore();
  });

  it("falls back cleanly to in-memory tracking when no KV/Redis env vars are set", async () => {
    delete env.UPSTASH_REDIS_REST_URL;
    delete env.UPSTASH_REDIS_REST_TOKEN;
    delete env.KV_REST_API_URL;
    delete env.KV_REST_API_TOKEN;

    expect(isSharedStoreConfigured()).toBe(false);

    await registerRunVersionShared("local-run", 0);
    expect(await claimTurnVersionShared("local-run", 0)).toBe(true);
    expect(await claimTurnVersionShared("local-run", 0)).toBe(false);
    expect(await claimTurnVersionShared("local-run", 1)).toBe(true);

    await markRunEndedShared("local-run");
    expect(await claimTurnVersionShared("local-run", 2)).toBe(false);
  });

  it("uses Redis REST EVAL atomically for anti-replay and rate limiting when configured", async () => {
    env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
    env.UPSTASH_REDIS_REST_TOKEN = "secret-token";

    expect(isSharedStoreConfigured()).toBe(true);

    const store = new Map<string, string>();
    const counts = new Map<string, number>();

    const mockFetch: typeof fetch = (async (_url, init) => {
      const cmd = JSON.parse(String(init?.body)) as (string | number)[];
      if (cmd[0] === "SET") {
        store.set(String(cmd[1]), String(cmd[2]));
        return new Response(JSON.stringify({ result: "OK" }), { status: 200 });
      }
      if (cmd[0] === "EVAL") {
        const script = String(cmd[1]);
        const key = String(cmd[3]);
        if (script.includes("INCR")) {
          const next = (counts.get(key) ?? 0) + 1;
          counts.set(key, next);
          return new Response(JSON.stringify({ result: next }), { status: 200 });
        }
        const expected = Number(cmd[4]);
        const cur = store.get(key);
        if (cur !== undefined && Number(cur) !== expected) {
          return new Response(JSON.stringify({ result: 0 }), { status: 200 });
        }
        store.set(key, String(expected + 1));
        return new Response(JSON.stringify({ result: 1 }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: "unsupported" }), { status: 400 });
    }) as typeof fetch;

    await registerRunVersionShared("shared-run", 0, mockFetch);
    // Simulate a second serverless instance with empty local memory
    resetRunVersionStore();
    expect(await claimTurnVersionShared("shared-run", 0, mockFetch)).toBe(true);
    resetRunVersionStore();
    // Stale replay on another instance is rejected by shared Redis
    expect(await claimTurnVersionShared("shared-run", 0, mockFetch)).toBe(false);

    // Rate limit across instances
    expect(
      await checkRateLimitShared("203.0.113.5", 2, 60_000, () => true, mockFetch)
    ).toBe(true);
    expect(
      await checkRateLimitShared("203.0.113.5", 2, 60_000, () => true, mockFetch)
    ).toBe(true);
    expect(
      await checkRateLimitShared("203.0.113.5", 2, 60_000, () => true, mockFetch)
    ).toBe(false);
  });

  it("falls back safely to local store if Redis REST request fails", async () => {
    env.KV_REST_API_URL = "https://kv.example.test";
    env.KV_REST_API_TOKEN = "token";

    const failingFetch: typeof fetch = (async () => {
      throw new Error("network down");
    }) as typeof fetch;

    await registerRunVersionShared("fallback-run", 0, failingFetch);
    expect(await claimTurnVersionShared("fallback-run", 0, failingFetch)).toBe(true);
    expect(await claimTurnVersionShared("fallback-run", 0, failingFetch)).toBe(false);
  });
});
