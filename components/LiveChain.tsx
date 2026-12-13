"use client";

import { useEffect, useState } from "react";

interface TxFeed {
  network: string | null;
  slot: number | null;
  signatures: string[];
  fetchedAt: string;
  error?: string;
}

/**
 * Live Transaction Visualization: real signatures from the free Solana RPC
 * (mainnet first, devnet fallback, always labelled) as an animated 3D
 * network. Every node is a real transaction — click opens the explorer.
 */
export function TxNetwork() {
  const [feed, setFeed] = useState<TxFeed | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/txfeed")
        .then((r) => r.json())
        .then((d) => alive && setFeed(d))
        .catch(() => alive && setFeed({ network: null, slot: null, signatures: [], fetchedAt: "", error: "fetch failed" }));
    load();
    const id = setInterval(load, 20000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);
  const cluster = feed?.network === "devnet" ? "?cluster=devnet" : "";
  return (
    <div className="txnet" aria-label="Live Solana transactions as an animated network">
      <div className="txnet-head">
        <span className={`dot ${feed?.signatures.length ? "ok" : ""}`} />
        <strong>
          {feed === null
            ? "Connecting to Solana RPC…"
            : feed.signatures.length
              ? `Live ${feed.network} transactions · slot ${feed.slot?.toLocaleString()}`
              : "RPC unreachable right now — no transactions shown, nothing fabricated"}
        </strong>
        <span className="flat">real signatures from the free public RPC · refreshes every 20s</span>
      </div>
      <div className="txnet-stage">
        <span className="txnet-core" aria-hidden="true">SOL</span>
        {(feed?.signatures ?? []).map((sig, i) => {
          const angle = (i / Math.max(1, feed!.signatures.length)) * Math.PI * 2;
          const ring = i % 3;
          const rx = 22 + ring * 11;
          const ry = 30 + ring * 13;
          return (
            <a
              key={sig}
              className="tx-node"
              href={`https://explorer.solana.com/tx/${sig}${cluster}`}
              target="_blank"
              rel="noreferrer"
              title={`Transaction ${sig} — open on Solana Explorer`}
              style={{
                left: `${50 + Math.cos(angle) * rx}%`,
                top: `${50 + Math.sin(angle) * ry}%`,
                animationDelay: `${(i % 8) * 0.35}s`,
              }}
            >
              {sig.slice(0, 4)}…
            </a>
          );
        })}
        {feed !== null && feed.signatures.length === 0 && (
          <p className="txnet-empty flat">{feed.error ?? "No transactions returned."}</p>
        )}
      </div>
    </div>
  );
}

interface GraphData {
  network: string;
  center: string;
  nodes: { id: string; kind: string; touches: number }[];
  edges: { from: string; to: string; tx: string }[];
  txCount: number;
  error?: string;
}

/**
 * Wallet Relationship Graph (judge feature): real devnet accounts touched
 * by the SolScope anchor wallet's recent transactions, as an interactive
 * 3D graph. Repeated interaction is labelled an estimated signal only.
 */
export function WalletGraph() {
  const [data, setData] = useState<GraphData | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/wallet-graph")
      .then((r) => r.json())
      .then(setData)
      .catch(() =>
        setData({ network: "devnet", center: "", nodes: [], edges: [], txCount: 0, error: "fetch failed" })
      );
  }, []);
  const others = (data?.nodes ?? []).filter((n) => n.id !== data?.center);
  const sel = data?.nodes.find((n) => n.id === selected);
  return (
    <div className="wgraph" aria-label="Wallet relationship graph from real devnet transactions">
      <div className="txnet-head">
        <span className={`dot ${others.length ? "ok" : ""}`} />
        <strong>
          {data === null
            ? "Reading devnet transactions…"
            : others.length
              ? `Anchor wallet graph · devnet · ${data.txCount} recent transactions`
              : "No graph data right now — nothing fabricated"}
        </strong>
        <span className="flat">real on-chain accounts · tap a node for detail</span>
      </div>
      <div className="txnet-stage wgraph-stage">
        <span className="txnet-core" title={data?.center}>ANCHOR</span>
        {others.map((n, i) => {
          const angle = (i / Math.max(1, others.length)) * Math.PI * 2 - Math.PI / 2;
          const ring = i % 2;
          const rx = 30 + ring * 14;
          const ry = 34 + ring * 12;
          const repeated = n.touches >= 3;
          return (
            <button
              key={n.id}
              type="button"
              className={`tx-node wnode ${repeated ? "repeated" : ""} ${selected === n.id ? "sel" : ""}`}
              style={{
                left: `${50 + Math.cos(angle) * rx}%`,
                top: `${50 + Math.sin(angle) * ry}%`,
                animationDelay: `${(i % 8) * 0.3}s`,
              }}
              onClick={() => setSelected(selected === n.id ? null : n.id)}
              title={`${n.id} · ${n.kind} · touched in ${n.touches} transaction(s)`}
            >
              {n.id.slice(0, 4)}…
            </button>
          );
        })}
        {data !== null && others.length === 0 && (
          <p className="txnet-empty flat">{data.error ?? "Devnet returned no connected accounts."}</p>
        )}
      </div>
      <div className="wgraph-detail" role="status">
        {sel ? (
          <>
            <span className="mono">{sel.id}</span> · {sel.kind} · touched in {sel.touches}{" "}
            transaction(s).{" "}
            {sel.touches >= 3 ? (
              <span className="tag-est">estimated signal: repeated interaction — pattern only, not proof of anything</span>
            ) : (
              <span className="flat">No repeated-interaction pattern.</span>
            )}{" "}
            <a href={`https://explorer.solana.com/address/${sel.id}?cluster=devnet`} target="_blank" rel="noreferrer">
              Explorer ↗
            </a>
          </>
        ) : (
          <span className="flat">
            Center = SolScope anchor wallet on devnet. Nodes = real accounts its transactions
            touched. Orange = repeated interaction (estimated signal, never an accusation).
          </span>
        )}
      </div>
    </div>
  );
}
