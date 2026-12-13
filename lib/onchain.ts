import { Connection, PublicKey } from "@solana/web3.js";
import { getCoin } from "./coingecko";

/**
 * Real Solana mainnet reads over free public RPCs (with fallbacks).
 * Everything here is a read: no wallet connection, no signing, ever.
 * If every RPC fails we return an honest error, never invented data.
 */
const MAINNET_RPCS = [
  process.env.SOLANA_MAINNET_RPC_URL,
  "https://api.mainnet-beta.solana.com",
  "https://solana-rpc.publicnode.com",
].filter(Boolean) as string[];

export async function withMainnet<T>(fn: (c: Connection) => Promise<T>): Promise<T> {
  let lastErr: unknown = null;
  for (const url of MAINNET_RPCS) {
    try {
      // Free RPCs can hang; cap each attempt so the UI never spins forever.
      return await Promise.race([
        fn(new Connection(url, "confirmed")),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("RPC timeout")), 35_000)
        ),
      ]);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("mainnet RPC unreachable");
}

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

export interface HolderRow {
  rank: number;
  tokenAccount: string;
  owner: string | null;
  ownerShort: string | null;
  amount: number;
  pctSupply: number;
  usd: number | null;
}

export interface WhaleMove {
  signature: string;
  slot: number;
  blockTime: number | null;
  amount: number;
  usd: number | null;
  direction: "in" | "out" | "moved";
  account: string;
}

export interface TokenIntel {
  id: string;
  symbol: string;
  mint: string | null;
  network: "mainnet-beta";
  fetchedAt: string;
  error?: string;
  safety?: {
    score: number;
    grade: string;
    mintAuthority: string | null;
    freezeAuthority: string | null;
    supply: number;
    decimals: number;
    top1Pct: number;
    top10Pct: number;
    checks: { label: string; ok: boolean; detail: string }[];
    note: string;
  };
  holders?: HolderRow[];
  whaleMoves?: WhaleMove[];
}

const cache = new Map<string, { at: number; data: TokenIntel }>();

export async function getTokenIntel(
  id: string,
  symbol: string,
  price: number | null
): Promise<TokenIntel> {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 5 * 60_000) return hit.data;

  const coin = await getCoin(id);
  const platforms = (coin?.platforms ?? {}) as Record<string, string>;
  const mintAddr = platforms.solana || null;
  const base: TokenIntel = {
    id,
    symbol: symbol.toUpperCase(),
    mint: mintAddr,
    network: "mainnet-beta",
    fetchedAt: new Date().toISOString(),
  };
  if (!mintAddr) {
    return { ...base, error: "CoinGecko lists no Solana mint for this token, so on-chain safety checks cannot run for it." };
  }

  try {
    const data = await withMainnet(async (conn) => {
      const mint = new PublicKey(mintAddr);
      // Parallel reads, lean call count for free RPCs. Largest-accounts is
      // heavily rate-limited: best-effort, panel renders without it.
      const [mintInfo, largest] = await Promise.all([
        conn.getParsedAccountInfo(mint),
        Promise.race([
          (async () => {
            for (const url of MAINNET_RPCS) {
              try {
                return await new Connection(url, "confirmed").getTokenLargestAccounts(mint);
              } catch { /* try next free RPC */ }
            }
            return null;
          })(),
          new Promise<null>((r) => setTimeout(() => r(null), 15_000)),
        ]),
      ]);
      const parsed = (mintInfo.value?.data as { parsed?: { info?: Record<string, unknown> } })?.parsed?.info ?? {};
      const mintAuthority = (parsed.mintAuthority as string | null) ?? null;
      const freezeAuthority = (parsed.freezeAuthority as string | null) ?? null;
      const decimals = Number(parsed.decimals ?? 0);
      const supply = Number(parsed.supply ?? 0) / 10 ** decimals;

      const top = (largest?.value ?? []).slice(0, 10);
      // Resolve owners of the biggest token accounts (best effort).
      let owners: (string | null)[] = top.map(() => null);
      try {
        const infos = await conn.getMultipleParsedAccounts(top.map((t) => t.address));
        owners = infos.value.map((v) => {
          const info = (v?.data as { parsed?: { info?: { owner?: string } } })?.parsed?.info;
          return info?.owner ?? null;
        });
      } catch { /* owners stay null, amounts are still real */ }

      const holders: HolderRow[] = top.map((t, i) => ({
        rank: i + 1,
        tokenAccount: t.address.toBase58(),
        owner: owners[i],
        ownerShort: owners[i] ? short(owners[i] as string) : null,
        amount: t.uiAmount ?? 0,
        pctSupply: supply > 0 ? ((t.uiAmount ?? 0) / supply) * 100 : 0,
        usd: price ? (t.uiAmount ?? 0) * price : null,
      }));
      const top1Pct = holders[0]?.pctSupply ?? 0;
      const top10Pct = holders.reduce((s, h) => s + h.pctSupply, 0);

      // Transparent safety score: only from checks we actually ran.
      let score = 0;
      const checks: { label: string; ok: boolean; detail: string }[] = [];
      checks.push({
        label: "Mint authority renounced",
        ok: mintAuthority === null,
        detail: mintAuthority === null
          ? "No one can mint new supply."
          : `Mint authority still active (${short(mintAuthority)}): new supply can be created.`,
      });
      if (mintAuthority === null) score += 30;
      checks.push({
        label: "Freeze authority renounced",
        ok: freezeAuthority === null,
        detail: freezeAuthority === null
          ? "No one can freeze holder accounts."
          : `Freeze authority still active (${short(freezeAuthority)}): accounts can be frozen.`,
      });
      if (freezeAuthority === null) score += 30;
      if (holders.length > 0) {
        checks.push({
          label: "Largest holder concentration",
          ok: top1Pct < 10,
          detail: `Biggest single token account holds ${top1Pct.toFixed(2)}% of supply (often an exchange or pool account).`,
        });
        score += top1Pct < 5 ? 20 : top1Pct < 10 ? 14 : top1Pct < 25 ? 7 : 0;
        checks.push({
          label: "Top-10 concentration",
          ok: top10Pct < 40,
          detail: `Top 10 token accounts together hold ${top10Pct.toFixed(2)}% of supply.`,
        });
        score += top10Pct < 25 ? 20 : top10Pct < 40 ? 13 : top10Pct < 60 ? 6 : 0;
      } else {
        // Holder concentration could not be read (free RPC rate limit):
        // scale the authority score to /100 and label it partial.
        score = Math.round((score / 60) * 100);
        checks.push({
          label: "Holder concentration",
          ok: false,
          detail: "Could not be read right now (free RPC rate limit) — score above covers mint/freeze authorities only. Retry in a minute for the full check.",
        });
      }

      // Recent whale-sized movements: biggest balance deltas in the
      // latest transactions touching this mint. Real mainnet data.
      const whaleMoves: WhaleMove[] = [];
      try {
        await Promise.race([
          (async () => {
        const sigs = await conn.getSignaturesForAddress(mint, { limit: 14 });
        const txs = await Promise.all(
          sigs.filter((s) => !s.err).slice(0, 5).map((s) =>
            conn.getTransaction(s.signature, { maxSupportedTransactionVersion: 0 }).catch(() => null)
          )
        );
        txs.forEach((tx, ti) => {
          if (!tx?.meta) return;
          const pre = new Map((tx.meta.preTokenBalances ?? []).filter((b) => b.mint === mintAddr).map((b) => [b.accountIndex, b.uiTokenAmount.uiAmount ?? 0]));
          for (const post of tx.meta.postTokenBalances ?? []) {
            if (post.mint !== mintAddr) continue;
            const before = pre.get(post.accountIndex) ?? 0;
            const delta = (post.uiTokenAmount.uiAmount ?? 0) - before;
            if (Math.abs(delta) <= 0) continue;
            const keys = [
              ...tx.transaction.message.staticAccountKeys,
              ...(tx.meta.loadedAddresses?.writable ?? []),
              ...(tx.meta.loadedAddresses?.readonly ?? []),
            ];
            const acct = keys[post.accountIndex]?.toBase58() ?? (post.owner ?? "");
            whaleMoves.push({
              signature: sigs.filter((s) => !s.err)[ti]?.signature ?? "",
              slot: tx.slot,
              blockTime: tx.blockTime ?? null,
              amount: Math.abs(delta),
              usd: price ? Math.abs(delta) * price : null,
              direction: delta > 0 ? "in" : "out",
              account: acct ? short(acct) : "—",
            });
          }
        });
        whaleMoves.sort((a, b) => (b.usd ?? b.amount) - (a.usd ?? a.amount));
          })(),
          new Promise((r) => setTimeout(r, 18_000)),
        ]);
      } catch { /* whale feed is best-effort; holders above are the core */ }

      const result: TokenIntel = {
        ...base,
        safety: {
          score,
          grade: score >= 80 ? "Strong" : score >= 55 ? "Mixed" : "Risky signals",
          mintAuthority,
          freezeAuthority,
          supply,
          decimals,
          top1Pct,
          top10Pct,
          checks,
          note: "Score covers only the on-chain checks above (authorities + holder concentration). It is not a honeypot/rug guarantee and not financial advice.",
        },
        holders,
        whaleMoves: (() => {
          const big = whaleMoves.filter((w) => (w.usd ?? 0) >= 100);
          return (big.length ? big : whaleMoves).slice(0, 6);
        })(),
      };
      return result;
    });
    cache.set(id, { at: Date.now(), data });
    return data;
  } catch {
    return { ...base, error: "Solana mainnet RPC unreachable right now. Nothing shown here is invented — try again in a minute." };
  }
}

export interface WalletReport {
  address: string;
  network: "mainnet-beta";
  fetchedAt: string;
  error?: string;
  sol?: number;
  solUsd?: number | null;
  holdings?: { mint: string; mintShort: string; amount: number }[];
  recent?: { signature: string; slot: number; blockTime: number | null; err: boolean }[];
}

export async function getWalletReport(address: string, solPrice: number | null): Promise<WalletReport> {
  const base: WalletReport = { address, network: "mainnet-beta", fetchedAt: new Date().toISOString() };
  let pub: PublicKey;
  try {
    pub = new PublicKey(address);
    if (pub.toBase58() !== address) throw new Error("bad");
  } catch {
    return { ...base, error: "That is not a valid Solana address. Paste a public address only — never a seed phrase or private key." };
  }
  try {
    return await withMainnet(async (conn) => {
      const TOKEN = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
      const TOKEN22 = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");
      const [lamports, sigs, a, b] = await Promise.all([
        conn.getBalance(pub),
        conn.getSignaturesForAddress(pub, { limit: 10 }),
        conn.getParsedTokenAccountsByOwner(pub, { programId: TOKEN }).catch(() => ({ value: [] })),
        conn.getParsedTokenAccountsByOwner(pub, { programId: TOKEN22 }).catch(() => ({ value: [] })),
      ]);
      const holdings = [...a.value, ...b.value]
        .map((v) => {
          const info = (v.account.data as { parsed?: { info?: { mint?: string; tokenAmount?: { uiAmount?: number } } } }).parsed?.info;
          return { mint: info?.mint ?? "", amount: info?.tokenAmount?.uiAmount ?? 0 };
        })
        .filter((h) => h.mint && h.amount > 0)
        .sort((x, y) => y.amount - x.amount)
        .slice(0, 20)
        .map((h) => ({ ...h, mintShort: short(h.mint) }));
      const sol = lamports / 1e9;
      return {
        ...base,
        sol,
        solUsd: solPrice ? sol * solPrice : null,
        holdings,
        recent: sigs.map((s) => ({ signature: s.signature, slot: s.slot, blockTime: s.blockTime ?? null, err: !!s.err })),
      };
    });
  } catch {
    return { ...base, error: "Solana mainnet RPC unreachable right now. Try again in a minute." };
  }
}
