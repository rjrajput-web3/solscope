#!/usr/bin/env node
/**
 * SolScope daily-anchor bot (Telegram / Discord) — code ready, token is the
 * owner's step. Nothing is sent without a token in the environment.
 *
 *   node scripts/bot.mjs --dry-run          # print the message, send nothing
 *   TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=... node scripts/bot.mjs
 *   DISCORD_WEBHOOK_URL=... node scripts/bot.mjs
 *
 * Intended to run right after the daily anchor cron: it reads the public
 * /api/anchors/latest and posts the new anchor with its proof-card link.
 * Create the bot with @BotFather (Telegram) or a channel webhook (Discord),
 * then set the env vars above as CI secrets — no token lives in this repo.
 */
const SITE = (process.env.SOLSCOPE_SITE || "https://solscope-rouge.vercel.app").replace(/\/$/, "");

const res = await fetch(`${SITE}/api/anchors/latest`);
if (!res.ok) {
  console.error(`GET ${SITE}/api/anchors/latest -> HTTP ${res.status}`);
  process.exit(1);
}
const { latest } = await res.json();
const top5 = latest.snapshot?.tokens.slice(0, 5).map((t) => t.symbol).join(", ") ?? "n/a";
const message = [
  `SolScope daily anchor — ${latest.date}`,
  `Top 5: ${top5}`,
  `sha256 ${latest.sha256.slice(0, 16)}… · slot ${latest.slot} · ${latest.verified ? "verified" : "hash only"}`,
  `Proof card: ${SITE}/card/${latest.date}`,
  `Verify it yourself: ${SITE}/verify`,
].join("\n");

if (process.argv.includes("--dry-run")) {
  console.log("[dry-run] would post:\n" + message);
  process.exit(0);
}

let sent = false;
if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
  const r = await fetch(
    `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: message }),
    }
  );
  console.log("telegram:", r.status);
  sent = sent || r.ok;
}
if (process.env.DISCORD_WEBHOOK_URL) {
  const r = await fetch(process.env.DISCORD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: message }),
  });
  console.log("discord:", r.status);
  sent = sent || r.ok;
}
if (!sent) {
  console.error("No bot token configured (TELEGRAM_BOT_TOKEN+TELEGRAM_CHAT_ID or DISCORD_WEBHOOK_URL). Use --dry-run to preview.");
  process.exit(2);
}
