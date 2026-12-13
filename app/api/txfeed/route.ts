import { Connection, PublicKey } from "@solana/web3.js";

export const dynamic = "force-dynamic";

/**
 * Real recent Solana transactions from the free public RPC.
 * Tries mainnet first, falls back to devnet, and always labels which
 * network the signatures came from. No fabricated transactions: if both
 * RPCs fail, the response says so honestly.
 */
async function recentTxs(url: string, network: string) {
  const conn = new Connection(url, "confirmed");
  // Real recent transactions touching the System Program (present in most
  // transfers). Lighter and more reliable on the free RPC than getBlock.
  const system = new PublicKey("11111111111111111111111111111111");
  const sigs = await conn.getSignaturesForAddress(system, { limit: 24 });
  const signatures = sigs.filter((s) => !s.err).map((s) => s.signature);
  const slot = sigs[0]?.slot ?? (await conn.getSlot());
  if (signatures.length === 0) throw new Error("empty block");
  return { network, slot, signatures, fetchedAt: new Date().toISOString() };
}

let cache: { at: number; data: unknown } | null = null;

export async function GET() {
  if (cache && Date.now() - cache.at < 15000) {
    return Response.json(cache.data, { headers: { "cache-control": "no-store" } });
  }
  try {
    const data = await recentTxs(
      process.env.SOLANA_MAINNET_RPC_URL || "https://api.mainnet-beta.solana.com",
      "mainnet-beta"
    );
    cache = { at: Date.now(), data };
    return Response.json(data, { headers: { "cache-control": "no-store" } });
  } catch {
    try {
      const data = await recentTxs(
        process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com",
        "devnet"
      );
      cache = { at: Date.now(), data };
      return Response.json(data, { headers: { "cache-control": "no-store" } });
    } catch {
      return Response.json(
        { network: null, slot: null, signatures: [], fetchedAt: new Date().toISOString(), error: "Solana RPC unreachable right now" },
        { status: 200, headers: { "cache-control": "no-store" } }
      );
    }
  }
}
