import { getAnchors, explorerTxUrl, explorerAddressUrl, ANCHOR_WALLET } from "@/lib/solana";
import { getAnchorStatuses, anchorRunLabels } from "@/lib/snapshots";
import { fmtPrice, fmtUsd, fmtPct, pctClass, shortHash, shortSig, fmtUtc } from "@/lib/format";
import VerifySnapshot from "@/components/VerifySnapshot";
import CopyButton from "@/components/CopyButton";
import TokenIcon from "@/components/TokenIcon";
import HashVerifier, { type VerifierAnchor } from "@/components/HashVerifier";
import AnchorTimeline from "@/components/AnchorTimeline";
import { AnchorBeam } from "@/components/SceneFx";

export const revalidate = 300;

export default async function ProofPage() {
  const anchors = await getAnchors(20);
  const statuses = await getAnchorStatuses(anchors);
  const verifiable = statuses.filter((s) => s.verified).length;
  const runLabels = anchorRunLabels(statuses);
  const verifierAnchors: VerifierAnchor[] = statuses.map(({ anchor: a, snapshot }) => ({
    label: runLabels.get(a.signature) ?? a.date,
    date: a.date,
    sha256: a.sha256,
    signature: a.signature,
    explorerUrl: explorerTxUrl(a.signature),
    snapshotJson: snapshot ? JSON.stringify(snapshot, null, 2) : null,
  }));

  return (
    <>
      <section className="hero">
        <h1>
          Onchain proof, <span className="grad">verifiable by anyone</span>
        </h1>
        <p>
          Every day SolScope takes the top 20 native Solana tokens by market cap from the CoinGecko
          API, hashes the snapshot with SHA-256, and writes that hash to Solana devnet in a Memo
          transaction. The full snapshot data is published here — recompute the hash in your
          browser and compare it with what is onchain. No trust required.
        </p>
        <p style={{ marginTop: 10 }}>
          Anchor wallet:{" "}
          <a
            className="mono"
            href={explorerAddressUrl(ANCHOR_WALLET)}
            target="_blank"
            rel="noreferrer"
            style={{ color: "var(--accent2)", fontSize: 13.5 }}
          >
            {ANCHOR_WALLET}
          </a>{" "}
          (Solana devnet)
        </p>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Verify it yourself</h2>
          <span className="hint">paste a snapshot, recompute SHA-256 in your browser, compare with the chain</span>
        </div>
        <HashVerifier anchors={verifierAnchors} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Anchor timeline</h2>
          <span className="hint">every anchor read from devnet, newest first — click to open on Solana Explorer</span>
        </div>
        {statuses[0] && (
          <AnchorBeam date={statuses[0].anchor.date} hashShort={shortHash(statuses[0].anchor.sha256)} slot={statuses[0].anchor.slot} />
        )}
        <AnchorTimeline statuses={statuses} runLabels={runLabels} />
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Anchors read live from devnet</h2>
          <span className="hint">
            {anchors.length} anchors found onchain · {verifiable} with published data that re-hashes to the onchain value.
            Multiple runs on one date are separate filter iterations, labelled by run and time.
          </span>
        </div>
        {anchors.length === 0 ? (
          <p className="flat">No anchors could be read from devnet right now.</p>
        ) : (
          statuses.map(({ anchor: a, snapshot: snap, verified }, idx) => {
            return (
              <div key={a.signature} style={{ marginBottom: 18 }}>
                <div className="anchor-row">
                  <span className="date">{runLabels.get(a.signature) ?? a.date}</span>
                  <span className="pill">{a.tokens} tokens</span>
                  <span className="hash mono">sha256 {shortHash(a.sha256)}</span>
                  <CopyButton text={a.sha256} label="Copy hash" />
                  <span className="pill purple">slot {a.slot.toLocaleString()}</span>
                  <span className="hash mono">tx {shortSig(a.signature)}</span>
                  {verified ? (
                    <span className="pill">✓ verifiable</span>
                  ) : (
                    <span className="pill muted">hash only</span>
                  )}
                  <a
                    className="btn"
                    href={explorerTxUrl(a.signature)}
                    target="_blank"
                    rel="noreferrer"
                    style={{ marginLeft: "auto" }}
                  >
                    Explorer ↗
                  </a>
                </div>
                {snap ? (
                  <details className="verify-box" open={idx === 0}>
                    <summary style={{ cursor: "pointer", fontWeight: 700, marginBottom: 12 }}>
                      Snapshot data · {snap.tokens.length} tokens · taken {fmtUtc(snap.timestamp)}
                    </summary>
                    <div className="table-card" style={{ marginBottom: 14 }}>
                      <table className="tokens">
                        <thead>
                          <tr>
                            <th className="rank">#</th>
                            <th>Token</th>
                            <th>Price (USD)</th>
                            <th>Market cap</th>
                            <th>24h</th>
                          </tr>
                        </thead>
                        <tbody>
                          {snap.tokens.map((t, i) => (
                            <tr key={t.symbol}>
                              <td className="rank">{i + 1}</td>
                              <td>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                                  <TokenIcon symbol={t.symbol} size={34} />
                                  <span className="sym" style={{ fontWeight: 800 }}>{t.symbol}</span>
                                </span>{" "}
                                <span className="nm" style={{ color: "var(--muted)" }}>
                                  {t.name}
                                </span>
                              </td>
                              <td className="mono">{fmtPrice(t.price_usd)}</td>
                              <td className="mono">{fmtUsd(t.market_cap_usd)}</td>
                              <td className={pctClass(t.change_24h_pct)}>
                                {fmtPct(t.change_24h_pct)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 10 }}>
                      Snapshot taken {snap.timestamp} · source: {snap.source}
                    </div>
                    <VerifySnapshot snapshot={snap} onchainHash={a.sha256} />
                  </details>
                ) : (
                  <p className="flat" style={{ fontSize: 13.5, margin: "6px 4px 0" }}>
                    Hash-only anchor: this early test snapshot was written onchain but its data file
                    was not kept, so it cannot be re-hashed. The latest anchors publish their data.
                  </p>
                )}
              </div>
            );
          })
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>How verification works</h2>
        </div>
        <div className="grid">
          <div className="card">
            <h3>1 · Snapshot</h3>
            <p>
              The anchor script pulls the top 20 native Solana tokens from CoinGecko
              (/coins/markets, solana-ecosystem category) and builds a canonical JSON snapshot.
            </p>
          </div>
          <div className="card">
            <h3>2 · Hash &amp; anchor</h3>
            <p>
              SHA-256 of that JSON is written to Solana devnet as a Memo transaction from the
              anchor wallet. The transaction is public and immutable.
            </p>
          </div>
          <div className="card">
            <h3>3 · Verify</h3>
            <p>
              This page reads the anchors back from devnet RPC. Click “Verify” to recompute the
              hash from the published snapshot in your browser — if it matches, the data is
              exactly what was anchored.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
