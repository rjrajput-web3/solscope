import Link from "next/link";
import { getSolanaTokens, getTrending, getSolPrice, getGlobal } from "@/lib/coingecko";
import { getAnchors, getDevnetSlot, getMainnetStats, explorerTxUrl } from "@/lib/solana";
import { fmtPrice, fmtUsd, fmtPct, pctClass, shortHash } from "@/lib/format";
import Sparkline from "@/components/Sparkline";

export const revalidate = 300;

export default async function Home() {
  const [tokens, trending, sol, global, anchors, devnetSlot, mainnet] =
    await Promise.all([
      getSolanaTokens(50),
      getTrending(),
      getSolPrice(),
      getGlobal(),
      getAnchors(5),
      getDevnetSlot(),
      getMainnetStats(),
    ]);

  const totalMcap = tokens.reduce((s, t) => s + (t.market_cap ?? 0), 0);
  const gainers = [...tokens]
    .filter((t) => t.price_change_percentage_24h !== null)
    .sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0))
    .slice(0, 3);
  const latest = anchors[0];

  return (
    <>
      <section className="hero">
        <h1>
          Solana&apos;s long tail, <span className="grad">on one radar</span>
        </h1>
        <p>
          SolScope tracks native Solana tokens with live CoinGecko data — prices, market caps,
          momentum and trends — and anchors a daily snapshot of the top 20 on Solana devnet, so
          anyone can verify exactly what the market looked like on a given day.
        </p>
      </section>

      <div className="stats">
        <div className="stat">
          <div className="label">SOL price (CoinGecko)</div>
          <div className="value">{sol ? fmtPrice(sol.price) : "—"}</div>
          <div className={`sub ${sol ? pctClass(sol.change24h) : ""}`}>
            {sol ? `${fmtPct(sol.change24h)} in 24h` : "unavailable"}
          </div>
        </div>
        <div className="stat">
          <div className="label">Solana tokens tracked</div>
          <div className="value">{tokens.length}</div>
          <div className="sub">{fmtUsd(totalMcap)} combined market cap</div>
        </div>
        <div className="stat">
          <div className="label">Global crypto market</div>
          <div className="value">{global ? fmtUsd(global.totalMarketCapUsd) : "—"}</div>
          <div className="sub">
            {global ? `BTC dominance ${global.btcDominance.toFixed(1)}% · ${global.activeCryptos.toLocaleString()} coins` : "unavailable"}
          </div>
        </div>
        <div className="stat">
          <div className="label">Solana mainnet</div>
          <div className="value">{mainnet ? "Healthy" : "—"}</div>
          <div className="sub">{mainnet ? `slot ${mainnet.slot.toLocaleString()}` : "unavailable"}</div>
        </div>
        <div className="stat">
          <div className="label">Latest onchain snapshot</div>
          <div className="value">{latest ? latest.date : "—"}</div>
          <div className="sub">
            {latest ? (
              <>
                {latest.tokens} tokens ·{" "}
                <a href={explorerTxUrl(latest.signature)} target="_blank" rel="noreferrer">
                  view on Explorer
                </a>
              </>
            ) : (
              "devnet anchor pending"
            )}
          </div>
        </div>
      </div>

      {trending.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Trending on CoinGecko now</h2>
            <span className="hint">most-searched coins across all chains</span>
          </div>
          <div className="chips">
            {trending.map((c) => (
              <Link key={c.id} href={`/token/${c.id}`} className="chip">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.thumb} alt={c.symbol} width={22} height={22} />
                {c.symbol.toUpperCase()}
                <span className={`chg ${pctClass(c.change24h)}`}>{fmtPct(c.change24h)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Solana long-tail radar</h2>
          <span className="hint">
            native Solana projects by market cap · stablecoins &amp; wrapped assets filtered out ·
            devnet slot {devnetSlot?.toLocaleString() ?? "—"}
          </span>
        </div>
        <div className="table-card">
          <table className="tokens">
            <thead>
              <tr>
                <th className="rank">#</th>
                <th>Token</th>
                <th>Price</th>
                <th>24h</th>
                <th className="hide-m">7d</th>
                <th className="hide-m">Market cap</th>
                <th className="hide-m">Volume 24h</th>
                <th className="hide-m">Last 7 days</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((t, i) => (
                <tr key={t.id}>
                  <td className="rank">{i + 1}</td>
                  <td>
                    <Link href={`/token/${t.id}`} className="token-cell">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={t.image} alt={t.symbol} width={28} height={28} />
                      <span>
                        <span className="sym">{t.symbol.toUpperCase()}</span>{" "}
                        <span className="nm">{t.name}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="mono">{fmtPrice(t.current_price)}</td>
                  <td className={pctClass(t.price_change_percentage_24h)}>
                    {fmtPct(t.price_change_percentage_24h)}
                  </td>
                  <td className={`hide-m ${pctClass(t.price_change_percentage_7d_in_currency)}`}>
                    {fmtPct(t.price_change_percentage_7d_in_currency)}
                  </td>
                  <td className="hide-m mono">{fmtUsd(t.market_cap)}</td>
                  <td className="hide-m mono">{fmtUsd(t.total_volume)}</td>
                  <td className="hide-m">
                    <Sparkline data={t.sparkline_in_7d?.price ?? []} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {tokens.length === 0 && (
          <p className="flat" style={{ marginTop: 12 }}>
            CoinGecko data is temporarily unavailable (free-tier rate limit). Please refresh in a
            minute.
          </p>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Today&apos;s movers</h2>
          <span className="hint">biggest 24h gainers among tracked Solana tokens</span>
        </div>
        <div className="grid">
          {gainers.map((t) => (
            <Link key={t.id} href={`/token/${t.id}`} className="card">
              <h3>
                {t.symbol.toUpperCase()} · {t.name}
              </h3>
              <div className="big">{fmtPrice(t.current_price)}</div>
              <p>
                <span className={pctClass(t.price_change_percentage_24h)}>
                  {fmtPct(t.price_change_percentage_24h)}
                </span>{" "}
                in 24h · {fmtUsd(t.market_cap)} market cap
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Anchored on Solana devnet</h2>
          <span className="hint">daily top-20 snapshots, hashed and written onchain</span>
        </div>
        {anchors.length === 0 ? (
          <p className="flat">No anchors read from devnet yet.</p>
        ) : (
          anchors.map((a) => (
            <div key={a.signature} className="anchor-row">
              <span className="date">{a.date}</span>
              <span className="pill">{a.tokens} tokens</span>
              <span className="hash mono">sha256 {shortHash(a.sha256)}</span>
              <span className="pill purple">slot {a.slot.toLocaleString()}</span>
              <a
                className="btn"
                href={explorerTxUrl(a.signature)}
                target="_blank"
                rel="noreferrer"
                style={{ marginLeft: "auto" }}
              >
                Explorer ↗
              </a>
            </div>
          ))
        )}
        <p style={{ marginTop: 12 }}>
          <Link href="/proof" className="btn primary">
            Verify a snapshot yourself →
          </Link>
        </p>
      </section>
    </>
  );
}
