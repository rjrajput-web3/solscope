import type { CoinMarket, TrendingCoin } from "./types";

const BASE = "https://api.coingecko.com/api/v3";

// Tokens that are stablecoins or wrapped assets from other chains.
// They dominate the raw "solana-ecosystem" category by market cap but are
// not native Solana projects, so the radar filters them out of its main list.
const STABLES = new Set([
  "usdt", "usdc", "usds", "usde", "usdg", "usd1", "usdy", "pyusd", "usyc",
  "dai", "buidl", "ousd", "eurc", "ustb", "jaaa", "usdgo", "syrupusdc",
  "pstusdc", "susdai", "prime",
]);
const WRAPPED = new Set(["wbtc", "cbbtc", "weth", "wbnb", "fbtc"]);

export function isNativeSolanaToken(c: CoinMarket): boolean {
  const s = c.symbol.toLowerCase();
  return !STABLES.has(s) && !WRAPPED.has(s) && !!c.market_cap;
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { accept: "application/json" };
  const key = process.env.COINGECKO_API_KEY;
  if (key) h["x-cg-demo-api-key"] = key;
  return h;
}

async function cg<T>(path: string, revalidate: number): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: headers(),
      next: { revalidate },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Top Solana-ecosystem tokens by market cap (native projects only). */
export async function getSolanaTokens(limit = 50): Promise<CoinMarket[]> {
  const data = await cg<CoinMarket[]>(
    `/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=250&page=1&sparkline=true&price_change_percentage=24h,7d`,
    300
  );
  if (!data) return [];
  return data.filter(isNativeSolanaToken).slice(0, limit);
}

/** Trending coins on CoinGecko right now. */
export async function getTrending(): Promise<TrendingCoin[]> {
  const data = await cg<{ coins: { item: Record<string, unknown> }[] }>(
    `/search/trending`,
    300
  );
  if (!data?.coins) return [];
  return data.coins.slice(0, 10).map(({ item }) => {
    const d = (item.data ?? {}) as Record<string, unknown>;
    const pct = (d.price_change_percentage_24h ?? {}) as Record<string, number>;
    return {
      id: String(item.id ?? ""),
      name: String(item.name ?? ""),
      symbol: String(item.symbol ?? ""),
      thumb: String(item.thumb ?? ""),
      market_cap_rank: (item.market_cap_rank as number) ?? null,
      price: typeof d.price === "number" ? d.price : null,
      change24h: typeof pct.usd === "number" ? pct.usd : null,
    };
  });
}

/** SOL price + 24h change. */
export async function getSolPrice(): Promise<{ price: number; change24h: number } | null> {
  const data = await cg<Record<string, { usd: number; usd_24h_change: number }>>(
    `/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`,
    120
  );
  if (!data?.solana) return null;
  return { price: data.solana.usd, change24h: data.solana.usd_24h_change };
}

/** Price history for one coin (for the detail chart). */
export async function getMarketChart(
  id: string,
  days: number
): Promise<{ t: number; price: number }[]> {
  const data = await cg<{ prices: [number, number][] }>(
    `/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${days}`,
    600
  );
  if (!data?.prices) return [];
  return data.prices.map(([t, price]) => ({ t, price }));
}

/** Full detail for one coin. */
export async function getCoin(id: string): Promise<Record<string, unknown> | null> {
  return cg<Record<string, unknown>>(
    `/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
    300
  );
}

/** Global market stats (for the header strip). */
export async function getGlobal(): Promise<{
  totalMarketCapUsd: number;
  btcDominance: number;
  activeCryptos: number;
} | null> {
  const data = await cg<{
    data: {
      total_market_cap: { usd: number };
      market_cap_percentage: { btc: number };
      active_cryptocurrencies: number;
    };
  }>(`/global`, 600);
  if (!data?.data) return null;
  return {
    totalMarketCapUsd: data.data.total_market_cap.usd,
    btcDominance: data.data.market_cap_percentage.btc,
    activeCryptos: data.data.active_cryptocurrencies,
  };
}
