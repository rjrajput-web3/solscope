import Link from "next/link";
import type { TokenSignal } from "@/lib/analytics";
import { fmtPct, fmtPrice, pctClass } from "@/lib/format";
import TokenIcon from "./TokenIcon";
import { InView } from "./Fx";

/**
 * Phase 2 — Advanced Analytics + AI Forensic Analysis.
 * Honest labelling: "Intelligence" here is transparent rule-based signals
 * over real CoinGecko data, not an AI model and not financial advice.
 * Verified facts and estimated signals are always shown separately.
 */
export function IntelligenceSection({ signals }: { signals: TokenSignal[] }) {
  const topMomentum = [...signals].sort((a, b) => b.momentum - a.momentum).slice(0, 5);
  const pumps = signals.filter((s) => s.pump);
  const avgRisk = signals.length
    ? Math.round(signals.reduce((a, s) => a + s.risk, 0) / signals.length)
    : 0;
  return (
    <section className="section" aria-label="Intelligence signals and pump detection">
      <div className="section-head">
        <h2>Intelligence signals</h2>
        <span className="hint">
          rule-based signals from live CoinGecko data · not an AI model · not financial advice
        </span>
      </div>
      <InView>
        <div className="intel-grid">
          <div className="card intel-card">
            <h3>Strongest momentum <span className="tag-est">estimated signal</span></h3>
            {topMomentum.map((s, i) => (
              <Link key={s.id} href={`/token/${s.id}`} className="intel-row" style={{ "--i": i } as React.CSSProperties}>
                <TokenIcon src={s.image} symbol={s.symbol} size={40} />
                <strong>{s.symbol}</strong>
                <span className="mono">{fmtPrice(s.price)}</span>
                <span className={`mono ${pctClass(s.ch24)}`}>{fmtPct(s.ch24)}</span>
                <span className="signal-bar" aria-hidden="true">
                  <span style={{ width: `${Math.max(4, (s.momentum + 100) / 2)}%` }} />
                </span>
                <span className="mono">{s.momentum}</span>
              </Link>
            ))}
            <p className="intel-note">Momentum = formula over 24h + 7d change. Verified prices above; the score is an estimate.</p>
          </div>
          <div className="card intel-card">
            <h3>Pump detection <span className="tag-est">estimated signal</span></h3>
            {pumps.length === 0 ? (
              <p className="flat">
                No pump pattern right now. A flag needs price ≥ +8% in 24h and volume ≥ 8% of
                market cap at the same time. Average estimated risk across the radar: {avgRisk}/100.
              </p>
            ) : (
              pumps.map((s, i) => (
                <Link key={s.id} href={`/token/${s.id}`} className="intel-row pump-row" style={{ "--i": i } as React.CSSProperties}>
                  <TokenIcon src={s.image} symbol={s.symbol} size={40} />
                  <strong>{s.symbol}</strong>
                  <span className="pump-why">{s.pumpReasons.join(" · ")}</span>
                </Link>
              ))
            )}
            <p className="intel-note">
              A flag means the spike pattern is present in verified data. It does not prove
              manipulation — news and listings cause the same pattern.
            </p>
          </div>
        </div>
      </InView>
    </section>
  );
}

/** Forensic analysis: why the riskiest tokens score high, with evidence. */
export function ForensicSection({ signals }: { signals: TokenSignal[] }) {
  const riskiest = [...signals].sort((a, b) => b.risk - a.risk).slice(0, 4);
  return (
    <section className="section" aria-label="Forensic risk analysis">
      <div className="section-head">
        <h2>Forensic risk analysis</h2>
        <span className="hint">evidence first — verified facts and estimated signals kept apart</span>
      </div>
      <InView>
        <div className="forensic-grid">
          {riskiest.map((s, i) => (
            <article key={s.id} className="card forensic-card" style={{ "--i": i } as React.CSSProperties}>
              <header>
                <TokenIcon src={s.image} symbol={s.symbol} size={40} />
                <div>
                  <strong>{s.symbol}</strong> <span className="flat">{s.name}</span>
                </div>
                <span className={`risk-badge ${s.risk >= 65 ? "high" : s.risk >= 45 ? "mid" : "low"}`}>
                  risk {s.risk}/100
                </span>
              </header>
              <h4 className="fact-head">✓ Verified facts</h4>
              <ul>
                {s.verifiedFacts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <h4 className="est-head">≈ Estimated signals</h4>
              <ul>
                {s.estimatedSignals.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <p className="intel-note">
                Why it scores high: the formula adds points for thin liquidity, high volatility
                and extreme 24h moves. That is a pattern, not an accusation — check the facts
                above before judging.
              </p>
            </article>
          ))}
        </div>
      </InView>
    </section>
  );
}
