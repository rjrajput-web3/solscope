import { Connection, PublicKey } from "@solana/web3.js";
import { ANCHOR_WALLET } from "@/lib/solana";

export const dynamic = "force-dynamic";

/**
 * Wallet relationship graph from real devnet data: the SolScope anchor
 * wallet's recent transactions and every account they touched.
 * "Repeated interaction" is an estimated signal only — it is not proof
 * of wrongdoing, and the UI labels it that way.
 */
let cache: { at: number; data: unknown } | null = null;

export async function GET() {
  if (cache && Date.now() - cache.at < 60000) {
    return Response.json(cache.data, { headers: { "cache-control": "no-store" } });
  }
  try {
    const conn = new Connection(process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com", "confirmed");
    const wallet = new PublicKey(ANCHOR_WALLET);
    const sigs = await conn.getSignaturesForAddress(wallet, { limit: 8 });
    const nodes = new Map<string, { id: string; kind: string; touches: number }>();
    const edges: { from: string; to: string; tx: string }[] = [];
    nodes.set(ANCHOR_WALLET, { id: ANCHOR_WALLET, kind: "anchor wallet", touches: sigs.length });
    const txs = await Promise.all(
      sigs.slice(0, 6).map((s) =>
        conn.getTransaction(s.signature, { maxSupportedTransactionVersion: 0 }).catch(() => null)
      )
    );
    for (let ti = 0; ti < txs.length; ti++) {
      const s = sigs[ti];
      const tx = txs[ti];
      const keys = tx?.transaction.message.staticAccountKeys ?? [];
      keys.forEach((k, i) => {
        const id = k.toBase58();
        if (id === ANCHOR_WALLET) return;
        const kind = i === 0 ? "fee payer" : "account / program";
        const prev = nodes.get(id);
        nodes.set(id, { id, kind, touches: (prev?.touches ?? 0) + 1 });
        edges.push({ from: ANCHOR_WALLET, to: id, tx: s.signature });
      });
    }
    const payload = {
        network: "devnet",
        center: ANCHOR_WALLET,
        nodes: [...nodes.values()].slice(0, 28),
        edges: edges.slice(0, 40),
        txCount: sigs.length,
        fetchedAt: new Date().toISOString(),
      };
    cache = { at: Date.now(), data: payload };
    return Response.json(payload, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json(
      { network: "devnet", center: ANCHOR_WALLET, nodes: [], edges: [], txCount: 0, error: "Devnet RPC unreachable right now — no graph data, nothing fabricated." },
      { headers: { "cache-control": "no-store" } }
    );
  }
}
