"use client";

import { useMemo, useState } from "react";

export interface VerifierAnchor {
  label: string;
  date: string;
  sha256: string;
  signature: string;
  explorerUrl: string;
  /** Full published snapshot JSON for this anchor, when its data file exists. */
  snapshotJson: string | null;
}

type Result =
  | { kind: "idle" }
  | { kind: "error"; message: string }
  | { kind: "match"; computed: string }
  | { kind: "mismatch"; computed: string };

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Judge-facing live verifier: paste a snapshot JSON, the SHA-256 is computed
 * entirely in the browser (Web Crypto) and compared with the hash read back
 * from the Solana devnet memo. Accepts either the full published snapshot
 * file (canonical payload = app/version/date/timestamp/source/tokens) or the
 * canonical payload alone.
 */
export default function HashVerifier({ anchors }: { anchors: VerifierAnchor[] }) {
  const [selected, setSelected] = useState(0);
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [busy, setBusy] = useState(false);
  const anchor = anchors[selected];
  const latestWithData = useMemo(
    () => anchors.findIndex((a) => a.snapshotJson),
    [anchors]
  );

  function loadSnapshot(index: number) {
    const a = anchors[index];
    if (!a?.snapshotJson) return;
    setSelected(index);
    setText(a.snapshotJson);
    setResult({ kind: "idle" });
  }

  async function verify() {
    if (!anchor) return;
    const raw = text.trim();
    if (!raw) {
      setResult({
        kind: "error",
        message: "Paste a snapshot JSON first, or click “Load today's snapshot”.",
      });
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      setResult({
        kind: "error",
        message: `That is not valid JSON (${e instanceof Error ? e.message : "parse error"}). Paste the full snapshot JSON and try again.`,
      });
      return;
    }
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      setResult({
        kind: "error",
        message: "Expected a snapshot object with app, version, date, timestamp, source and tokens fields.",
      });
      return;
    }
    const obj = parsed as Record<string, unknown>;
    const required = ["app", "version", "date", "timestamp", "source", "tokens"];
    const missing = required.filter((k) => !(k in obj));
    if (missing.length > 0) {
      setResult({
        kind: "error",
        message: `Snapshot is missing field(s): ${missing.join(", ")}. The anchored payload is exactly { app, version, date, timestamp, source, tokens }.`,
      });
      return;
    }
    if (!Array.isArray(obj.tokens)) {
      setResult({ kind: "error", message: "Field “tokens” must be an array." });
      return;
    }
    setBusy(true);
    try {
      const canonical: Record<string, unknown> = {
        app: obj.app,
        version: obj.version,
        date: obj.date,
        timestamp: obj.timestamp,
        source: obj.source,
        tokens: obj.tokens,
      };
      if (typeof obj.prev_sha256 === "string") canonical.prev_sha256 = obj.prev_sha256;
      const computed = await sha256Hex(JSON.stringify(canonical));
      setResult(
        computed === anchor.sha256
          ? { kind: "match", computed }
          : { kind: "mismatch", computed }
      );
    } catch {
      setResult({
        kind: "error",
        message: "Web Crypto is unavailable in this browser context, so the hash could not be computed.",
      });
    } finally {
      setBusy(false);
    }
  }

  if (!anchor) {
    return <p className="flat">No anchors could be read from Solana devnet right now.</p>;
  }

  return (
    <div className="verifier">
      <div className="verifier-controls">
        <label className="verifier-label" htmlFor="anchor-select">
          Compare against on-chain anchor
        </label>
        <select
          id="anchor-select"
          className="verifier-select"
          value={selected}
          onChange={(e) => {
            setSelected(Number(e.target.value));
            setResult({ kind: "idle" });
          }}
        >
          {anchors.map((a, i) => (
            <option key={a.signature} value={i}>
              {a.label} · sha256 {a.sha256.slice(0, 12)}…
            </option>
          ))}
        </select>
        <div className="verifier-hash mono">
          on-chain sha256: {anchor.sha256}{" "}
          <a href={anchor.explorerUrl} target="_blank" rel="noreferrer">
            Explorer ↗
          </a>
        </div>
      </div>

      <label className="verifier-label" htmlFor="snapshot-json">
        Snapshot JSON
      </label>
      <textarea
        id="snapshot-json"
        className="verifier-textarea mono"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setResult({ kind: "idle" });
        }}
        placeholder='Paste the snapshot JSON here, e.g. { "app": "SolScope", "version": 1, "date": "2026-12-13", … }'
        rows={10}
        spellCheck={false}
      />

      <div className="verifier-actions">
        <button
          type="button"
          className="btn"
          disabled={latestWithData < 0}
          onClick={() => loadSnapshot(latestWithData)}
        >
          Load today&apos;s snapshot
        </button>
        {anchor.snapshotJson && selected !== latestWithData && (
          <button type="button" className="btn" onClick={() => loadSnapshot(selected)}>
            Load this anchor&apos;s snapshot
          </button>
        )}
        <button type="button" className="btn primary big" onClick={verify} disabled={busy}>
          {busy ? "Hashing…" : "Compute SHA-256 & compare"}
        </button>
      </div>
      <p className="verifier-note">
        Try it: load today&apos;s snapshot and verify — then change one price digit and verify
        again. The hash is computed in your browser with Web Crypto; nothing is sent anywhere.
      </p>

      {result.kind === "match" && (
        <div className="verifier-result match" role="status">
          <strong>✓ Matches on-chain hash</strong>
          <span className="mono">{result.computed}</span>
          <span>
            This exact data is what was anchored on Solana devnet for {anchor.label}.
          </span>
        </div>
      )}
      {result.kind === "mismatch" && (
        <div className="verifier-result mismatch" role="status">
          <strong>✗ Mismatch</strong>
          <span className="mono">computed {result.computed}</span>
          <span className="mono">on-chain {anchor.sha256}</span>
          <span>
            This data is not the snapshot anchored for {anchor.label}. Even one changed digit
            changes the hash.
          </span>
        </div>
      )}
      {result.kind === "error" && (
        <div className="verifier-result error" role="alert">
          <strong>Could not verify</strong>
          <span>{result.message}</span>
        </div>
      )}
    </div>
  );
}
