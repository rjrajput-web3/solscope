import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { SnapshotFile, AnchorRecord } from "./types";

/** Published snapshot files (public/snapshots/*.json), newest first. */
export async function loadSnapshots(): Promise<SnapshotFile[]> {
  try {
    const dir = path.join(process.cwd(), "public", "snapshots");
    const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json") && f !== "index.json");
    const snaps: SnapshotFile[] = [];
    for (const f of files) {
      snaps.push(JSON.parse(await fs.readFile(path.join(dir, f), "utf8")) as SnapshotFile);
    }
    return snaps.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  } catch {
    return [];
  }
}

/** Same canonical payload + SHA-256 as scripts/anchor.mjs and the in-browser verifier. */
export function snapshotHash(s: SnapshotFile): string {
  const canonical: Record<string, unknown> = {
    app: s.app,
    version: s.version,
    date: s.date,
    timestamp: s.timestamp,
    source: s.source,
    tokens: s.tokens,
  };
  // Hash chain: snapshots anchored after 2026-12-13 carry the previous
  // anchor's hash inside the hashed payload, so days cannot be reordered
  // or silently dropped. Older snapshots have no prev field and hash as before.
  if (s.prev_sha256) canonical.prev_sha256 = s.prev_sha256;
  return crypto.createHash("sha256").update(JSON.stringify(canonical)).digest("hex");
}

export interface AnchorStatus {
  anchor: AnchorRecord;
  snapshot: SnapshotFile | null;
  /** snapshot file exists AND its hash equals the hash written onchain */
  verified: boolean;
}

/** Joins onchain anchors with published snapshot files and checks each hash. */
export async function getAnchorStatuses(anchors: AnchorRecord[]): Promise<AnchorStatus[]> {
  const snaps = await loadSnapshots();
  const byTx = new Map(snaps.map((s) => [s.tx, s]));
  const byHash = new Map(snaps.map((s) => [s.sha256, s]));
  return anchors.map((anchor) => {
    const snapshot = byTx.get(anchor.signature) ?? byHash.get(anchor.sha256) ?? null;
    // v2 cron anchors carry the full compact snapshot in the memo data
    // itself, so they verify straight from chain with no published file.
    const memoVerified = !!anchor.memoData &&
      crypto.createHash("sha256").update(anchor.memoData).digest("hex") === anchor.sha256;
    const verified = memoVerified || (!!snapshot && snapshotHash(snapshot) === anchor.sha256);
    return { anchor, snapshot, verified };
  });
}

/**
 * Human label per anchor, e.g. "run 2 of 4 on 2026-12-02 · 08:44 UTC".
 * Several anchors can share one date (early filter iterations on 2026-12-02);
 * the run number + time make clear they are separate runs, not duplicates.
 */
export function anchorRunLabels(statuses: AnchorStatus[]): Map<string, string> {
  const timeOf = (s: AnchorStatus): number =>
    s.snapshot ? Date.parse(s.snapshot.timestamp) : (s.anchor.blockTime ?? 0) * 1000;
  const byDate = new Map<string, AnchorStatus[]>();
  for (const s of statuses) {
    const list = byDate.get(s.anchor.date) ?? [];
    list.push(s);
    byDate.set(s.anchor.date, list);
  }
  const labels = new Map<string, string>();
  for (const [date, list] of byDate) {
    const sorted = [...list].sort((a, b) => timeOf(a) - timeOf(b) || a.anchor.slot - b.anchor.slot);
    sorted.forEach((s, i) => {
      const t = timeOf(s);
      const time = t
        ? ` · ${new Date(t).toISOString().slice(11, 16)} UTC`
        : "";
      labels.set(
        s.anchor.signature,
        sorted.length > 1 ? `run ${i + 1} of ${sorted.length} on ${date}${time}` : `${date}${time}`
      );
    });
  }
  return labels;
}
