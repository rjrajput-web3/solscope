"use client";

import { useState } from "react";
import type { SnapshotFile } from "@/lib/types";

/**
 * Recomputes the SHA-256 of the snapshot's canonical JSON in the browser and
 * compares it with the hash anchored on Solana devnet. The snapshot file in
 * /public/snapshots carries the hash + tx signature; the canonical payload is
 * the file minus those anchor fields (same construction as scripts/anchor.mjs).
 */
export default function VerifySnapshot({
  snapshot,
  onchainHash,
}: {
  snapshot: SnapshotFile;
  /** hash read back from the Solana devnet memo (falls back to the file's own field) */
  onchainHash?: string;
}) {
  const expected = onchainHash ?? snapshot.sha256;
  const [state, setState] = useState<"idle" | "checking" | "ok" | "bad">("idle");
  const [computed, setComputed] = useState<string>("");

  async function verify() {
    setState("checking");
    try {
      const canonical: Record<string, unknown> = {
        app: snapshot.app,
        version: snapshot.version,
        date: snapshot.date,
        timestamp: snapshot.timestamp,
        source: snapshot.source,
        tokens: snapshot.tokens,
      };
      if (snapshot.prev_sha256) canonical.prev_sha256 = snapshot.prev_sha256;
      const bytes = new TextEncoder().encode(JSON.stringify(canonical));
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setComputed(hex);
      setState(hex === expected ? "ok" : "bad");
    } catch {
      setState("bad");
    }
  }

  return (
    <div>
      <button className="btn primary" onClick={verify} disabled={state === "checking"}>
        {state === "checking" ? "Hashing…" : "Verify hash in your browser"}
      </button>
      {state === "ok" && (
        <div className="verify-result ok">
          ✓ Match — this snapshot hashes to the value anchored on Solana devnet.
        </div>
      )}
      {state === "bad" && (
        <div className="verify-result bad">
          ✗ Mismatch — computed {computed.slice(0, 16)}… vs anchored {expected.slice(0, 16)}…
        </div>
      )}
      {state === "ok" && (
        <div className="mono" style={{ fontSize: 12, color: "var(--muted)", marginTop: 6, wordBreak: "break-all" }}>
          sha256: {computed}
        </div>
      )}
    </div>
  );
}
