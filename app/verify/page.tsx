import Link from "next/link";
import { getAnchors, explorerTxUrl } from "@/lib/solana";
import { getAnchorStatuses, anchorRunLabels } from "@/lib/snapshots";
import HashVerifier, { type VerifierAnchor } from "@/components/HashVerifier";

export const revalidate = 300;

export const metadata = {
  title: "Verify a snapshot — SolScope",
  description:
    "Paste a SolScope snapshot JSON and recompute its SHA-256 in your browser, compared live against the hash anchored on Solana devnet.",
};

export default async function VerifyPage() {
  const anchors = await getAnchors(20);
  const statuses = await getAnchorStatuses(anchors);
  const labels = anchorRunLabels(statuses);
  const verifierAnchors: VerifierAnchor[] = statuses.map(({ anchor: a, snapshot }) => ({
    label: labels.get(a.signature) ?? a.date,
    date: a.date,
    sha256: a.sha256,
    signature: a.signature,
    explorerUrl: explorerTxUrl(a.signature),
    snapshotJson: snapshot ? JSON.stringify(snapshot, null, 2) : null,
  }));

  return (
    <>
      <section className="hero">
        <span className="eyebrow">Live verification · no trust required</span>
        <h1>
          Verify it <span className="grad">yourself</span>
        </h1>
        <p>
          Every day SolScope hashes the top-20 native Solana tokens into a SHA-256 fingerprint and
          writes it to Solana devnet. Paste a snapshot below — your browser recomputes the hash
          with Web Crypto and compares it with the value read back from the chain. Change one
          digit and watch it fail.
        </p>
      </section>

      <section className="section">
        <HashVerifier anchors={verifierAnchors} />
      </section>

      <section className="section">
        <div className="grid">
          <div className="card">
            <h3>Where the data comes from</h3>
            <p>
              The public JSON API returns every anchor with its hash and snapshot data:{" "}
              <a href="/api/anchors" style={{ color: "var(--accent2)" }}>
                /api/anchors
              </a>{" "}
              and{" "}
              <a href="/api/anchors/latest" style={{ color: "var(--accent2)" }}>
                /api/anchors/latest
              </a>
              . Paste the <span className="mono">snapshot</span> object from there into the box
              above.
            </p>
          </div>
          <div className="card">
            <h3>What is hashed, exactly</h3>
            <p>
              The canonical payload is{" "}
              <span className="mono">
                {"{ app, version, date, timestamp, source, tokens }"}
              </span>{" "}
              — the published file minus its anchor fields (sha256, tx, cluster, wallet). That is
              the same construction the anchor script uses, open in the repo.
            </p>
          </div>
          <div className="card">
            <h3>See every anchor</h3>
            <p>
              The <Link href="/proof" style={{ color: "var(--accent2)" }}>onchain proof page</Link>{" "}
              lists all anchors read live from devnet, each linked to Solana Explorer, with the
              full token table behind every hash.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
