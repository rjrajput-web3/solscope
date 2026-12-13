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

const fmtUsd = (n) =>
  typeof n === "number" && Number.isFinite(n)
    ? "$" + Math.round(n).toLocaleString("en-US")
    : "unknown";
const fmtPrice = (n) =>
  typeof n === "number" && Number.isFinite(n) ? "$" + n.toPrecision(4) : "unknown";

/**
 * Explainable exclusion: the rule that fired plus the actual values that
 * fired it, e.g. { rule: "illiquid", detail: "24h volume $8,123 is below
 * the $25,000 minimum" }. Returns null if the coin stays on the radar.
 * `c` is a CoinGecko /coins/markets row.
 */
export function explainExclude(c, minVolumeUsd = 25_000) {
  const s = String(c.symbol || "").toLowerCase();
  const sym = String(c.symbol || "?").toUpperCase();
  if (!c.market_cap)
    return { rule: "no market cap", detail: `${sym} has no market cap reported by CoinGecko` };
  if (STABLES.has(s))
    return { rule: "stablecoin", detail: `${sym} is on the stablecoin list, priced ${fmtPrice(c.current_price)} (pegged to $1)` };
  if (WRAPPED.has(s))
    return { rule: "wrapped / tokenized", detail: `${sym} is a wrapped or tokenized version of an asset that lives elsewhere` };
  if (SOL_DERIVATIVES.has(s))
    return { rule: "SOL derivative", detail: `${sym} is SOL or a SOL liquid-staking token, priced off SOL at ${fmtPrice(c.current_price)}` };
  if (OTHER_CHAIN.has(s))
    return { rule: "multi-chain major", detail: `${sym} is a multi-chain major that CoinGecko also tags solana-ecosystem` };
  const nameMatch = String(c.name || "").match(NAME_RE);
  if (nameMatch)
    return { rule: "pegged / wrapped by name", detail: `name "${c.name}" matches "${nameMatch[0]}" (pegged, wrapped or treasury-style asset)` };
  const price = c.current_price;
  const d1 = c.price_change_percentage_24h;
  const d7 = c.price_change_percentage_7d_in_currency;
  if (
    typeof price === "number" && price > 0.97 && price < 1.03 &&
    Math.abs(d1 ?? 0) < 1.5 && Math.abs(d7 ?? 0) < 1.5
  )
    return {
      rule: "price pegged to $1",
      detail: `price ${fmtPrice(price)} with 24h move ${(d1 ?? 0).toFixed(2)}% and 7d move ${(d7 ?? 0).toFixed(2)}% — pegged to $1, not a free-floating project token`,
    };
  if ((c.total_volume ?? 0) < minVolumeUsd)
    return {
      rule: "illiquid",
      detail: `24h volume ${fmtUsd(c.total_volume ?? 0)} is below the ${fmtUsd(minVolumeUsd)} minimum`,
    };
  return null;
}

/** Returns why a coin is excluded from the radar, or null if it stays. */
export function excludeReason(c, minVolumeUsd = 25_000) {
  return explainExclude(c, minVolumeUsd)?.rule ?? null;
}

export function isLongTailSolana(c) {
  return excludeReason(c) === null;
}
