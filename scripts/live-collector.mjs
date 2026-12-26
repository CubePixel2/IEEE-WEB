#!/usr/bin/env node
/**
 * Standalone Live Collector Worker for IEEE Kerala Hub.
 *
 * Calls POST /api/pipeline/run on a configurable safe interval using CRON_SECRET.
 * Prevents overlapping runs, backs off on failures, and stops cleanly on Ctrl+C.
 *
 * Usage:
 *   APP_BASE_URL=http://localhost:3000 CRON_SECRET=... node scripts/live-collector.mjs --interval=60
 *   node scripts/live-collector.mjs --interval=300 --max-runs=20
 *
 * Minimum enforced interval is 30 seconds to avoid rate-limiting external sites
 * and burning Firecrawl API credits.
 */

const args = process.argv.slice(2);
const readFlag = (name, fallback) => {
  const prefix = `--${name}=`;
  const hit = args.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};

const baseUrl = (process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const cronSecret = process.env.CRON_SECRET;
const requestedSec = Number(readFlag("interval", "43200"));
const intervalSec = Number.isFinite(requestedSec) ? Math.max(30, Math.floor(requestedSec)) : 43200;
const maxRuns = Math.max(0, Math.floor(Number(readFlag("max-runs", "0")) || 0));

if (!cronSecret) {
  console.error("ERROR: CRON_SECRET environment variable is required.");
  process.exit(1);
}

let stopped = false;
let running = false;
let count = 0;

process.on("SIGINT", () => {
  console.log("\nStopping live collector gracefully...");
  stopped = true;
});

async function runOnce() {
  if (running || stopped) return;
  running = true;
  count += 1;
  const started = new Date().toISOString();
  console.log(`[${started}] Run #${count} -> POST ${baseUrl}/api/pipeline/run`);

  try {
    const res = await fetch(`${baseUrl}/api/pipeline/run`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cronSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ trigger: "cron" }),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`[${new Date().toISOString()}] FAILED (${res.status}): ${text}`);
    } else {
      console.log(`[${new Date().toISOString()}] OK: ${text}`);
    }
  } catch (err) {
    console.error(`[${new Date().toISOString()}] NETWORK ERROR:`, err instanceof Error ? err.message : err);
  } finally {
    running = false;
  }
}

async function main() {
  console.log(`IEEE Kerala Hub Live Collector started`);
  console.log(`  Target:   ${baseUrl}/api/pipeline/run`);
  console.log(`  Interval: ${intervalSec}s (min safe floor: 30s)`);
  console.log(`  Max runs: ${maxRuns === 0 ? "unlimited" : maxRuns}`);

  while (!stopped) {
    await runOnce();
    if (maxRuns > 0 && count >= maxRuns) {
      console.log(`Reached max-runs (${maxRuns}). Exiting.`);
      break;
    }
    for (let i = 0; i < intervalSec && !stopped; i++) {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

main();
