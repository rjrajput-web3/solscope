#!/usr/bin/env node
/**
 * SolScope CLI — verify an anchored snapshot from your terminal.
 *
 *   node scripts/solscope.mjs verify <YYYY-MM-DD> [--all] [--site <url>] [--rpc <url>]
 *   npm run verify -- 2026-12-13
 *
 * What it does, trusting nothing from the website except the data itself:
 *   1. fetches the published snapshot index + snapshot JSON from the site
 *   2. recomputes SHA-256 of the canonical payload locally
 *   3. reads the anchor transaction's memo directly from Solana devnet RPC
 *   4. compares the two hashes and exits 0 only on a match
 */
import crypto from "node:crypto";

const args = process.argv.slice(2);
const cmd = args[0];
const date = args.find((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const SITE = opt("--site", process.env.SOLSCOPE_SITE || "https://solscope-rouge.vercel.app").replace(/\/$/, "");
const RPC = opt("--rpc", process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com");
const ALL = args.includes("--all");

if (cmd !== "verify" || !date) {
  console.error("Usage: solscope verify <YYYY-MM-DD> [--all] [--site <url>] [--rpc <url>]");
  console.error("Example: node scripts/solscope.mjs verify 2026-12-13");
  process.exit(2);
}

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return res.json();
}

async function memoHashFromChain(tx) {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "getTransaction",
      params: [tx, { maxSupportedTransactionVersion: 0 }],
    }),
  });
  const json = await res.json();
  const logs = json?.result?.meta?.logMessages ?? [];
  const line = logs.find((l) => l.includes("SOLSCOPE v1"));
  const m = line?.match(/SOLSCOPE v1 \| (\d{4}-\d{2}-\d{2}) \| sha256:([0-9a-f]{64}) \| tokens:(\d+)/);
  if (!m) throw new Error(`no SOLSCOPE memo found in tx ${tx} via ${RPC}`);
  return { date: m[1], sha256: m[2], tokens: Number(m[3]), slot: json.result.slot };
}

function canonicalHash(snap) {
  const canonical = {
    app: snap.app,
    version: snap.version,
    date: snap.date,
    timestamp: snap.timestamp,
    source: snap.source,
    tokens: snap.tokens,
  };
  if (snap.prev_sha256) canonical.prev_sha256 = snap.prev_sha256;
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

const index = await getJson(`${SITE}/snapshots/index.json`);
const entries = index
  .filter((e) => e.date === date)
  .sort((a, b) => (b.slot ?? 0) - (a.slot ?? 0));
if (entries.length === 0) {
  console.error(`No published snapshot for ${date}. Available dates: ${[...new Set(index.map((e) => e.date))].join(", ")}`);
  process.exit(1);
}
const toCheck = ALL ? entries : entries.slice(0, 1);
if (entries.length > 1 && !ALL) {
  console.log(`Note: ${entries.length} anchors on ${date} (filter iterations); checking the latest. Use --all for every one.`);
}

let allOk = true;
for (const entry of toCheck) {
  const snap = await getJson(`${SITE}/snapshots/${entry.file}`);
  const computed = canonicalHash(snap);
  const chain = await memoHashFromChain(entry.tx);
  const ok = computed === chain.sha256 && chain.date === date;
  allOk = allOk && ok;
  console.log(`\n${date} · slot ${chain.slot} · ${chain.tokens} tokens`);
  console.log(`  snapshot file : ${entry.file} (${snap.tokens.length} tokens, taken ${snap.timestamp})`);
  console.log(`  computed hash : ${computed}`);
  console.log(`  onchain memo  : ${chain.sha256}`);
  console.log(`  tx            : https://explorer.solana.com/tx/${entry.tx}?cluster=devnet`);
  console.log(ok ? "  ✓ MATCH — snapshot data is exactly what was anchored on Solana devnet." : "  ✗ MISMATCH — data does not match the onchain anchor!");
}
process.exit(allOk ? 0 : 1);
