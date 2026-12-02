import fs from "node:fs/promises";
import path from "node:path";
import { getAnchors, explorerTxUrl, explorerAddressUrl, ANCHOR_WALLET } from "@/lib/solana";
import { fmtPrice, fmtUsd, fmtPct, pctClass, shortHash, shortSig } from "@/lib/format";
import type { SnapshotFile } from "@/lib/types";
import VerifySnapshot from "@/components/VerifySnapshot";

export const revalidate = 300;

async function loadSnapshots(): Promise<SnapshotFile[]> {
  try {
    const dir = path.join(process.cwd(), "public", "snapshots");
    const files = (await fs.readdir(dir)).filter(
      (f) => f.endsWith(".json") && f !== "index.json"
    );
    const snaps: SnapshotFile[] = [];
    for (const f of files) {
      const raw = await fs.readFile(path.join(dir, f), "utf8");
      snaps.push(JSON.parse(raw) as SnapshotFile);
    }
    return snaps.sort((a, b) => b.date.localeCompare(a.date));
  } catch {
    return [];
  }
}

export default async function ProofPage() {
  const [anchors, snapshots] = await Promise.all([getAnchors(20), loadSnapshots()]);
  const byTx = new Map(snapshots.map((s) => [s.tx, s]));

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
          <h2>Anchors read live from devnet</h2>
          <span className="hint">{anchors.length} snapshot anchor(s) found onchain</span>
        </div>
        {anchors.length === 0 ? (
          <p className="flat">No anchors could be read from devnet right now.</p>
        ) : (
          anchors.map((a) => {
            const snap = byTx.get(a.signature);
            return (
              <div key={a.signature} style={{ marginBottom: 18 }}>
                <div className="anchor-row">
                  <span className="date">{a.date}</span>
                  <span className="pill">{a.tokens} tokens</span>
                  <span className="hash mono">sha256 {shortHash(a.sha256)}</span>
                  <span className="pill purple">slot {a.slot.toLocaleString()}</span>
                  <span className="hash mono">tx {shortSig(a.signature)}</span>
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
                  <div className="verify-box">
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
                                <span className="sym" style={{ fontWeight: 800 }}>
                                  {t.symbol}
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
                    <VerifySnapshot snapshot={snap} />
                  </div>
                ) : (
                  <p className="flat" style={{ fontSize: 13.5 }}>
                    Snapshot data file for this anchor is not published yet.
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
