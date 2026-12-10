// SERVER POLICY: Off-chain rate limits and daily seed caps.
// Uses Upstash Redis / Vercel KV REST API when configured; falls back to atomic in-memory reservation locally.
// These checks are NOT part of on-chain enforcement and are labeled SERVER POLICY in the UI and docs.

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";

export const MAX_SEEDS_PER_IP_PER_HOUR = 2;
export const MAX_DAILY_SEED_RAW = 8_000_000n; // 8.00 tUSD8 per day (20 demos/day)
export const MAX_REFUELS_PER_ADDRESS_PER_HOUR = 10;

const WINDOW_SEC = 3600;
const DAY_SEC = 86400;

export function isSharedStoreConfigured(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}

async function redisCmd<T = unknown>(...args: (string | number)[]): Promise<T> {
  const res = await fetch(REDIS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${REDIS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis HTTP ${res.status}`);
  }
  const data = (await res.json()) as { result?: T; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result as T;
}

// Local atomic fallback (synchronous before await)
const localSeedAddrs = new Set<string>();
const localSeedByIp = new Map<string, { count: number; resetAt: number }>();
const localDailySeed = new Map<string, bigint>();
const localRefuelByAddr = new Map<string, { count: number; resetAt: number }>();

function dayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "local";
}

export interface SeedReservation {
  address: string;
  ip: string;
  day: string;
  amountRaw: bigint;
}

export async function reserveSeedSlot(
  address: string,
  ip: string,
  amountRaw: bigint
): Promise<{ ok: true; reservation: SeedReservation } | { ok: false; reason: string }> {
  const addr = address.toLowerCase();
  const day = dayKey();

  if (isSharedStoreConfigured()) {
    const addrKey = `morbile:seed:addr:${addr}`;
    const ipKey = `morbile:seed:ip:${ip}`;
    const dailyKey = `morbile:seed:daily:${day}`;

    // 1. Atomic per-address lock (NX, 24h TTL)
    const acquired = await redisCmd<string | null>("SET", addrKey, "1", "EX", DAY_SEC, "NX");
    if (acquired !== "OK") {
      return { ok: false, reason: "SERVER POLICY: Demo wallet already seeded in the last 24 hours." };
    }

    // 2. Atomic per-IP hourly counter
    const ipCount = await redisCmd<number>("INCR", ipKey);
    if (ipCount === 1) {
      await redisCmd("EXPIRE", ipKey, WINDOW_SEC);
    }
    if (ipCount > MAX_SEEDS_PER_IP_PER_HOUR) {
      await redisCmd("DECR", ipKey);
      await redisCmd("DEL", addrKey);
      return {
        ok: false,
        reason: `SERVER POLICY: Per-IP seed limit (${MAX_SEEDS_PER_IP_PER_HOUR}/hour) reached.`,
      };
    }

    // 3. Atomic daily total cap
    const newDaily = await redisCmd<number>("INCRBY", dailyKey, Number(amountRaw));
    if (newDaily === Number(amountRaw)) {
      await redisCmd("EXPIRE", dailyKey, DAY_SEC);
    }
    if (BigInt(newDaily) > MAX_DAILY_SEED_RAW) {
      await redisCmd("DECRBY", dailyKey, Number(amountRaw));
      await redisCmd("DECR", ipKey);
      await redisCmd("DEL", addrKey);
      return { ok: false, reason: "SERVER POLICY: Daily total seed cap reached." };
    }

    return { ok: true, reservation: { address: addr, ip, day, amountRaw } };
  }

  // Synchronous in-memory fallback (all checks + mutations execute without await gaps)
  if (localSeedAddrs.has(addr)) {
    return { ok: false, reason: "SERVER POLICY: Demo wallet already seeded in this session." };
  }

  const now = Date.now();
  const ipRec = localSeedByIp.get(ip);
  const currentIpCount = ipRec && ipRec.resetAt > now ? ipRec.count : 0;
  if (currentIpCount >= MAX_SEEDS_PER_IP_PER_HOUR) {
    return {
      ok: false,
      reason: `SERVER POLICY: Per-IP seed limit (${MAX_SEEDS_PER_IP_PER_HOUR}/hour) reached.`,
    };
  }

  const currentDaily = localDailySeed.get(day) ?? 0n;
  if (currentDaily + amountRaw > MAX_DAILY_SEED_RAW) {
    return { ok: false, reason: "SERVER POLICY: Daily total seed cap reached." };
  }

  localSeedAddrs.add(addr);
  localSeedByIp.set(ip, {
    count: currentIpCount + 1,
    resetAt: ipRec && ipRec.resetAt > now ? ipRec.resetAt : now + WINDOW_SEC * 1000,
  });
  localDailySeed.set(day, currentDaily + amountRaw);

  return { ok: true, reservation: { address: addr, ip, day, amountRaw } };
}

export async function releaseSeedSlot(res: SeedReservation): Promise<void> {
  if (isSharedStoreConfigured()) {
    await Promise.allSettled([
      redisCmd("DEL", `morbile:seed:addr:${res.address}`),
      redisCmd("DECR", `morbile:seed:ip:${res.ip}`),
      redisCmd("DECRBY", `morbile:seed:daily:${res.day}`, Number(res.amountRaw)),
    ]);
    return;
  }

  localSeedAddrs.delete(res.address);
  const ipRec = localSeedByIp.get(res.ip);
  if (ipRec && ipRec.count > 0) ipRec.count -= 1;
  const daily = localDailySeed.get(res.day) ?? 0n;
  localDailySeed.set(res.day, daily >= res.amountRaw ? daily - res.amountRaw : 0n);
}

export async function checkAndRecordRefuel(address: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const addr = address.toLowerCase();
  if (isSharedStoreConfigured()) {
    const key = `morbile:refuel:addr:${addr}`;
    const count = await redisCmd<number>("INCR", key);
    if (count === 1) await redisCmd("EXPIRE", key, WINDOW_SEC);
    if (count > MAX_REFUELS_PER_ADDRESS_PER_HOUR) {
      await redisCmd("DECR", key);
      return { ok: false, reason: "SERVER POLICY: Per-address refuel rate limit (10/hour) reached." };
    }
    return { ok: true };
  }

  const now = Date.now();
  const rec = localRefuelByAddr.get(addr);
  if (rec && rec.resetAt > now && rec.count >= MAX_REFUELS_PER_ADDRESS_PER_HOUR) {
    return { ok: false, reason: "SERVER POLICY: Per-address refuel rate limit (10/hour) reached." };
  }
  if (!rec || rec.resetAt <= now) {
    localRefuelByAddr.set(addr, { count: 1, resetAt: now + WINDOW_SEC * 1000 });
  } else {
    rec.count += 1;
  }
  return { ok: true };
}
