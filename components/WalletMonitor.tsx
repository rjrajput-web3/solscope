"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fmtUsd } from "@/lib/format";

interface Report {
  address: string;
  fetchedAt: string;
  error?: string;
  sol?: number;
  solUsd?: number | null;
  holdings?: { mint: string; mintShort: string; amount: number }[];
  recent?: { signature: string; slot: number; blockTime: number | null; err: boolean }[];
}

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

/**
 * Live wallet monitoring by public address only. No wallet connection,
 * no signing, no seed phrase — read-only mainnet RPC. Watchlist is kept
 * in this browser (localStorage) and refreshes every 30 seconds.
 */
export default function WalletMonitor() {
  const [input, setInput] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [watch, setWatch] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      setWatch(JSON.parse(localStorage.getItem("solscope-wallets") ?? "[]") as string[]);
    } catch { /* empty watchlist */ }
  }, []);

  const load = useCallback(async (address: string) => {
    const addr = address.trim();
    if (!addr) return;
    setLoading(true);
    try {
      const r = await fetch(`/api/wallet?address=${encodeURIComponent(addr)}`);
      setReport((await r.json()) as Report);
    } catch {
      setReport({ address: addr, fetchedAt: "", error: "Could not reach the wallet service. Try again." });
    }
    setLoading(false);
  }, []);

  // Live refresh while a wallet is open.
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (report?.address && !report.error) {
      timer.current = setInterval(() => void load(report.address), 30_000);
    }
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [report?.address, report?.error, load]);

  function toggleWatch(addr: string) {
    const next = watch.includes(addr) ? watch.filter((w) => w !== addr) : [...watch, addr].slice(0, 10);
    setWatch(next);
    try { localStorage.setItem("solscope-wallets", JSON.stringify(next)); } catch { /* private mode */ }
  }

  return (
    <section className="section" id="wallet" aria-label="Live wallet monitoring">
      <div className="section-head">
        <h2>Live wallet monitoring</h2>
        <span className="hint">public address only · read-only mainnet · no connect, no signing, never a seed phrase</span>
      </div>
      <form
        className="wallet-form"
        onSubmit={(e) => { e.preventDefault(); void load(input); }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste a Solana wallet address…"
          aria-label="Solana wallet address"
          autoComplete="off"
          spellCheck={false}
        />
        <button className="btn primary" type="submit" disabled={loading}>
          {loading ? "Reading chain…" : "Monitor wallet"}
        </button>
      </form>
      {watch.length > 0 && (
        <div className="chips" style={{ marginTop: 10 }}>
          {watch.map((w) => (
            <button key={w} className="chip" onClick={() => { setInput(w); void load(w); }}>
              👁 {short(w)}
            </button>
          ))}
        </div>
      )}
      {report?.error && <p className="flat" role="status">{report.error}</p>}
      {report && !report.error && (
        <div className="intel-grid" style={{ marginTop: 14 }}>
          <div className="card intel-card">
            <h3>
              {short(report.address)}{" "}
              <button className="btn small" onClick={() => toggleWatch(report.address)}>
                {watch.includes(report.address) ? "★ Watching" : "☆ Watch"}
              </button>
            </h3>
            <p className="big mono">{report.sol?.toFixed(4)} SOL</p>
            <p className="flat">
              ≈ {fmtUsd(report.solUsd)} · {report.holdings?.length ?? 0} token holdings · auto-refreshes every 30s ·{" "}
              <a href={`https://explorer.solana.com/address/${report.address}`} target="_blank" rel="noreferrer">
                Explorer ↗
              </a>
            </p>
            {(report.holdings ?? []).slice(0, 8).map((h) => (
              <div key={h.mint} className="whale-row">
                <a href={`https://explorer.solana.com/address/${h.mint}`} target="_blank" rel="noreferrer" className="mono">
                  {h.mintShort}
                </a>
                <span className="mono">{h.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
              </div>
            ))}
            {(report.holdings ?? []).length === 0 && <p className="flat">No SPL token holdings found.</p>}
          </div>
          <div className="card intel-card">
            <h3>Recent transactions <span className="tag-fact">mainnet fact</span></h3>
            {(report.recent ?? []).map((t) => (
              <div key={t.signature} className="whale-row">
                <span className={t.err ? "down" : "up"}>{t.err ? "✗" : "✓"}</span>
                <a href={`https://explorer.solana.com/tx/${t.signature}`} target="_blank" rel="noreferrer" className="mono">
                  {short(t.signature)} ↗
                </a>
                <span className="mono flat">
                  {t.blockTime ? new Date(t.blockTime * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC" : `slot ${t.slot}`}
                </span>
              </div>
            ))}
            {(report.recent ?? []).length === 0 && <p className="flat">No recent transactions for this address.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
