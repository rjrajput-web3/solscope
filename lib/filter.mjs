// Shared "what counts as a long-tail Solana token" rules.
// Used by the website (lib/coingecko.ts) AND the daily anchor script
// (scripts/anchor.mjs), so the radar and the onchain snapshot always agree.

const set = (s) => new Set(s.split(/\s+/).filter(Boolean));

/** Fiat-pegged stablecoins and yield-bearing dollar/euro tokens. */
export const STABLES = set(`
  usdt usdc usds usde susde usdg usd1 usdy pyusd usyc dai sdai buidl ousd eurc eurcv
  ustb usdtb jaaa usdgo syrupusdc pstusdc susdai prime fdusd tusd usdd usdx usx ausd
  reusd apxusd sofid wyldsusd wylds usdb usdh cusd usdu usdp gusd lusd susd crvusd
  ousg usual usd0 usdai dusd hyusd avusd msusd stusd mim frax frxusd apyusd
`);

/** Wrapped / bridged / tokenized versions of assets that live elsewhere. */
export const WRAPPED = set(`
  wsol wbtc cbbtc weth wbnb fbtc tbtc gtbtc lbtc solvbtc xsolvbtc zbtc ebtc wbeth steth wsteth
  reth cbeth weeth paxg xaut xaum tbill onyc
  spyx qqqx tslax nvdax spcxx aaplx googlx metax crclx coinx mstrx hoodx amznx msftx
`);

/** SOL liquid-staking tokens: priced off SOL, so not independent projects. */
export const SOL_DERIVATIVES = set(`
  sol jitosol msol bsol bnsol jupsol jsol dsol dfdvsol hsol vsol lstsol stsol scnsol
  inf picosol compasssol laine jucysol bbsol hubsol strongsol xsol edgesol
`);

/** Multi-chain majors that CoinGecko also tags "solana-ecosystem". */
export const OTHER_CHAIN = set(`
  btc eth link aave ena cake inj uni ldo mkr crv sushi comp snx 1inch grt fet near hype zec
  wld imx pendle zro ethfi sky syrup mon ritual xten evaa
  ohm strk virtual spx
`);

const NAME_RE = /(xstock|liquidity provider|\blp token|\busd[a-z0-9]*\b|\beur[a-z]*\b|stablecoin|dollar|wrapped|tokenized|treasury|staked sol|restaked|\bbtc\b|bitcoin|\bgold\b)/i;

/**
 * Returns why a coin is excluded from the radar, or null if it stays.
 * `c` is a CoinGecko /coins/markets row.
 */
export function excludeReason(c, minVolumeUsd = 25_000) {
  const s = String(c.symbol || "").toLowerCase();
  if (!c.market_cap) return "no market cap";
  if (STABLES.has(s)) return "stablecoin";
  if (WRAPPED.has(s)) return "wrapped / tokenized";
  if (SOL_DERIVATIVES.has(s)) return "SOL derivative";
  if (OTHER_CHAIN.has(s)) return "multi-chain major";
  if (NAME_RE.test(String(c.name || ""))) return "pegged / wrapped by name";
  const p = c.current_price;
  const d1 = c.price_change_percentage_24h;
  const d7 = c.price_change_percentage_7d_in_currency;
  if (
    typeof p === "number" && p > 0.97 && p < 1.03 &&
    Math.abs(d1 ?? 0) < 1.5 && Math.abs(d7 ?? 0) < 1.5
  ) return "price pegged to $1";
  if ((c.total_volume ?? 0) < minVolumeUsd) return "illiquid";
  return null;
}

export function isLongTailSolana(c) {
  return excludeReason(c) === null;
}
