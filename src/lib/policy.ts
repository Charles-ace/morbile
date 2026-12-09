// SERVER POLICY: Off-chain rate limits and solver float guard.
// These checks are NOT part of on-chain enforcement and are labeled SERVER POLICY in the UI and docs.

const seedByAddress = new Map<string, number>();
const seedByIp = new Map<string, { count: number; resetAt: number }>();
const refuelByAddress = new Map<string, { count: number; resetAt: number }>();

let totalSeededRaw = 0n;
const MAX_TOTAL_SEED_RAW = 50_000_000n; // 50.00 tUSD8 cap per server instance
const WINDOW_MS = 60 * 60 * 1000; // 1 hour

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "local";
}

export function checkSeedPolicy(address: string, ip: string, amountRaw: bigint): { ok: true } | { ok: false; reason: string } {
  const key = address.toLowerCase();
  if (seedByAddress.has(key)) {
    return { ok: false, reason: "SERVER POLICY: Demo wallet already seeded in this session." };
  }

  const now = Date.now();
  const ipRecord = seedByIp.get(ip);
  if (ipRecord && ipRecord.resetAt > now && ipRecord.count >= 5) {
    return { ok: false, reason: "SERVER POLICY: Per-IP seed limit (5/hour) reached." };
  }

  if (totalSeededRaw + amountRaw > MAX_TOTAL_SEED_RAW) {
    return { ok: false, reason: "SERVER POLICY: Server total seed cap reached." };
  }

  return { ok: true };
}

export function recordSeed(address: string, ip: string, amountRaw: bigint) {
  const key = address.toLowerCase();
  const now = Date.now();
  seedByAddress.set(key, now);

  const ipRecord = seedByIp.get(ip);
  if (!ipRecord || ipRecord.resetAt <= now) {
    seedByIp.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    ipRecord.count += 1;
  }

  totalSeededRaw += amountRaw;
}

export function checkRefuelPolicy(address: string): { ok: true } | { ok: false; reason: string } {
  const key = address.toLowerCase();
  const now = Date.now();
  const rec = refuelByAddress.get(key);
  if (rec && rec.resetAt > now && rec.count >= 10) {
    return { ok: false, reason: "SERVER POLICY: Per-address refuel rate limit (10/hour) reached." };
  }
  return { ok: true };
}

export function recordRefuel(address: string) {
  const key = address.toLowerCase();
  const now = Date.now();
  const rec = refuelByAddress.get(key);
  if (!rec || rec.resetAt <= now) {
    refuelByAddress.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    rec.count += 1;
  }
}
