import Link from "next/link";

export const metadata = {
  title: "Threat model — SolScope",
  description:
    "Honest threat model for SolScope snapshot anchoring: what the onchain hash proves, what it does not, and which attacks remain possible.",
};

const PROVES = [
  [
    "The data existed by anchor time",
    "The hash was written in a specific devnet slot. The snapshot behind it must have existed before that slot — it cannot have been invented afterwards to fit a later story.",
  ],
  [
    "The data was not edited after anchoring",
    "SHA-256 is collision-resistant for practical purposes. Change one price digit and the recomputed hash no longer matches the chain — try it on the verify page.",
  ],
  [
    "Ordering between days",
    "Slots and block times order anchors relative to each other, so a later snapshot cannot pretend to be an earlier one.",
  ],
  [
    "Anyone can check, without trusting SolScope",
    "The memo, the snapshot JSON and the filter code are all public. Verification runs in your browser or from the CLI; our server is not part of the trust path.",
  ],
];

const NOT_PROVES = [
  [
    "That CoinGecko's numbers were true",
    "Anchoring proves we published these numbers at that time, not that the prices or market caps were accurate. If CoinGecko was wrong or manipulated upstream, the snapshot faithfully anchors wrong data.",
  ],
  [
    "That the snapshot is complete or unbiased",
    "The filter decides what counts as a native Solana token. A biased or buggy filter produces a biased top 20 — the rules are public and explainable, but anchoring cannot prove the rules are fair.",
  ],
  [
    "That the operator did not cherry-pick the moment",
    "Whoever runs the anchor script chooses when in the day to snapshot. Anchoring prevents backdating, not favourable timing within the day.",
  ],
  [
    "That the data will stay available",
    "Only the hash is onchain; the snapshot JSON lives on this site and in the GitHub repo. If both disappeared, the hash would prove something existed but not what it said. Hash-only early anchors already show this failure mode, and they are labelled as such.",
  ],
  [
    "Devnet permanence",
    "Devnet is a test network: it can be reset, and its history is not guaranteed forever. That is the strongest argument for the mainnet move — mainnet history is the durable record.",
  ],
];

const ATTACKS = [
  [
    "Anchor wallet key leaks",
    "An attacker could publish fake future anchors from the real wallet. Past anchors stay valid. Mitigation: the wallet holds almost nothing, its address is public, and a new wallet can be announced in the repo; anchors from the old wallet after a announced rotation date would be ignored.",
  ],
  [
    "Fake snapshot, real hash mismatch",
    "Anyone can publish a lookalike JSON. It simply will not hash to the onchain value — this is exactly what the verifier catches.",
  ],
  [
    "Site serves altered data",
    "If this site were compromised and served edited snapshots, verification against the chain would fail loudly instead of silently. The chain is the reference, not the website.",
  ],
  [
    "RPC lies about the memo",
    "A malicious RPC endpoint could return a fake memo. Mitigation: check the transaction on Solana Explorer or any independent RPC — the CLI does its own RPC read, and the tx signature is public.",
  ],
  [
    "Upstream data manipulation",
    "Wash trading or a manipulated CoinGecko listing could push a token into the top 20. The volume floor and filter raise the cost, but market-data integrity is out of scope for anchoring.",
  ],
];

function Rows({ items }: { items: string[][] }) {
  return (
    <div className="excluded-list">
      {items.map(([title, body]) => (
        <div className="threat-row" key={title}>
          <strong>{title}</strong>
          <p>{body}</p>
        </div>
      ))}
    </div>
  );
}

export default function ThreatModelPage() {
  return (
    <>
      <section className="hero">
        <span className="eyebrow">Honest threat model</span>
        <h1>
          What anchoring <span className="grad">does and does not prove</span>
        </h1>
        <p>
          A hash on a blockchain is a narrow, strong guarantee — not magic truth. This page states
          the guarantee precisely, including the parts that make SolScope look weaker, because a
          verification tool that overclaims is worth nothing.
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>What it proves</h2>
        </div>
        <Rows items={PROVES} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>What it does not prove</h2>
        </div>
        <Rows items={NOT_PROVES} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Attacks that remain possible</h2>
        </div>
        <Rows items={ATTACKS} />
      </section>

      <section className="section">
        <p>
          <Link href="/verify" className="btn primary">
            Verify a snapshot yourself →
          </Link>{" "}
          <Link href="/mainnet" className="btn">
            Mainnet plan
          </Link>
        </p>
      </section>
    </>
  );
}
