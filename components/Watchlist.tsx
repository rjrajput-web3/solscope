"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { TokenSignal } from "@/lib/analytics";
import { fmtPct, fmtPrice, pctClass } from "@/lib/format";
import TokenIcon from "./TokenIcon";

const WL_KEY = "solscope-watchlist";
const ALERT_KEY = "solscope-alerts";

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Phase 4 — Watchlist + page alerts + personalized dashboard.
 * Everything lives in this browser (localStorage). No account, no email,
 * no wallet signing.
 */
export default function WatchlistDashboard({ signals }: { signals: TokenSignal[] }) {
  const [watch, setWatch] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setWatch(load<string[]>(WL_KEY, []));
    setAlerts(load<Record<string, number>>(ALERT_KEY, {}));
    setReady(true);
  }, []);
  const toggle = (id: string) => {
    setWatch((w) => {
      const next = w.includes(id) ? w.filter((x) => x !== id) : [...w, id];
      localStorage.setItem(WL_KEY, JSON.stringify(next));
      return next;
    });
  };
  const setAlert = (id: string, pct: number) => {
    setAlerts((a) => {
      const next = { ...a };
      if (pct > 0) next[id] = pct;
      else delete next[id];
      localStorage.setItem(ALERT_KEY, JSON.stringify(next));
      return next;
    });
  };
  const watched = useMemo(() => signals.filter((s) => watch.includes(s.id)), [signals, watch]);
  const triggered = watched.filter(
    (s) => alerts[s.id] && Math.abs(s.ch24 ?? 0) >= alerts[s.id]
  );
  const avgMomentum = watched.length
    ? Math.round(watched.reduce((a, s) => a + s.momentum, 0) / watched.length)
    : 0;
  const avgRisk = watched.length
    ? Math.round(watched.reduce((a, s) => a + s.risk, 0) / watched.length)
    : 0;

  return (
    <div>
      <div className="intel-grid">
        <div className="card intel-card">
          <h3>Your dashboard</h3>
          {!ready ? (
            <p className="flat">Loading your watchlist from this browser…</p>
          ) : watched.length === 0 ? (
            <p className="flat">
              Nothing watched yet. Tap ☆ on any token below — it saves in this browser only, no
              account needed.
            </p>
          ) : (
            <>
              <p>
                Watching <strong>{watched.length}</strong> token(s) · average momentum{" "}
                <strong>{avgMomentum}</strong> <span className="tag-est">estimated</span> · average
                risk <strong>{avgRisk}/100</strong> <span className="tag-est">estimated</span>
              </p>
              {triggered.length > 0 ? (
                <div className="alert-hit" role="alert">
                  🔔 Alert:{" "}
                  {triggered
                    .map((s) => `${s.symbol} moved ${fmtPct(s.ch24)} (your alert: ±${alerts[s.id]}%)`)
                    .join(" · ")}
                </div>
              ) : (
                <p className="flat">No alerts triggered right now. Alerts show on this page only — no email.</p>
              )}
            </>
          )}
        </div>
        <div className="card intel-card">
          <h3>Research report</h3>
          <p className="flat">
            Today&apos;s radar, signals, pump flags and forensic evidence as a readable report —
            built from the same live data, verified facts and estimated signals labelled apart.
          </p>
          <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/report" className="btn primary">Open report →</Link>
            <a href="/api/report" className="btn">Download .md ↓</a>
          </p>
        </div>
      </div>

      <h2 style={{ marginTop: 30 }}>All 50 — tap ☆ to watch</h2>
      <div className="watch-list">
        {signals.map((s, i) => {
          const on = watch.includes(s.id);
          return (
            <div key={s.id} className={`watch-row ${on ? "on" : ""}`} style={{ "--i": Math.min(i, 24) } as React.CSSProperties}>
              <button
                type="button"
                className="star-btn"
                aria-pressed={on}
                aria-label={on ? `Remove ${s.symbol} from watchlist` : `Add ${s.symbol} to watchlist`}
                onClick={() => toggle(s.id)}
              >
                {on ? "★" : "☆"}
              </button>
              <TokenIcon src={s.image} symbol={s.symbol} size={30} />
              <Link href={`/token/${s.id}`} className="watch-name">
                <strong>{s.symbol}</strong> <span className="flat">{s.name}</span>
              </Link>
              <span className="mono">{fmtPrice(s.price)}</span>
              <span className={`mono ${pctClass(s.ch24)}`}>{fmtPct(s.ch24)}</span>
              <span className={`risk-badge ${s.risk >= 65 ? "high" : s.risk >= 45 ? "mid" : "low"}`} title="Estimated risk score">
                risk {s.risk}
              </span>
              {on && (
                <label className="alert-set">
                  alert ±
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={alerts[s.id] ?? ""}
                    placeholder="5"
                    aria-label={`Alert threshold percent for ${s.symbol}`}
                    onChange={(e) => setAlert(s.id, Number(e.target.value))}
                  />
                  %
                </label>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
