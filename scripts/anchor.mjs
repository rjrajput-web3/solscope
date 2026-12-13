import { Connection, Keypair, Transaction, TransactionInstruction, PublicKey } from '@solana/web3.js';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { isLongTailSolana } from '../lib/filter.mjs';

/**
 * Daily snapshot anchor. Run by GitHub Actions cron (.github/workflows/
 * daily-anchor.yml) and manually. Idempotent: if today is already anchored
 * it exits 0 without a second transaction (FORCE=1 overrides).
 * DRY_RUN=1 builds + hashes the snapshot and prints it, sending nothing.
 * Keypair: DEVNET_KEYPAIR_JSON env (CI secret) or DEVNET_KEYPAIR file path.
 */
const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
const ROOT = process.env.HOME + '/workspace/long-tail';
const SNAP_DIR = process.env.SNAP_DIR || new URL('../public/snapshots', import.meta.url).pathname;
const DRY_RUN = process.env.DRY_RUN === '1';
const today = new Date().toISOString().slice(0, 10);

let index = [];
try { index = JSON.parse(fs.readFileSync(path.join(SNAP_DIR, 'index.json'), 'utf8')); } catch {}
if (!DRY_RUN && process.env.FORCE !== '1' && index.some((e) => e.date === today)) {
  console.log(`already anchored for ${today}; nothing to do`);
  process.exit(0);
}
// Hash chain: previous anchor's hash goes inside the hashed payload.
const prev = [...index].sort((a, b) => (b.slot ?? 0) - (a.slot ?? 0))[0];

const CG_PRO = process.env.COINGECKO_PRO === '1';
const CG_BASE = process.env.COINGECKO_BASE_URL || (CG_PRO ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3');
const cgHeaders = { accept: 'application/json' };
if (process.env.COINGECKO_API_KEY) cgHeaders[CG_PRO ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key'] = process.env.COINGECKO_API_KEY;
const res = await fetch(`${CG_BASE}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=250&page=1&sparkline=false&price_change_percentage=24h,7d`, { headers: cgHeaders });
if (!res.ok) { console.error('CoinGecko HTTP', res.status); process.exit(1); }
const coins = await res.json();
const native = coins.filter(isLongTailSolana).slice(0, 20);
if (native.length < 20) { console.error('only', native.length, 'tokens passed the filter; aborting'); process.exit(1); }

const now = new Date();
const snapshot = {
  app: 'SolScope', version: 1,
  date: now.toISOString().slice(0, 10),
  timestamp: now.toISOString(),
  source: 'CoinGecko API /coins/markets?category=solana-ecosystem',
  tokens: native.map(c => ({
    symbol: c.symbol.toUpperCase(), name: c.name,
    price_usd: c.current_price, market_cap_usd: Math.round(c.market_cap),
    change_24h_pct: Math.round((c.price_change_percentage_24h || 0) * 100) / 100,
  })),
};
if (prev?.sha256) snapshot.prev_sha256 = prev.sha256;
const hash = crypto.createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
console.log('snapshot', snapshot.date, 'tokens', snapshot.tokens.length, 'sha256', hash, 'prev', prev?.sha256 ?? 'none');
if (DRY_RUN) {
  console.log('DRY_RUN: no transaction sent, no files written');
  console.log(JSON.stringify(snapshot, null, 2));
  process.exit(0);
}

const secret = process.env.DEVNET_KEYPAIR_JSON
  ? JSON.parse(process.env.DEVNET_KEYPAIR_JSON)
  : JSON.parse(fs.readFileSync(process.env.DEVNET_KEYPAIR || path.join(ROOT, '.secrets/devnet-anchor.json'), 'utf8'));
const kp = Keypair.fromSecretKey(Uint8Array.from(secret));
const conn = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'confirmed');

const memo = `SOLSCOPE v1 | ${snapshot.date} | sha256:${hash} | tokens:${snapshot.tokens.length}`;
const tx = new Transaction().add(new TransactionInstruction({
  keys: [{ pubkey: kp.publicKey, isSigner: true, isWritable: true }],
  programId: MEMO_PROGRAM_ID, data: Buffer.from(memo, 'utf8'),
}));
const sig = await conn.sendTransaction(tx, [kp]);
console.log('tx', sig);
let ok = false;
let slot = 0;
for (let i = 0; i < 40; i++) {
  await new Promise(r => setTimeout(r, 3000));
  const st = await conn.getSignatureStatus(sig, { searchTransactionHistory: true });
  if (st.value?.err) { console.error('tx error', JSON.stringify(st.value.err)); process.exit(1); }
  if (st.value?.confirmationStatus) { ok = true; slot = st.value.slot; console.log('status', st.value.confirmationStatus, 'slot', st.value.slot); break; }
}
if (!ok) { console.error('not confirmed; check manually', sig); process.exit(2); }
console.log('EXPLORER https://explorer.solana.com/tx/' + sig + '?cluster=devnet');
fs.mkdirSync(SNAP_DIR, { recursive: true });
const stamp = snapshot.timestamp.slice(0, 16).replace(/[-:T]/g, '');
fs.writeFileSync(path.join(SNAP_DIR, `${snapshot.date}-${stamp.slice(8)}.json`), JSON.stringify({ ...snapshot, sha256: hash, tx: sig, cluster: 'devnet', anchor_wallet: kp.publicKey.toBase58() }, null, 2));
index = index.filter(e => e.tx !== sig);
index.push({ date: snapshot.date, sha256: hash, tx: sig, tokens: snapshot.tokens.length, slot, file: `${snapshot.date}-${stamp.slice(8)}.json` });
index.sort((a, b) => b.date.localeCompare(a.date) || (b.slot ?? 0) - (a.slot ?? 0));
fs.writeFileSync(path.join(SNAP_DIR, 'index.json'), JSON.stringify(index, null, 2));
console.log('saved; index total', index.length);
