import Link from "next/link";

export const metadata = {
  title: "Mainnet plan — SolScope",
  description:
    "How SolScope anchors move from Solana devnet to mainnet, what a daily memo transaction costs, and what changes.",
};

export default function MainnetPage() {
  return (
    <>
      <section className="hero">
        <span className="eyebrow">Mainnet plan · honest numbers</span>
        <h1>
          Devnet today, <span className="grad">mainnet next</span>
        </h1>
        <p>
          Anchoring already works end to end on Solana devnet. Moving to mainnet is a small,
          priced change — not a rewrite. Here is exactly what it costs and what changes.
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>What a daily anchor costs</h2>
          <span className="hint">measured, not estimated</span>
        </div>
        <div className="grid">
          <div className="card">
            <h3>5,000 lamports per anchor</h3>
            <p>
              The actual fee paid by the 2026-12-13 anchor transaction was 5,000 lamports — the
              Solana base fee for one signature. A Memo transaction creates no accounts, so there
              is no rent. That is <strong>0.000005 SOL per day</strong>.
            </p>
          </div>
          <div className="card">
            <h3>About $0.0003 a day</h3>
            <p>
              At SOL = $57.62 (the price shown on this site on 2026-12-13), one anchor costs
              0.000005 × $57.62 ≈ <strong>$0.00029</strong>. A full year of daily anchors is about{" "}
              <strong>$0.11</strong>. Even at SOL = $500 it would be $0.0025 a day, under $1 a
              year.
            </p>
          </div>
          <div className="card">
            <h3>Priority fees are optional</h3>
            <p>
              During congestion a small priority fee helps landing. Capping it at 0.0001 SOL per
              anchor (20× the base fee) still keeps the worst case near $0.006 a day at today&apos;s
              SOL price. The anchor is not time-critical to the second, so retries are cheap.
            </p>
          </div>
          <div className="card">
            <h3>A tiny hot wallet is enough</h3>
            <p>
              0.01 SOL in the anchor wallet covers roughly 2,000 daily anchors at base fee — over
              five years. The wallet never needs to hold meaningful funds, which keeps the risk of
              a leaked key near zero.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>What changes, step by step</h2>
        </div>
        <ol className="plan-list">
          <li>
            <strong>Automate first.</strong> Put <span className="mono">scripts/anchor.mjs</span>{" "}
            on a daily cron (GitHub Actions or Vercel Cron) so anchors happen every day without a
            human. Devnet history already proves the script; automation is the real prerequisite.
          </li>
          <li>
            <strong>New mainnet anchor wallet.</strong> Generate a fresh keypair, fund it with
            ~0.01–0.05 SOL, store the secret in the host&apos;s secret store — never in the repo.
            The devnet wallet stays as-is for history.
          </li>
          <li>
            <strong>Point the script at mainnet.</strong> RPC endpoint and explorer cluster become
            configuration (<span className="mono">SOLANA_RPC_URL</span>, cluster label in the
            snapshot file). The memo format, canonical JSON and SHA-256 stay identical, so old and
            new anchors verify with the same code.
          </li>
          <li>
            <strong>Dual-anchor during transition.</strong> For the first weeks, anchor to both
            devnet and mainnet and label each clearly in the timeline and API, so there is no gap
            or ambiguity about which chain a hash lives on.
          </li>
          <li>
            <strong>Read path follows.</strong> The proof page, timeline, verifier and{" "}
            <Link href="/api/anchors" style={{ color: "var(--accent2)" }}>
              /api/anchors
            </Link>{" "}
            read from the configured cluster; the UI badge changes from “devnet” to “mainnet” only
            when mainnet anchors actually exist.
          </li>
          <li>
            <strong>Monitor.</strong> Alert if a daily anchor misses or the wallet balance drops
            below ~0.002 SOL. A missed day is shown as a gap in the timeline, never backfilled
            silently — backdating would destroy the point of anchoring.
          </li>
        </ol>
      </section>

      <section className="section">
        <div className="card">
          <h3>Why not mainnet already?</h3>
          <p>
            Devnet proved the full loop — snapshot, hash, memo, read-back, browser verification —
            at zero cost and zero risk. The honest remaining work is automation and key handling,
            not the anchoring itself. Until daily anchoring runs unattended, claiming “daily
            mainnet anchors” would be a promise the system cannot yet keep. See the{" "}
            <Link href="/threat-model" style={{ color: "var(--accent2)" }}>
              threat model
            </Link>{" "}
            for what anchoring does and does not prove on either network.
          </p>
        </div>
      </section>
    </>
  );
}
