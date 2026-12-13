export interface CoinMarket {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  sparkline_in_7d?: { price: number[] };
  last_updated: string;
}

export interface TrendingCoin {
  id: string;
  name: string;
  symbol: string;
  thumb: string;
  market_cap_rank: number | null;
  price: number | null;
  change24h: number | null;
}

export interface SnapshotToken {
  symbol: string;
  name: string;
  price_usd: number;
  market_cap_usd: number;
  change_24h_pct: number;
}

export interface SnapshotFile {
  app: string;
  version: number;
  date: string;
  timestamp: string;
  source: string;
  tokens: SnapshotToken[];
  sha256: string;
  tx: string;
  cluster: string;
  anchor_wallet: string;
  /** Hash of the previous anchor (hash chain); absent on early snapshots. */
  prev_sha256?: string;
}

export interface SnapshotIndexEntry {
  date: string;
  sha256: string;
  tx: string;
  tokens: number;
  slot?: number;
  file?: string;
}

export interface AnchorRecord {
  signature: string;
  slot: number;
  date: string;
  sha256: string;
  tokens: number;
  blockTime: number | null;
  /** v2 anchors carry the full compact snapshot in the memo itself. */
  memoData?: string;
}
