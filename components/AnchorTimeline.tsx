import type React from "react";
import { explorerTxUrl } from "@/lib/solana";
import { shortHash, shortSig } from "@/lib/format";
import type { AnchorStatus } from "@/lib/snapshots";

/**
 * Vertical timeline of every anchor read from Solana devnet (newest first).
 * Only real anchors are shown — no placeholder days. Each entry links to the
 * transaction on Solana Explorer.
 */
export default function AnchorTimeline({
  statuses,
  runLabels,
}: {
  statuses: AnchorStatus[];
  runLabels: Map<string, string>;
}) {
  if (statuses.length === 0) {
    return <p className="flat">No anchors read from devnet yet.</p>;
  }
  return (
    <ol className="timeline" aria-label="Snapshot anchors on Solana devnet">
      {statuses.map(({ anchor: a, verified }, ti) => (
        <li key={a.signature} className="timeline-item" style={{ "--i": ti } as React.CSSProperties}>
          <span className={`timeline-dot ${verified ? "ok" : ""}`} aria-hidden="true" />
          <a
            className="timeline-card"
            href={explorerTxUrl(a.signature)}
            target="_blank"
            rel="noreferrer"
            title="Open this anchor transaction on Solana Explorer (devnet)"
          >
            <span className="timeline-head">
              <strong>{runLabels.get(a.signature) ?? a.date}</strong>
              {verified ? (
                <span className="pill">✓ verifiable</span>
              ) : (
                <span className="pill muted">hash only</span>
              )}
              <span className="timeline-block" aria-hidden="true">▦</span><span className="timeline-open">Explorer ↗</span>
            </span>
            <span className="timeline-meta mono">
              sha256 {shortHash(a.sha256)} · {a.tokens} tokens · slot{" "}
              {a.slot.toLocaleString()} · tx {shortSig(a.signature)}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}
