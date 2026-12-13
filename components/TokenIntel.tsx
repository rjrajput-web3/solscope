"use client";

import { useCallback, useEffect, useState } from "react";
import TokenIcon from "./TokenIcon";
import { fmtUsd, fmtPrice } from "@/lib/format";

export interface IntelToken {
  id: string;
  symbol: string;
  name: string;
  image: string;
  price: number | null;
  ch24: number | null;
  ch7: number | null;
  mcap: number | null;
  vol: number | null;
  risk: number;
  momentum: number;
}

interface Intel {
  mint: string | null;
  fetchedAt: string;
  error?: string;
  safety?: {
    score: number; grade: string; supply: number; decimals: number;
    top1Pct: number; top10Pct: number;
    checks: { label: string; ok: boolean; detail: string }[];
    note: string;
  };
  holders?: { rank: number; owner: string | null; ownerShort: string | null; tokenAccount: string; amount: number; pctSupply: number; usd: number | null }[];
  whaleMoves?: { signature: string; slot: number; blockTime: number | null; amount: number; usd: number | null; direction: string; account: string }[];
}

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/**
 * Token safety scanner + whale tracking + AI analysis in one panel.
 * Safety/whale data is real Solana mainnet RPC data for the selected
 * token's mint. AI text is generated only from the verified facts shown
 * and labelled; if the free AI route is down we say so.
 */
export default function TokenIntel({ tokens, mode = "all" }: { tokens: IntelToken[]; mode?: "all"|"safety"|"whale"|"ai" }) {
  const [sel, setSel] = useState(tokens[0]);
  const [intel, setIntel] = useState<Intel | null>(null);
  const [loading, setLoading] = useState(false);
  const [ai, setAi] = useState<string | null>(null);
  const [aiModel, setAiModel] = useState("");
  const [aiErr, setAiErr] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const load = useCallback(async (t: IntelToken) => {
    setSel(t);
    setLoading(true);
    setIntel(null);
    setAi(null);
    setAiErr("");
    try {
      const r = await fetch(`/api/token-intel?id=${encodeURIComponent(t.id)}&symbol=${encodeURIComponent(t.symbol)}&price=${t.price ?? ""}`);
      setIntel((await r.json()) as Intel);
    } catch {
      setIntel({ mint: null, fetchedAt: "", error: "Could not reach the safety/whale service. Try again." });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (tokens[0]) void load(tokens[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runAi() {
    if (!sel) return;
    setAiLoading(true);
    setAiErr("");
    const facts = [
      `Token ${sel.name} (${sel.symbol.toUpperCase()}) on Solana.`,
      `Price ${fmtPrice(sel.price)}, 24h change ${sel.ch24?.toFixed(2) ?? "unknown"}%, 7d change ${sel.ch7?.toFixed(2) ?? "unknown"}%.`,
      `Market cap ${fmtUsd(sel.mcap)}, 24h volume ${fmtUsd(sel.vol)}.`,
      `Rule-based momentum score ${sel.momentum}/100, rule-based risk score ${sel.risk}/100 (formulas, not AI).`,
      intel?.safety
        ? `On-chain safety score ${intel.safety.score}/100 (${intel.safety.grade}). Checks: ${intel.safety.checks.map((c) => `${c.label}: ${c.ok ? "pass" : "fail"} — ${c.detail}`).join(" ")}`
        : "On-chain safety data unavailable for this token right now.",
      intel?.holders?.[0]
        ? `Largest holder account holds ${intel.holders[0].pctSupply.toFixed(2)}% of supply; top 10 hold ${intel.safety?.top10Pct.toFixed(2)}%.`
        : "",
    ].filter(Boolean).join("\n");
    try {
      const r = await fetch("/api/ai-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol: sel.symbol.toUpperCase(), facts }),
      });
      const j = (await r.json()) as { text?: string; model?: string; error?: string };
      if (j.text) {
        setAi(j.text);
        setAiModel(j.model ?? "AI");
      } else {
        setAiErr(j.error ?? "AI unavailable right now.");
      }
    } catch {
      setAiErr("AI service unreachable right now. Formula signals above still apply.");
    }
    setAiLoading(false);
  }

  if (!tokens.length) return null;
  return (
    <section className="section" id="safety" aria-label="Token safety scanner, whale tracking and AI analysis">
      <div className="section-head">
        <h2>{mode==="safety"?"🛡️ Token safety scanner":mode==="whale"?"🐋 Whale tracking":mode==="ai"?"🤖 AI token analysis":"Safety scanner · Whale tracking · AI analysis"}</h2>
        <span className="hint">real Solana mainnet data for the selected token · pick a token</span>
      </div>
      <div className="intel-picker" role="tablist" aria-label="Choose token">
        {tokens.slice(0, 12).map((t) => (
          <button
            key={t.id}
            className={`intel-pick ${sel?.id === t.id ? "active" : ""}`}
            onClick={() => void load(t)}
          >
            <TokenIcon src={t.image} symbol={t.symbol} size={26} />
            {t.symbol.toUpperCase()}
          </button>
        ))}
      </div>

      {loading && <p className="flat">Reading {sel?.symbol.toUpperCase()} mint, holders and recent whale moves from Solana mainnet…</p>}
      {intel?.error && <p className="flat">{intel.error}</p>}

      {intel?.safety && mode!=="ai" && (
        <div className="intel-grid">
          {mode!=="whale" && (<div className="card intel-card">
            <h3>
              <TokenIcon src={sel.image} symbol={sel.symbol} size={34} /> {sel.symbol.toUpperCase()} safety{" "}
              <span className={`risk-badge ${intel.safety.score >= 80 ? "low" : intel.safety.score >= 55 ? "mid" : "high"}`}>
                {intel.safety.score}/100 · {intel.safety.grade}
              </span>
            </h3>
            <ul className="check-list">
              {intel.safety.checks.map((c) => (
                <li key={c.label}>
                  <span className={c.ok ? "up" : "down"}>{c.ok ? "✓" : "✗"}</span>{" "}
                  <strong>{c.label}</strong> — {c.detail}
                </li>
              ))}
            </ul>
            <p className="intel-note">
              Supply {Math.round(intel.safety.supply).toLocaleString()} · mint{" "}
              {intel.mint ? (
                <a href={`https://explorer.solana.com/address/${intel.mint}`} target="_blank" rel="noreferrer">
                  {short(intel.mint)} ↗
                </a>
              ) : "—"}{" "}
              · read {intel.fetchedAt.slice(11, 19)} UTC from mainnet RPC. {intel.safety.note}
            </p>
          </div>)}

          {mode!=="safety" && (<div className="card intel-card">
            <h3>🐋 Whale holders <span className="tag-fact">mainnet fact</span></h3>
            {(intel.holders ?? []).slice(0, 6).map((h) => (
              <div key={h.tokenAccount} className="whale-row">
                <span className="mono">#{h.rank}</span>
                <a
                  href={`https://explorer.solana.com/address/${h.owner ?? h.tokenAccount}`}
                  target="_blank" rel="noreferrer" className="mono"
                >
                  {h.ownerShort ?? short(h.tokenAccount)}
                </a>
                <span className="whale-bar" aria-hidden="true">
                  <span style={{ width: `${Math.min(100, h.pctSupply * 2.5)}%` }} />
                </span>
                <span className="mono">{h.pctSupply.toFixed(2)}%</span>
                <span className="mono flat">{fmtUsd(h.usd)}</span>
              </div>
            ))}
            {(intel.holders ?? []).length === 0 && (
              <p className="flat">Holder list is rate-limited on the free RPC right now — whale movements below are still live mainnet data. Pick the token again in a minute.</p>
            )}
            <p className="intel-note">
              Biggest token accounts for this mint (exchanges and pools often sit at the top — that alone is not a red flag).
            </p>
            {(intel.whaleMoves ?? []).length > 0 && (
              <>
                <h4 className="fact-head">Recent large movements</h4>
                {intel.whaleMoves!.slice(0, 4).map((w, i) => (
                  <div key={`${w.signature}-${i}`} className="whale-row">
                    <span className={w.direction === "in" ? "up" : "down"}>{w.direction === "in" ? "▲ in" : "▼ out"}</span>
                    <span className="mono">{Math.round(w.amount).toLocaleString()} {sel.symbol.toUpperCase()}</span>
                    <span className="mono flat">{fmtUsd(w.usd)}</span>
                    <a href={`https://explorer.solana.com/tx/${w.signature}`} target="_blank" rel="noreferrer" className="mono">
                      tx ↗
                    </a>
                  </div>
                ))}
              </>
            )}
          </div>)}
        </div>
      )}

      {(mode==="all"||mode==="ai") && (<div className="card intel-card ai-card">
        <h3>🤖 AI token analysis <span className="tag-est">AI-generated, facts only</span></h3>
        {ai ? (
          <>
            {ai.split(/\n+/).filter(Boolean).map((p, i) => (
              <p key={i} className="ai-text">{p}</p>
            ))}
            <p className="intel-note">Generated by {aiModel} from the verified facts on this page. Not financial advice.</p>
          </>
        ) : (
          <>
            <p className="flat">
              Ask AI to analyse {sel?.symbol.toUpperCase()} using only the verified price, volume,
              safety and holder facts shown here. It invents no numbers and gives no price prediction.
            </p>
            {aiErr && <p className="flat" role="status">{aiErr}</p>}
            <button className="btn primary" onClick={() => void runAi()} disabled={aiLoading}>
              {aiLoading ? "AI is reading the facts…" : `Analyse ${sel?.symbol.toUpperCase()} with AI`}
            </button>
          </>
        )}
      </div>)}
    </section>
  );
}
