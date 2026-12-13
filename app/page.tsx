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
            <a href="#radar" className="btn primary big">
              Open the radar ↓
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

      {tokens.length > 0 && (
        <section className="section" aria-label="Advanced 3D token universe">
          <div className="section-head">
            <h2>3D token universe</h2>
            <span className="hint">every radar token as a real-logo node · drag to rotate · tap a coin to open it · green rim = up 24h, red = down</span>
          </div>
          <Universe3D tokens={tokens.slice(0, 36).map((t) => ({ id: t.id, symbol: t.symbol, name: t.name, image: t.image, ch24: t.price_change_percentage_24h, mcap: t.market_cap }))} />
        </section>
      )}

      <section className="section" aria-label="How SolScope works">
        <div className="section-head">
          <h2>How it works</h2>
          <span className="hint">data → filter → rank → hash → anchor</span>
        </div>
        <HowItWorksFlow />
      </section>

      {tokens.length > 0 && (
        <section className="section" aria-label="Watch the filter work">
          <div className="section-head">
            <h2>Watch the filter work</h2>
            <span className="hint">all 50 coins fly in by market cap · grey = excluded · sweep pings survivors · green glows, red dims</span>
          </div>
          <FilterScene
            tokens={tokens.slice(0, 50).map((t) => ({
              id: t.id, symbol: t.symbol, name: t.name, image: t.image,
              ch24: t.price_change_percentage_24h,
            }))}
            excludedCount={filteredTotal}
            keptCount={tokens.length}
          />
        </section>
      )}

      <section className="section" id="radar">
        <div className="section-head">
          <h2>Solana long-tail radar</h2>
          <span className="hint">
            ranked by market cap · {updated ? `data from ${fmtUtc(updated)}` : "live"}
          </span>
        </div>
        {rows.length > 0 ? (
          <RadarTable rows={rows} />
        ) : (
          <p className="flat">
            CoinGecko data is temporarily unavailable (free-tier rate limit). Please refresh in a
            minute.
          </p>
        )}
        <details className="rules" open>
          <summary>
            How the radar filters
            {filteredTotal > 0 ? ` — ${filteredTotal} tokens from the Solana-ecosystem category excluded` : ""}
          </summary>
          <p>
            CoinGecko&apos;s <code>solana-ecosystem</code> category is dominated by tokens that are
            not independent Solana projects. SolScope removes stablecoins, wrapped or tokenized
            assets (e.g. WSOL, PAXG, BTC wrappers), SOL liquid-staking derivatives, multi-chain
            majors, tokens pegged near $1, and anything with under $25K daily volume. The same
            rules ({" "}
            <a
              href="https://github.com/rjrajput-web3/solscope/blob/main/lib/filter.mjs"
              target="_blank"
              rel="noreferrer"
            >
              lib/filter.mjs
            </a>
            ) build the onchain snapshot.{" "}
            <Link href="/filter" style={{ color: "var(--accent2)" }}>
              See every excluded token with its exact rule →
            </Link>
          </p>
          {filteredEntries.length > 0 && (
            <InView><div className="filter-bars" aria-label="Excluded tokens by reason">
              {filteredEntries.map(([reason, n], bi) => (
                <div key={reason} className="filter-bar-row" style={{ "--i": bi } as CSSProperties}>
                  <span className="filter-bar-label">{reason}</span>
                  <span className="filter-bar-track">
                    <span
                      className="filter-bar-fill"
                      style={{ "--w": `${Math.max(3, (n / filteredMax) * 100)}%` } as CSSProperties}
                    />
                  </span>
                  <span className="filter-bar-count mono"><CountUp value={n} kind="int" /></span>
                </div>
              ))}
            </div></InView>
          )}
        </details>
      </section>

      {(gainers.length > 0 || losers.length > 0) && (
        <section className="section">
          <div className="section-head">
            <h2>Today&apos;s movers</h2>
            <span className="hint">24h, tokens with at least $100K volume</span>
          </div>
          <InView><div className="movers">
            {[
              { title: "Top gainers", list: gainers },
              { title: "Top losers", list: losers },
            ].map((col) => (
              <div key={col.title} className="mover-col">
                <h3>{col.title}</h3>
                {col.list.length === 0 && <p className="flat">None right now.</p>}
                {col.list.map((t, mi) => (
                  <Link key={t.id} href={`/token/${t.id}`} className="mover" style={{ "--i": mi } as CSSProperties}>
                    <TokenIcon src={t.image} symbol={t.symbol} size={42} />
                    <span className="mover-name">
                      <strong>
                        {t.symbol.toUpperCase()}{" "}
                        <span className="rank-badge" title="Rank on the SolScope radar">
                          #{rankOf.get(t.id)}
                        </span>
                        {t.market_cap_rank ? (
                          <span className="rank-badge muted" title="Global market-cap rank">
                            mcap #{t.market_cap_rank}
                          </span>
                        ) : null}
                      </strong>
                      <small>{t.name}</small>
                    </span>
                    <span className="mover-spark">
                      <Sparkline data={downsample(t.sparkline_in_7d?.price)} width={84} height={28} />
                    </span>
                    <span className="mover-right">
                      <span className="mono">{fmtPrice(t.current_price)}</span>
                      <span className={`mono ${pctClass(t.price_change_percentage_24h)}`}>
                        {fmtPct(t.price_change_percentage_24h)}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            ))}
          </div></InView>
        </section>
      )}

      {tokens.length > 0 && (
        <TokenIntel tokens={tokens.slice(0, 12).map((t, i) => ({ id: t.id, symbol: t.symbol, name: t.name, image: t.image, price: t.current_price, ch24: t.price_change_percentage_24h, ch7: t.price_change_percentage_7d_in_currency ?? null, mcap: t.market_cap, vol: t.total_volume, risk: signals[i]?.risk ?? 0, momentum: signals[i]?.momentum ?? 0 }))} />
      )}

      <WalletMonitor />

      {signals.length > 0 && <IntelligenceSection signals={signals} />}
      {signals.length > 0 && <ForensicSection signals={signals} />}

      <section className="section" aria-label="Blockchain universe: live transactions and wallet graph">
        <div className="section-head">
          <h2>Blockchain universe</h2>
          <span className="hint">live transactions + wallet relationships · real on-chain data, network labelled</span>
        </div>
        <TxNetwork />
        <WalletGraph />
      </section>

      {tokens.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Long-tail heatmap</h2>
            <span className="hint">top 24 by market cap · colour = 24h change · bigger tile = bigger market cap</span>
          </div>
          <InView><div className="heatmap">
            {tokens.slice(0, 24).map((t, i) => {
              const ch = t.price_change_percentage_24h ?? 0;
              const intensity = Math.min(0.85, Math.abs(ch) / 12 + 0.15);
              const bg = ch >= 0
                ? `rgba(20,241,149,${intensity})`
                : `rgba(255,92,122,${intensity})`;
              return (
                <Link
                  key={t.id}
                  href={`/token/${t.id}`}
                  className={`heat-tile ${i < 3 ? "heat-big" : i < 8 ? "heat-mid" : ""}`}
                  style={{ background: bg, "--i": i } as CSSProperties}
                  title={`${t.name} · ${fmtPrice(t.current_price)} · mcap ${fmtUsd(t.market_cap)}`}
                >
                  <TokenIcon src={t.image} symbol={t.symbol} size={34} />
                  <strong>{t.symbol.toUpperCase()}</strong>
                  <span className="mono">{fmtPct(t.price_change_percentage_24h)}</span>
                  <small>{fmtUsd(t.market_cap)}</small>
                </Link>
              );
            })}
          </div></InView>
        </section>
      )}

      {trending.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Trending on CoinGecko</h2>
            <span className="hint">
              most-searched coins across all chains · <span className="sol-dot" /> = on the Solana radar
            </span>
          </div>
          <div className="chips">
            {trending.map((c) => (
              <Link key={c.id} href={`/token/${c.id}`} className="chip">
                <TokenIcon src={c.thumb} symbol={c.symbol} size={28} />
                {c.symbol.toUpperCase()}
                {radarIds.has(c.id) && <span className="sol-dot" title="On the Solana radar" />}
                <span className={`chg ${pctClass(c.change24h)}`}>{fmtPct(c.change24h)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section" aria-label="Historical performance from anchors">
        <div className="section-head">
          <h2>Historical performance</h2>
          <span className="hint">from anchored snapshots — what was recorded, day by day</span>
        </div>
        <InView>
          <div className="intel-grid">
            <div className="card intel-card">
              <h3>Anchor record <span className="tag-fact">verified fact</span></h3>
              <p className="flat">
                {statuses.length} anchors on Solana devnet · {verifiedCount} with published data
                that re-hashes to the on-chain value
                {statuses.length > 0
                  ? ` · latest ${statuses[0].anchor.date}, earliest ${statuses[statuses.length - 1].anchor.date}`
                  : ""}
                . Each anchor freezes that day&apos;s top 20 so history cannot be quietly edited.
              </p>
              <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link href="/diff" className="btn">Day-to-day diff →</Link>
                <Link href="/dashboard" className="btn primary">Your dashboard →</Link>
                <Link href="/report" className="btn">Research report →</Link>
              </p>
            </div>
            <div className="card intel-card">
              <h3>How to read this</h3>
              <p className="flat">
                Verified facts come from CoinGecko and the chain. Momentum, risk and pump flags
                are estimated signals from transparent formulas — useful for sorting attention,
                never proof and never financial advice.
              </p>
            </div>
          </div>
        </InView>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Anchored on Solana devnet</h2>
          <span className="hint">
            {statuses.length > 0
              ? `${statuses.length} anchors read from chain · ${verifiedCount} with published, verifiable data`
              : "daily top-20 snapshots, hashed and written onchain"}
          </span>
        </div>
        {latest && (
          <AnchorBeam date={latest.anchor.date} hashShort={shortHash(latest.anchor.sha256)} slot={latest.anchor.slot} />
        )}
        <AnchorTimeline statuses={statuses} runLabels={runLabels} />
        <p style={{ marginTop: 12 }}>
          <Link href="/verify" className="btn primary">
            Verify a snapshot yourself →
          </Link>
        </p>
      </section>
    </>
  );
}
