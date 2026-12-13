import Link from "next/link";
import { loadSnapshots } from "@/lib/snapshots";
import { fmtPrice, fmtUsd, fmtPct, pctClass } from "@/lib/format";
import type { SnapshotFile } from "@/lib/types";
import TokenIcon from "@/components/TokenIcon";

export const revalidate = 300;

export const metadata = {
  title: "Snapshot diff — SolScope",
  description:
    "Compare two anchored SolScope snapshots: tokens that entered, left, and changed rank between days.",
};

/** Latest published snapshot per date (early dates had several filter runs). */
function latestPerDate(snaps: SnapshotFile[]): SnapshotFile[] {
  const byDate = new Map<string, SnapshotFile>();
  for (const s of snaps) {
    const cur = byDate.get(s.date);
    if (!cur || s.timestamp > cur.timestamp) byDate.set(s.date, s);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export default async function DiffPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { from, to } = await searchParams;
  const days = latestPerDate(await loadSnapshots());
  const older = days.find((d) => d.date === from) ?? days[0];
  const newer =
    days.find((d) => d.date === to && d.date !== older?.date) ?? days[days.length - 1];

  if (!older || !newer || older.date === newer.date) {
    return (
      <section className="hero">
        <h1>Snapshot diff</h1>
        <p>Only one anchored day has published data so far, so there is nothing honest to diff yet.</p>
      </section>
    );
  }

  const oldRank = new Map(older.tokens.map((t, i) => [t.symbol, { rank: i + 1, t }]));
  const newRank = new Map(newer.tokens.map((t, i) => [t.symbol, { rank: i + 1, t }]));
  const entered = newer.tokens.filter((t) => !oldRank.has(t.symbol));
  const exited = older.tokens.filter((t) => !newRank.has(t.symbol));
  const stayed = newer.tokens
    .filter((t) => oldRank.has(t.symbol))
    .map((t) => {
      const o = oldRank.get(t.symbol)!;
      const n = newRank.get(t.symbol)!;
      return {
        symbol: t.symbol,
        name: t.name,
        from: o.rank,
        to: n.rank,
        delta: o.rank - n.rank,
        priceFrom: o.t.price_usd,
        priceTo: n.t.price_usd,
        pricePct: o.t.price_usd ? ((n.t.price_usd - o.t.price_usd) / o.t.price_usd) * 100 : null,
        mcapTo: n.t.market_cap_usd,
      };
    })
    .sort((a, b) => a.to - b.to);

  return (
    <>
      <section className="hero">
        <span className="eyebrow">Day-to-day diff · anchored snapshots only</span>
        <h1>
          {older.date} <span className="grad">→ {newer.date}</span>
        </h1>
        <p>
          Comparing the latest anchored top-20 snapshot of each day ({older.timestamp.slice(11, 16)}{" "}
          UTC vs {newer.timestamp.slice(11, 16)} UTC). {entered.length} entered, {exited.length}{" "}
          left, {stayed.length} stayed. Only days with published snapshot data appear here — no
          invented days.
        </p>
        {days.length > 2 && (
          <p className="diff-picker">
            {days.map((d) => (
              <Link key={d.date} href={`/diff?from=${days[0].date}&to=${d.date}`} className="btn small">
                {days[0].date} → {d.date}
              </Link>
            ))}
          </p>
        )}
        <p className="verifier-note">
          Honest caveat: the filter itself was iterated on 2026-12-02, so a token entering or
          leaving across that boundary can reflect a filter change, not only market movement. The{" "}
          <Link href="/filter" style={{ color: "var(--accent2)" }}>
            current filter rules
          </Link>{" "}
          are public.
        </p>
      </section>

      <section className="section">
        <div className="grid">
          <div className="card">
            <h3>Entered the top 20 ({entered.length})</h3>
            {entered.length === 0 ? (
              <p>None.</p>
            ) : (
              <ul className="diff-list">
                {entered.map((t) => (
                  <li key={t.symbol}>
                    <TokenIcon symbol={t.symbol} size={32} /> <strong>#{newRank.get(t.symbol)!.rank} {t.symbol}</strong> {t.name}
                    <small>
                      {fmtPrice(t.price_usd)} · mcap {fmtUsd(t.market_cap_usd)}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="card">
            <h3>Left the top 20 ({exited.length})</h3>
            {exited.length === 0 ? (
              <p>None.</p>
            ) : (
              <ul className="diff-list">
                {exited.map((t) => (
                  <li key={t.symbol}>
                    <TokenIcon symbol={t.symbol} size={32} /> <strong>was #{oldRank.get(t.symbol)!.rank} {t.symbol}</strong> {t.name}
                    <small>
                      {fmtPrice(t.price_usd)} · mcap {fmtUsd(t.market_cap_usd)} on {older.date}
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Rank changes</h2>
          <span className="hint">tokens present on both days</span>
        </div>
        <div className="table-card table-scroll">
          <table className="tokens">
            <thead>
              <tr>
                <th>Token</th>
                <th>Rank {older.date}</th>
                <th>Rank {newer.date}</th>
                <th>Move</th>
                <th>Price then</th>
                <th>Price now</th>
                <th>Price change</th>
              </tr>
            </thead>
            <tbody>
              {stayed.map((r) => (
                <tr key={r.symbol}>
                  <td>
                    <span style={{display:"inline-flex",alignItems:"center",gap:10}}><TokenIcon symbol={r.symbol} size={32} /><strong>{r.symbol}</strong></span>{" "}
                    <span style={{ color: "var(--muted)" }}>{r.name}</span>
                  </td>
                  <td className="mono">#{r.from}</td>
                  <td className="mono">#{r.to}</td>
                  <td className={r.delta > 0 ? "up" : r.delta < 0 ? "down" : "flat"}>
                    {r.delta > 0 ? `▲ ${r.delta}` : r.delta < 0 ? `▼ ${-r.delta}` : "—"}
                  </td>
                  <td className="mono">{fmtPrice(r.priceFrom)}</td>
                  <td className="mono">{fmtPrice(r.priceTo)}</td>
                  <td className={`mono ${pctClass(r.pricePct)}`}>{fmtPct(r.pricePct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 14 }}>
          <Link href="/verify" className="btn primary">
            Verify either snapshot yourself →
          </Link>
        </p>
      </section>
    </>
  );
}
