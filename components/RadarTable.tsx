"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Sparkline from "./Sparkline";
import TokenIcon from "./TokenIcon";
import { fmtPrice, fmtUsd, fmtPct, pctClass } from "@/lib/format";

export interface RadarRow {
  id: string;
  symbol: string;
  name: string;
  image: string;
  price: number | null;
  ch24: number | null;
  ch7: number | null;
  mcap: number | null;
  vol: number | null;
  spark: number[];
}

type SortKey = "rank" | "price" | "ch24" | "ch7" | "mcap" | "vol" | "liq";

/** Liquidity health 0-100 from real data: 24h volume vs market cap + absolute volume. */
export function liquidityScore(vol: number | null, mcap: number | null): number {
  if (!vol || !mcap) return 0;
  const turnover = vol / mcap; // 0.10 = 10% of mcap traded in a day
  const turnoverPts = Math.min(60, turnover * 400); // 15% turnover = full 60
  const volumePts = Math.min(40, Math.max(0, (Math.log10(vol) - 4) * 13.3)); // $10K=0, $10M=40
  return Math.round(turnoverPts + volumePts);
}
type Filter = "all" | "gainers" | "losers" | "active";

const PAGE = 50; // full radar by default, no hidden half

export default function RadarTable({ rows }: { rows: RadarRow[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "rank", dir: 1 });
  const [all, setAll] = useState(false);

  const ranked = useMemo(() => rows.map((r, i) => ({ ...r, rank: i + 1 })), [rows]);

  const view = useMemo(() => {
    let list = ranked;
    const needle = q.trim().toLowerCase();
    if (needle) {
      list = list.filter(
        (r) => r.symbol.toLowerCase().includes(needle) || r.name.toLowerCase().includes(needle)
      );
    }
    if (filter === "gainers") list = list.filter((r) => (r.ch24 ?? 0) > 0);
    if (filter === "losers") list = list.filter((r) => (r.ch24 ?? 0) < 0);
    if (filter === "active") {
      list = [...list]
        .sort((a, b) => (b.vol ?? 0) / (b.mcap || 1) - (a.vol ?? 0) / (a.mcap || 1))
        .slice(0, 15);
    }
    const val = (r: (typeof ranked)[number]): number => {
      switch (sort.key) {
        case "rank": return r.rank;
        case "price": return r.price ?? -Infinity;
        case "ch24": return r.ch24 ?? -Infinity;
        case "ch7": return r.ch7 ?? -Infinity;
        case "mcap": return r.mcap ?? -Infinity;
        case "vol": return r.vol ?? -Infinity;
        case "liq": return liquidityScore(r.vol, r.mcap);
      }
    };
    const sorted = filter === "active" && sort.key === "rank" ? list : [...list].sort((a, b) => (val(a) - val(b)) * sort.dir);
    return sorted;
  }, [ranked, q, filter, sort]);

  const shown = all || q || filter !== "all" ? view : view.slice(0, PAGE);

  function th(key: SortKey, label: string, cls = "") {
    const active = sort.key === key;
    return (
      <th className={`sortable ${cls}`} aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
        <button
          type="button"
          onClick={() =>
            setSort((s) =>
              s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === "rank" ? 1 : -1 }
            )
          }
        >
          {label}
          <span className="arrow">{active ? (sort.dir === 1 ? "▲" : "▼") : ""}</span>
        </button>
      </th>
    );
  }

  const pills: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "gainers", label: "Gainers 24h" },
    { id: "losers", label: "Losers 24h" },
    { id: "active", label: "Most active" },
  ];

  return (
    <div>
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="Search token — e.g. JUP, Raydium"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search tokens"
        />
        <div className="pills" role="tablist">
          {pills.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`pill-btn ${filter === p.id ? "on" : ""}`}
              onClick={() => setFilter(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="table-card">
        <table className="tokens">
          <thead>
            <tr>
              {th("rank", "#", "rank")}
              <th>Token</th>
              {th("price", "Price")}
              {th("ch24", "24h")}
              {th("ch7", "7d", "hide-m")}
              {th("mcap", "Market cap")}
              {th("vol", "Volume 24h", "hide-m")}
              {th("liq", "Liquidity", "hide-m")}
              <th>7-day trend</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t, ri) => (
              <tr key={t.id} style={{ "--i": Math.min(ri, 24) } as React.CSSProperties}>
                <td className="rank">{t.rank}</td>
                <td>
                  <Link href={`/token/${t.id}`} className="token-cell">
                    <TokenIcon src={t.image} symbol={t.symbol} size={38} />
                    <span>
                      <span className="sym">{t.symbol.toUpperCase()}</span>{" "}
                      <span className="nm">{t.name}</span>
                    </span>
                  </Link>
                </td>
                <td className="mono">{fmtPrice(t.price)}</td>
                <td className={`mono ${pctClass(t.ch24)}`}>{fmtPct(t.ch24)}</td>
                <td className={`mono hide-m ${pctClass(t.ch7)}`}>{fmtPct(t.ch7)}</td>
                <td className="mono">{fmtUsd(t.mcap)}</td>
                <td className="mono hide-m">{fmtUsd(t.vol)}</td>
                <td className="hide-m">
                  <span
                    className={`liq-badge ${liquidityScore(t.vol, t.mcap) >= 60 ? "good" : liquidityScore(t.vol, t.mcap) >= 35 ? "mid" : "low"}`}
                    title={`Liquidity health ${liquidityScore(t.vol, t.mcap)}/100 — from 24h volume vs market cap and absolute volume`}
                  >
                    {liquidityScore(t.vol, t.mcap)}
                  </span>
                </td>
                <td>
                  <Sparkline data={t.spark} />
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={9} className="flat" style={{ padding: 24, textAlign: "center" }}>
                  No tokens match “{q}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {!all && !q && filter === "all" && view.length > PAGE && (
          <button type="button" className="more" onClick={() => setAll(true)}>
            Show all {view.length} tokens ↓
          </button>
        )}
      </div>
    </div>
  );
}
