# SolScope — Solana Long-Tail Radar

![Live](https://img.shields.io/badge/live-solscope--rouge.vercel.app-7c5cff)
![CoinGecko Analyst API](https://img.shields.io/badge/CoinGecko-Analyst%20API-8dc63f)
![Solana](https://img.shields.io/badge/Solana-devnet%20anchors-9945FF)

Built for the CoinGecko × Superteam **Long Tail** hackathon (Consumer Apps).

SolScope helps you discover Solana's long-tail tokens with live CoinGecko data, and proves what the market looked like on any given day with a daily snapshot anchored on Solana devnet.

**Live app:** https://solscope-rouge.vercel.app

## What it does

- **Radar** — native Solana projects ranked by market cap (stablecoins, wrapped/tokenized assets, SOL derivatives and multi-chain majors filtered out), with live price, 24h/7d change, volume and 7-day sparklines.
- **Trending** — CoinGecko's most-searched coins right now.
- **Token pages** — price chart (24h / 7d / 30d / 90d), market stats, all-time high, categories and description.
- **Onchain Proof** — every day, the top 20 native Solana tokens by market cap are snapshotted, hashed with SHA-256, and the hash is written to Solana devnet in an SPL Memo transaction. The proof page reads those anchors back over Solana RPC and lets anyone recompute the hash in their browser to verify the published snapshot matches what was anchored.

## How CoinGecko API is used

CoinGecko is the data core of SolScope. Every market number in the app comes from these CoinGecko API endpoints:

| Endpoint | Used for |
|---|---|
| `GET /coins/markets?category=solana-ecosystem` | The radar table: top Solana-ecosystem tokens with price, market cap, volume, 24h/7d change and 7d sparklines |
| `GET /search/trending` | The "Trending on CoinGecko now" strip |
| `GET /simple/price?ids=solana` | SOL price + 24h change in the header stats |
| `GET /coins/{id}/market_chart` | Price charts on token pages |
| `GET /coins/{id}` | Token detail: stats, ATH, supply, categories, description |
| `GET /global` | Global market cap, BTC dominance, active coin count |

Calls are made server-side with caching (2–10 minutes depending on the endpoint), so the app runs comfortably inside CoinGecko's free Demo tier (10k credits/month, 30 calls/min). An optional `COINGECKO_API_KEY` env var switches requests to a Demo API key when provided.

**Attribution:** Market data powered by the [CoinGecko API](https://www.coingecko.com/en/api). Prices shown are CoinGecko reference values.

## How Solana is used

- **Daily snapshot anchoring (devnet):** `scripts/anchor.mjs` pulls the top 20 native Solana tokens from CoinGecko, builds a canonical JSON snapshot, hashes it with SHA-256, and writes `SOLSCOPE v1 | <date> | sha256:<hash> | tokens:20` to Solana devnet via the SPL Memo program (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`), signed by a throwaway devnet wallet. Anchor wallet (public): `HHH5rUzh5L1ZxsXE2HKL2iQzto9dxQKr8mg1XVCDrfvf`.
- **Live reads over Solana RPC:** the app reads the anchor transactions back from devnet (`getSignaturesForAddress` + `getTransaction`) and shows mainnet-beta health/slot and the current devnet slot, all via `@solana/web3.js`.
- **In-browser verification:** the proof page recomputes SHA-256 of the published snapshot JSON with WebCrypto and compares it to the onchain hash.

## Setup

```bash
npm install
cp .env.example .env.local   # optional — app works without any keys
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build && npm start
```

### Anchor a new daily snapshot (devnet)

```bash
# 1. Generate a throwaway devnet keypair (never use a real wallet)
node -e "const {Keypair}=require('@solana/web3.js');const fs=require('fs');const kp=Keypair.generate();fs.writeFileSync('devnet-anchor.json',JSON.stringify(Array.from(kp.secretKey)),{mode:0o600});console.log(kp.publicKey.toBase58())"

# 2. Fund it with devnet SOL from https://faucet.solana.com

# 3. Run the anchor script (writes public/snapshots/<date>.json + index.json)
node scripts/anchor.mjs
```

The script expects the keypair at `~/workspace/long-tail/.secrets/devnet-anchor.json` by default in this repo's deployment; adjust the path at the top of `scripts/anchor.mjs` for your own setup. Never commit a keypair file.

## Honest limits

- Anchoring runs on **Solana devnet** (test network) with a throwaway wallet. No real funds, no mainnet writes.
- Prices are CoinGecko reference values and can lag on the free tier; if CoinGecko rate-limits, pages show a graceful "temporarily unavailable" state instead of fake data.
- SolScope is a discovery and verification tool, not financial advice. It never asks you to connect a wallet.

## Tech

Next.js (App Router) + TypeScript, `@solana/web3.js`, CoinGecko API. Deployed on Vercel (free tier).

Built for the Long Tail: CoinGecko API Hackathon on Solana (Superteam × CoinGecko), Consumer Apps track.
