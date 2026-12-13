import Link from "next/link";
import type { CSSProperties } from "react";
import {
  getSolanaTokens,
  getTrending,
  getSolPrice,
  getGlobal,
  getFilteredOutCounts,
} from "@/lib/coingecko";
import { getAnchors, getMainnetStats, explorerTxUrl } from "@/lib/solana";
import { getAnchorStatuses, anchorRunLabels } from "@/lib/snapshots";
import { fmtPrice, fmtUsd, fmtPct, pctClass, shortHash, fmtUtc } from "@/lib/format";
import RadarTable, { type RadarRow } from "@/components/RadarTable";
import TokenIcon from "@/components/TokenIcon";
import Sparkline from "@/components/Sparkline";
import CopyButton from "@/components/CopyButton";
import { Tilt, Reveal, InView, CountUp } from "@/components/Fx";
import Hero3D from "@/components/Hero3D";
import HowItWorksFlow from "@/components/HowItWorksFlow";
import AnchorTimeline from "@/components/AnchorTimeline";
import { FilterScene, AnchorBeam, HashStream } from "@/components/SceneFx";
import { IntelligenceSection, ForensicSection } from "@/components/Analytics";
import { TxNetwork, WalletGraph } from "@/components/LiveChain";
import { analyzeAll } from "@/lib/analytics";
import Universe3D from "@/components/Universe3D";
import TokenIntel from "@/components/TokenIntel";
import WalletMonitor from "@/components/WalletMonitor";

export const revalidate = 300;

function downsample(a: number[] | undefined, step = 3): number[] {
  if (!a) return [];
  const out = a.filter((_, i) => i % step === 0);
  if (a.length && out[out.length - 1] !== a[a.length - 1]) out.push(a[a.length - 1]);
  return out;
}

export default async function Home() {
  const [tokens, trending, sol, global, anchors, mainnet, filtered] = await Promise.all([
    getSolanaTokens(50),
    getTrending(),
    getSolPrice(),
    getGlobal(),
    getAnchors(10),
    getMainnetStats(),
    getFilteredOutCounts(),
  ]);
  const statuses = await getAnchorStatuses(anchors);
  const latest = statuses[0];
  const verifiedCount = statuses.filter((s) => s.verified).length;
  const runLabels = anchorRunLabels(statuses);

  const rows: RadarRow[] = tokens.map((t) => ({
    id: t.id,
    symbol: t.symbol,
    name: t.name,
    image: t.image,
    price: t.current_price,
    ch24: t.price_change_percentage_24h,
    ch7: t.price_change_percentage_7d_in_currency ?? null,
    mcap: t.market_cap,
    vol: t.total_volume,
    spark: downsample(t.sparkline_in_7d?.price),
  }));

  const totalMcap = tokens.reduce((s, t) => s + (t.market_cap ?? 0), 0);
  const liquid = tokens.filter((t) => (t.total_volume ?? 0) >= 100_000 && t.price_change_percentage_24h !== null);
  const byChange = [...liquid].sort(
    (a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0)
  );
  const gainers = byChange.filter((t) => (t.price_change_percentage_24h ?? 0) > 0).slice(0, 3);
  const losers = [...byChange].reverse().filter((t) => (t.price_change_percentage_24h ?? 0) < 0).slice(0, 3);
  const radarIds = new Set(tokens.map((t) => t.id));
  const updated = tokens.reduce((m, t) => (t.last_updated > m ? t.last_updated : m), "");
  const filteredTotal = Object.values(filtered).reduce((a, b) => a + b, 0);
  const dataAgeMin = updated ? (Date.now() - Date.parse(updated)) / 60000 : Infinity;
  const dataDelayed = rows.length === 0 || dataAgeMin > 30;
  const filteredEntries = Object.entries(filtered).sort((a, b) => b[1] - a[1]);
  const filteredMax = filteredEntries[0]?.[1] ?? 1;
  const rankOf = new Map(tokens.map((t, i) => [t.id, i + 1]));
  const signals = analyzeAll(tokens);

  return (
    <>
      {dataDelayed && (
        <div className="delayed-banner" role="status">
          ⚠ CoinGecko data is delayed right now (rate limit). Showing the latest data we have —
          prices may lag. Onchain proof below is unaffected.
        </div>
      )}
      <section className="hero hero-grid">
        <Hero3D logos={tokens.slice(0, 18).map((t) => ({ symbol: t.symbol, image: t.image }))} />
        <div className="hero-bg" aria-hidden="true">
                  </div>
        <div>
          <span className="eyebrow">CoinGecko API × Solana</span>
          <h1>
            Solana&apos;s long tail, <span className="grad">on one radar</span>
          </h1>
          <p>
            Live CoinGecko data for real Solana projects — no stablecoins, no wrapped assets, no
            SOL derivatives. Every day the top 20 is hashed and anchored on Solana devnet, so you
            can verify what the market looked like.
          </p>
          <p className="hero-note">Top 20 are anchored daily; the full 50 are shown live below.</p>
          <div className="cta">
            <a href="/radar" className="btn primary big">
              Open the radar →
            </a>
            <Link href="/verify" className="btn big">
              Verify a snapshot →
            </Link>
          </div>
        </div>

        <Tilt>
        <aside className="proof-card" aria-label="Latest onchain proof">
          {latest && <HashStream hash={latest.anchor.sha256} />}
          <div className="proof-top">
            <span className={`dot ${latest?.verified ? "ok" : ""}`} />
            <span className="proof-title">
              {latest?.verified ? "Latest snapshot verified" : "Latest onchain snapshot"}
            </span>
            {latest?.verified && <span className="pill">✓ Verified</span>}
          </div>
          {latest ? (
            <>
              <div className="proof-hash-row">
                <span className="proof-hash mono">{shortHash(latest.anchor.sha256)}</span>
                <CopyButton text={latest.anchor.sha256} label="Copy hash" />
              </div>
              <dl className="proof-meta">
                <div>
                  <dt>Date</dt>
                  <dd>{latest.anchor.date}</dd>
                </div>
                <div>
                  <dt>Tokens</dt>
                  <dd>{latest.anchor.tokens}</dd>
                </div>
                <div>
                  <dt>Devnet slot</dt>
                  <dd className="mono">{latest.anchor.slot.toLocaleString()}</dd>
                </div>
              </dl>
              <div className="proof-foot">
                {latest.verified
                  ? "Published data re-hashes to exactly the value written onchain."
                  : "Hash read from Solana devnet."}
              </div>
              <div className="proof-actions">
                <Link href="/proof" className="btn small primary">
                  Recompute hash in browser →
                </Link>
                <a
                  className="btn small"
                  href={explorerTxUrl(latest.anchor.signature)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Explorer ↗
                </a>
              </div>
            </>
          ) : (
            <p className="flat">Devnet anchors are loading. Try again in a moment.</p>
          )}
        </aside>
        </Tilt>
      </section>

      {tokens.length > 0 && (
        <div className="ticker" aria-label="Live token prices">
          <div className="ticker-track">
            {[...tokens.slice(0, 20), ...tokens.slice(0, 20)].map((t, i) => (
              <span key={`${t.id}-${i}`} className="ticker-item">
                <TokenIcon src={t.image} symbol={t.symbol} size={26} />
                {t.symbol.toUpperCase()}
                <span className="mono">{fmtPrice(t.current_price)}</span>
                <span className={`mono ${pctClass(t.price_change_percentage_24h)}`}>
                  {fmtPct(t.price_change_percentage_24h)}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      <Reveal>
      <div className="stats">
        <Tilt max={6} className="stat-tilt"><div className="stat">
          <div className="label">SOL price</div>
          <div className="value"><CountUp value={sol?.price} kind="price" /></div>
          <div className={`sub ${sol ? pctClass(sol.change24h) : ""}`}>
            {sol ? `${fmtPct(sol.change24h)} · 24h` : "unavailable"}
          </div>
        </div></Tilt>
        <Tilt max={6} className="stat-tilt"><div className="stat">
          <div className="label">Long-tail tokens tracked</div>
          <div className="value"><CountUp value={tokens.length} kind="int" /></div>
          <div className="sub">{fmtUsd(totalMcap)} combined market cap · top 20 anchored daily</div>
        </div></Tilt>
        <Tilt max={6} className="stat-tilt"><div className="stat">
          <div className="label">Global crypto market</div>
          <div className="value"><CountUp value={global?.totalMarketCapUsd} kind="usd" /></div>
          <div className="sub">{global ? `BTC dominance ${global.btcDominance.toFixed(1)}%` : "unavailable"}</div>
        </div></Tilt>
        <Tilt max={6} className="stat-tilt"><div className="stat">
          <div className="label">Network status · Solana mainnet</div>
          <div className="value">
            <span className={`dot inline ${mainnet?.healthy ? "ok" : ""}`} />
            {mainnet ? (mainnet.healthy ? "Healthy" : "Degraded") : "—"}
          </div>
          <div className="sub">
            {mainnet ? `mainnet slot ${mainnet.slot.toLocaleString()}` : "unavailable"} · anchors
            are on devnet
          </div>
        </div></Tilt>
      </div>
      </Reveal>


      <section className="section" aria-label="Explore SolScope">
        <div className="section-head"><h2>Explore</h2><span className="hint">every feature in its own tab</span></div>
        <div className="feature-tabs">
          {[
            ["/radar","📡","Radar","50 live Solana tokens, movers and heatmap"],
            ["/safety","🛡️","Safety","Mint and freeze authority, safety score"],
            ["/whale","🐋","Whale","Biggest holders and large movements"],
            ["/ai","🤖","AI Analysis","AI reads only the verified facts"],
            ["/wallet","👛","Wallet","Monitor any wallet, live mainnet"],
            ["/universe","🌌","3D Universe","Every token as a real-logo 3D node"],
            ["/proof","⛓️","Proof","Daily snapshot hashed and anchored onchain"],
          ].map(([href,icon,title,desc])=>(
            <Link key={href} href={href} className="feature-tab">
              <span className="feature-icon" aria-hidden="true">{icon}</span>
              <strong>{title}</strong><small>{desc}</small><span className="feature-go">Open →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" aria-label="How SolScope works">
        <div className="section-head">
          <h2>How it works</h2>
          <span className="hint">data → filter → rank → hash → anchor</span>
        </div>
        <HowItWorksFlow />
      </section>

    </>
  );
}
