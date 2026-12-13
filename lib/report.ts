import { getSolanaTokens } from "./coingecko";
import { getAnchors } from "./solana";
import { analyzeAll } from "./analytics";
import { fmtPct, fmtPrice, fmtUsd } from "./format";

/** Research report from live data. Verified facts vs estimated signals labelled. */
export async function buildReport(): Promise<{ title: string; lines: string[] }> {
  const [tokens, anchors] = await Promise.all([getSolanaTokens(50), getAnchors(10)]);
  const signals = analyzeAll(tokens);
  const pumps = signals.filter((s) => s.pump);
  const riskiest = [...signals].sort((a, b) => b.risk - a.risk).slice(0, 5);
  const momentum = [...signals].sort((a, b) => b.momentum - a.momentum).slice(0, 5);
  const date = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `Generated ${new Date().toISOString()} from live CoinGecko data and Solana devnet anchors.`,
    `Rule-based signals only — not an AI model, not financial advice.`,
    ``,
    `## Verified facts`,
    `- ${tokens.length} native Solana projects on the radar (stablecoins/wrapped/derivatives filtered out)`,
    `- Combined market cap ${fmtUsd(tokens.reduce((a, t) => a + (t.market_cap ?? 0), 0))}`,
    `- ${anchors.length} snapshot anchors read from Solana devnet${anchors[0] ? `, latest ${anchors[0].date} slot ${anchors[0].slot.toLocaleString()}` : ""}`,
    ``,
    `## Strongest momentum (estimated signal)`,
    ...momentum.map((s) => `- ${s.symbol} ${fmtPrice(s.price)} · 24h ${fmtPct(s.ch24)} · momentum ${s.momentum}/100`),
    ``,
    `## Pump-pattern flags (estimated signal)`,
    ...(pumps.length
      ? pumps.map((s) => `- ${s.symbol}: ${s.pumpReasons.join("; ")}`)
      : [`- None right now (needs +8% 24h and volume ≥8% of market cap)`]),
    ``,
    `## Forensic risk — highest scores, with evidence`,
    ...riskiest.flatMap((s) => [
      `### ${s.symbol} — estimated risk ${s.risk}/100`,
      `Verified facts:`,
      ...s.verifiedFacts.map((f) => `- ${f}`),
      `Estimated signals:`,
      ...s.estimatedSignals.map((f) => `- ${f}`),
      ``,
    ]),
    `## How to verify`,
    `Open /verify on SolScope, load today's snapshot, and recompute its SHA-256 in your browser against the hash anchored on Solana devnet.`,
  ];
  return { title: `SolScope research report — ${date}`, lines };
}
