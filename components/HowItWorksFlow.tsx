import type React from "react";
const STEPS = [
  {
    n: "1",
    title: "Data",
    body: "CoinGecko API: Solana-ecosystem tokens with live price, market cap, volume and sparklines.",
  },
  {
    n: "2",
    title: "Filter",
    body: "Stablecoins, wrapped assets, SOL derivatives and multi-chain majors are removed. Native projects only.",
  },
  {
    n: "3",
    title: "Rank",
    body: "The long tail is ranked by market cap. The full top 50 shows live on the radar.",
  },
  {
    n: "4",
    title: "Hash",
    body: "Each day the top 20 becomes a canonical JSON snapshot, hashed with SHA-256.",
  },
  {
    n: "5",
    title: "Anchor",
    body: "The hash is written to Solana devnet in a Memo transaction anyone can read back and verify.",
  },
];

/** Animated 5-step pipeline. Pure CSS animation; respects prefers-reduced-motion. */
export default function HowItWorksFlow() {
  return (
    <ol className="flow flow-3d" aria-label="How SolScope works, in five steps">
      {STEPS.map((s, i) => (
        <li key={s.n} className="flow-step" style={{ animationDelay: `${i * 0.55}s`, "--i": i } as React.CSSProperties}>
          <span className="flow-num" aria-hidden="true">
            {s.n}
          </span>
          <h3>{s.title}</h3>
          <p>{s.body}</p>
          {i < STEPS.length - 1 && (
            <span className="flow-arrow" aria-hidden="true">
              →
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
