import type { CoinMarket } from "./types";
import { fmtPrice, fmtUsd, fmtPct } from "./format";

/**
 * Rule-based analytics over real CoinGecko data. This is NOT an AI model:
 * every signal is a transparent formula over verified market facts, and the
 * UI labels estimated signals separately from verified facts.
 */
export interface TokenSignal {
  id: string;
  symbol: string;
  name: string;
  image: string;
  price: number | null;
  ch24: number | null;
  ch7: number | null;
  mcap: number | null;
  vol: number | null;
  turnover: number; // vol / mcap
  volatility7d: number; // stdev of hourly returns from 7d sparkline, %
  momentum: number; // estimated -100..100
  risk: number; // estimated 0..100, higher = riskier
  pump: boolean;
  pumpReasons: string[];
  verifiedFacts: string[];
  estimatedSignals: string[];
}

function volatility(spark: number[] | undefined): number {
  if (!spark || spark.length < 10) return 0;
  const rets: number[] = [];
  for (let i = 1; i < spark.length; i++) {
    if (spark[i - 1] > 0) rets.push(((spark[i] - spark[i - 1]) / spark[i - 1]) * 100);
  }
  if (rets.length < 5) return 0;
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const varr = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length;
  return Math.sqrt(varr);
}

export function analyze(t: CoinMarket): TokenSignal {
  const turnover = t.market_cap && t.total_volume ? t.total_volume / t.market_cap : 0;
  const vol7 = volatility(t.sparkline_in_7d?.price);
  const ch24 = t.price_change_percentage_24h ?? 0;
  const ch7 = t.price_change_percentage_7d_in_currency ?? 0;
  const momentum = Math.max(-100, Math.min(100, Math.round(ch24 * 4 + ch7 * 1.2)));

  // Estimated risk: thin liquidity + high volatility + extreme moves raise it.
  let risk = 20;
  if (turnover < 0.005) risk += 30;
  else if (turnover < 0.02) risk += 18;
  else if (turnover < 0.05) risk += 8;
  if (vol7 > 2.5) risk += 22;
  else if (vol7 > 1.2) risk += 12;
  else if (vol7 > 0.6) risk += 5;
  if (Math.abs(ch24) > 15) risk += 16;
  else if (Math.abs(ch24) > 8) risk += 8;
  if ((t.market_cap ?? 0) < 100_000_000) risk += 10;
  else if ((t.market_cap ?? 0) < 250_000_000) risk += 5;
  risk = Math.max(0, Math.min(100, Math.round(risk)));

  const pumpReasons: string[] = [];
  if (ch24 >= 8) pumpReasons.push(`price ${fmtPct(ch24)} in 24h`);
  if (turnover >= 0.15) pumpReasons.push(`volume is ${(turnover * 100).toFixed(0)}% of market cap in 24h`);
  if (ch24 >= 5 && turnover >= 0.08) pumpReasons.push("price and turnover rising together");
  const pump = ch24 >= 8 && turnover >= 0.08;

  const verifiedFacts = [
    `Price ${fmtPrice(t.current_price)} · 24h ${fmtPct(t.price_change_percentage_24h)} · 7d ${fmtPct(t.price_change_percentage_7d_in_currency)}`,
    `Market cap ${fmtUsd(t.market_cap)} · 24h volume ${fmtUsd(t.total_volume)}`,
    `Volume / market cap = ${(turnover * 100).toFixed(2)}% (computed from the two values above)`,
  ];
  const estimatedSignals = [
    `Momentum score ${momentum}/100 — formula over 24h and 7d change, not a prediction`,
    `Risk score ${risk}/100 — formula over liquidity, volatility and move size, not a verdict`,
    `7d hourly volatility ≈ ${vol7.toFixed(2)}% — estimated from the CoinGecko sparkline`,
  ];
  if (pump) estimatedSignals.push("Pump-pattern flag — spike pattern only, cause unknown");

  return {
    id: t.id,
    symbol: t.symbol.toUpperCase(),
    name: t.name,
    image: t.image,
    price: t.current_price,
    ch24: t.price_change_percentage_24h,
    ch7: t.price_change_percentage_7d_in_currency ?? null,
    mcap: t.market_cap,
    vol: t.total_volume,
    turnover,
    volatility7d: vol7,
    momentum,
    risk,
    pump,
    pumpReasons,
    verifiedFacts,
    estimatedSignals,
  };
}

export function analyzeAll(tokens: CoinMarket[]): TokenSignal[] {
  return tokens.map(analyze);
}
