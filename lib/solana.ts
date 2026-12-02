import { Connection, PublicKey } from "@solana/web3.js";
import type { AnchorRecord } from "./types";

/** Devnet wallet that anchors SolScope daily snapshots (public address only). */
export const ANCHOR_WALLET = "HHH5rUzh5L1ZxsXE2HKL2iQzto9dxQKr8mg1XVCDrfvf";

const DEVNET_RPC = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com";
const MAINNET_RPC = process.env.SOLANA_MAINNET_RPC_URL || "https://api.mainnet-beta.solana.com";

function devnet(): Connection {
  return new Connection(DEVNET_RPC, "confirmed");
}

/**
 * Read SolScope snapshot anchors straight from Solana devnet.
 * Each anchor is a Memo-program transaction whose memo looks like:
 * "SOLSCOPE v1 | 2026-12-02 | sha256:<hex> | tokens:20"
 */
export async function getAnchors(limit = 20): Promise<AnchorRecord[]> {
  try {
    const conn = devnet();
    const wallet = new PublicKey(ANCHOR_WALLET);
    const sigs = await conn.getSignaturesForAddress(wallet, { limit });
    const records: AnchorRecord[] = [];
    for (const s of sigs) {
      if (s.err) continue;
      const tx = await conn.getTransaction(s.signature, {
        maxSupportedTransactionVersion: 0,
      });
      const memoLine = (tx?.meta?.logMessages ?? []).find((l) =>
        l.includes("SOLSCOPE v1")
      );
      if (!memoLine) continue;
      const m = memoLine.match(
        /SOLSCOPE v1 \| (\d{4}-\d{2}-\d{2}) \| sha256:([0-9a-f]{64}) \| tokens:(\d+)/
      );
      if (!m) continue;
      records.push({
        signature: s.signature,
        slot: s.slot,
        date: m[1],
        sha256: m[2],
        tokens: Number(m[3]),
        blockTime: s.blockTime ?? null,
      });
    }
    return records;
  } catch {
    return [];
  }
}

/** Current devnet slot (shown in the network strip). */
export async function getDevnetSlot(): Promise<number | null> {
  try {
    return await devnet().getSlot();
  } catch {
    return null;
  }
}

/** Mainnet-beta slot + health (shown in the network strip). */
export async function getMainnetStats(): Promise<{
  slot: number;
  healthy: boolean;
} | null> {
  try {
    const conn = new Connection(MAINNET_RPC, "confirmed");
    const slot = await conn.getSlot();
    const healthRes = await fetch(MAINNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getHealth" }),
    });
    const healthJson = (await healthRes.json()) as { result?: string };
    return { slot, healthy: healthJson.result === "ok" };
  } catch {
    return null;
  }
}

export function explorerTxUrl(sig: string): string {
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`;
}

export function explorerAddressUrl(addr: string): string {
  return `https://explorer.solana.com/address/${addr}?cluster=devnet`;
}
