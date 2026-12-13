import { getAnchors, explorerTxUrl, ANCHOR_WALLET } from "./solana";
import { getAnchorStatuses, anchorRunLabels, snapshotHash } from "./snapshots";

/**
 * Public JSON payload for every devnet anchor: the on-chain hash joined with
 * its published snapshot data (when the data file was kept), plus whether
 * re-hashing that data reproduces the on-chain value.
 */
export async function anchorPayload(limit = 20) {
  const anchors = await getAnchors(limit);
  const statuses = await getAnchorStatuses(anchors);
  const labels = anchorRunLabels(statuses);
  return {
    app: "SolScope",
    cluster: "devnet",
    anchor_wallet: ANCHOR_WALLET,
    count: statuses.length,
    anchors: statuses.map(({ anchor: a, snapshot, verified }) => ({
      label: labels.get(a.signature) ?? a.date,
      date: a.date,
      sha256: a.sha256,
      tokens: a.tokens,
      slot: a.slot,
      tx: a.signature,
      explorer_url: explorerTxUrl(a.signature),
      verified,
      snapshot: snapshot
        ? {
            app: snapshot.app,
            version: snapshot.version,
            date: snapshot.date,
            timestamp: snapshot.timestamp,
            source: snapshot.source,
            tokens: snapshot.tokens,
            prev_sha256: snapshot.prev_sha256 ?? null,
            recomputed_sha256: snapshotHash(snapshot),
          }
        : null,
    })),
  };
}
