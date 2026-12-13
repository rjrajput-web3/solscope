import crypto from "node:crypto";
import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { getSolanaTokens } from "@/lib/coingecko";
import { getAnchors } from "@/lib/solana";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Daily blockchain proof, automated by Vercel Cron (free tier, see
 * vercel.json). Builds today's top-20 snapshot from live CoinGecko data,
 * hashes it (with the previous anchor's hash inside — hash chain) and
 * writes the hash to Solana devnet via the Memo program.
 * Idempotent: if today (UTC) is already anchored, exits without a tx.
 * The devnet keypair lives ONLY in the DEVNET_KEYPAIR_JSON Vercel env
 * var (sensitive) — never in code or the repo. Devnet only, no real funds.
 */
const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const today = new Date().toISOString().slice(0, 10);
  const anchors = await getAnchors(10);
  if (anchors.some((a) => a.date === today)) {
    return Response.json({ ok: true, skipped: `already anchored for ${today}` });
  }
  const keyJson = process.env.DEVNET_KEYPAIR_JSON;
  if (!keyJson) {
    return Response.json({ ok: false, error: "DEVNET_KEYPAIR_JSON env not set in Vercel" }, { status: 500 });
  }
  const tokens = (await getSolanaTokens(20)).slice(0, 20);
  if (tokens.length < 20) {
    return Response.json({ ok: false, error: `only ${tokens.length} tokens from CoinGecko; aborting` }, { status: 502 });
  }
  const prev = [...anchors].sort((a, b) => b.slot - a.slot)[0];
  const now = new Date();
  // v2: the full compact snapshot travels inside the memo itself, so the
  // anchor verifies straight from chain — no published file needed.
  // Canonical string: SOLSCOPE v2|date|timestamp|prevHash|SYM,price,mcap,chg;...
  const rows = tokens.map((c) =>
    [
      c.symbol.toUpperCase(),
      Number((c.current_price ?? 0).toPrecision(6)),
      Math.round(c.market_cap ?? 0),
      Math.round((c.price_change_percentage_24h || 0) * 100) / 100,
    ].join(",")
  );
  const canonical = `SOLSCOPE v2|${today}|${now.toISOString()}|${prev?.sha256 ?? ""}|${rows.join(";")}`;
  const hash = crypto.createHash("sha256").update(canonical).digest("hex");

  const kp = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(keyJson) as number[]));
  const conn = new Connection(process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com", "confirmed");
  const memo = `SOLSCOPE v2 | ${today} | sha256:${hash} | tokens:${tokens.length} | data:${canonical}`;
  const tx = new Transaction().add(
    new TransactionInstruction({
      keys: [{ pubkey: kp.publicKey, isSigner: true, isWritable: true }],
      programId: MEMO_PROGRAM_ID,
      data: Buffer.from(memo, "utf8"),
    })
  );
  const sig = await conn.sendTransaction(tx, [kp]);
  let slot = 0;
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const st = await conn.getSignatureStatus(sig, { searchTransactionHistory: true });
    if (st.value?.err) return Response.json({ ok: false, error: "tx failed", tx: sig }, { status: 502 });
    if (st.value?.confirmationStatus) { slot = st.value.slot; break; }
  }
  return Response.json({
    ok: true,
    date: today,
    sha256: hash,
    tx: sig,
    slot,
    explorer: `https://explorer.solana.com/tx/${sig}?cluster=devnet`,
    note: "Full compact snapshot is inside the memo data on devnet; re-hash it to verify.",
  });
}
