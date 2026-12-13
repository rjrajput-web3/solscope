# SolScope — Solana Long-Tail Radar

![Live](https://img.shields.io/badge/live-solscope--rouge.vercel.app-7c5cff)
![CoinGecko Analyst API](https://img.shields.io/badge/CoinGecko-Analyst%20API-8dc63f)
![Solana](https://img.shields.io/badge/Solana-devnet%20anchors-9945FF)
![Latest anchor](https://solscope-rouge.vercel.app/api/badge.svg)

Built for the CoinGecko × Superteam **Long Tail** hackathon (Consumer Apps).

SolScope helps you discover Solana's long-tail tokens with live CoinGecko data, and proves what the market looked like on any anchored day with a daily snapshot hashed and written to Solana devnet — verifiable by anyone, in their own browser, with no trust required.

**Live app:** https://solscope-rouge.vercel.app
**Verify it yourself:** https://solscope-rouge.vercel.app/verify
**Pitch deck:** https://solscope-rouge.vercel.app/deck ([PDF](https://solscope-rouge.vercel.app/solscope-pitch-deck.pdf))
**Public anchors API:** https://solscope-rouge.vercel.app/api/anchors

![SolScope homepage](docs/screenshots/home-desktop.png)

## Try the verification in 30 seconds

1. Open [/verify](https://solscope-rouge.vercel.app/verify).
2. Click **Load today's snapshot**, then **Compute SHA-256 & compare**.
3. Green: **✓ Matches on-chain hash** — the hash was recomputed in your browser (Web Crypto) and equals the value read back from the Solana devnet memo.
4. Change one price digit and verify again — red **✗ Mismatch**. That is the whole point: the anchored data cannot be quietly edited afterwards.

![Live hash verifier](docs/screenshots/verify-desktop.png)

## What it does

- **Radar** — native Solana projects ranked by market cap (stablecoins, wrapped/tokenized assets, SOL derivatives and multi-chain majors filtered out), top 50 live with price, 24h/7d change, volume and 7-day sparklines.
- **Trending** — CoinGecko's most-searched coins right now.
- **3D token universe** — every radar token as a real-logo node orbiting a Solana core; drag to rotate, tap a coin to open it. Works on phones.
- **Token safety scanner** — real mainnet mint/freeze authority, supply and holder-concentration checks per token with a transparent score (not a honeypot/rug guarantee).
- **Whale tracking** — biggest holder accounts and recent large movements per token from Solana mainnet RPC.
- **AI token analysis** — AI text generated only from the verified facts on the page, labelled AI-generated; formula signals stay labelled as formulas. Live free AI route first, dated pre-generated Groq analysis as fallback.
- **Live wallet monitoring** — paste any public address: SOL balance, token holdings and recent transactions from mainnet, auto-refreshing, watchlist in your browser. Read-only; no connect, no signing.
- **Token pages** — price chart (24h / 7d / 30d / 90d), market stats, all-time high, categories and description.
- **Onchain Proof** — every day, the top 20 native Solana tokens by market cap are snapshotted, hashed with SHA-256, and the hash is written to Solana devnet in an SPL Memo transaction. [/proof](https://solscope-rouge.vercel.app/proof) reads those anchors back over Solana RPC, shows the anchor timeline, and lets anyone recompute the hash.
- **Public JSON API** — `GET /api/anchors` returns every anchor (date, sha256, slot, tx, explorer URL, verified flag) with its published snapshot data; `GET /api/anchors/latest` returns just the newest.
- **Explainable filter** — [/filter](https://solscope-rouge.vercel.app/filter) lists every excluded token with the exact rule and actual values that excluded it (e.g. "24h volume $8,123 is below the $25,000 minimum").
- **Snapshot diff** — [/diff](https://solscope-rouge.vercel.app/diff) compares anchored days: entered, left, rank and price changes. Only real anchored days, no invented history.
- **Shareable proof card** — [/card/2026-12-13](https://solscope-rouge.vercel.app/card/2026-12-13): hash, date, top 5 and verify link, with a generated social image for X.
- **Mainnet plan + threat model** — [/mainnet](https://solscope-rouge.vercel.app/mainnet) (measured cost: 5,000 lamports ≈ $0.0003/day) and [/threat-model](https://solscope-rouge.vercel.app/threat-model) (what anchoring does and does not prove).

## Verify from the CLI

```bash
node scripts/solscope.mjs verify 2026-12-13
# or: npm run verify -- 2026-12-13
```

Fetches the published snapshot, recomputes its SHA-256 locally, reads the anchor memo directly from Solana devnet RPC, and exits 0 only if they match. `--all` checks every anchor on a date with several filter runs.

## Architecture

```mermaid
flowchart LR
    CG[CoinGecko API<br/>solana-ecosystem markets] --> F[Native-token filter<br/>lib/filter.mjs]
    F --> R[Rank: top 50 live radar]
    F --> S[Snapshot: top 20<br/>canonical JSON]
    S --> H[SHA-256 hash]
    H --> M[Solana devnet<br/>SPL Memo transaction]
    M --> P[Proof page + timeline<br/>read back over RPC]
    S --> V[Browser verifier<br/>Web Crypto SHA-256]
    M --> V
    P --> A[Public API<br/>/api/anchors]
```

The canonical payload that is hashed is exactly `{ app, version, date, timestamp, source, tokens }` — the published snapshot file minus its anchor fields (`sha256`, `tx`, `cluster`, `anchor_wallet`). The same construction is used by `scripts/anchor.mjs`, the server (`lib/snapshots.ts`) and the in-browser verifier (`components/HashVerifier.tsx`), so all three agree byte for byte.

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

Calls are made server-side with caching (2–10 minutes depending on the endpoint). An optional `COINGECKO_API_KEY` env var switches requests to a keyed plan when provided; the app also runs on the free Demo tier.

**Attribution:** Market data powered by the [CoinGecko API](https://www.coingecko.com/en/api). Prices shown are CoinGecko reference values.

## How Solana is used

- **Daily snapshot anchoring (devnet):** `scripts/anchor.mjs` pulls the top 20 native Solana tokens from CoinGecko, builds a canonical JSON snapshot, hashes it with SHA-256, and writes `SOLSCOPE v1 | <date> | sha256:<hash> | tokens:20` to Solana devnet via the SPL Memo program (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`), signed by a throwaway devnet wallet. Anchor wallet (public): `HHH5rUzh5L1ZxsXE2HKL2iQzto9dxQKr8mg1XVCDrfvf`.
- **Live reads over Solana RPC:** the app reads the anchor transactions back from devnet (`getSignaturesForAddress` + `getTransaction`) and shows mainnet-beta health/slot and the current devnet slot, all via `@solana/web3.js`.
- **In-browser verification:** [/verify](https://solscope-rouge.vercel.app/verify) recomputes SHA-256 of a pasted or loaded snapshot with WebCrypto and compares it to the onchain hash.
- **Anchors so far:** 2026-12-02 (six filter iterations, the last four with published data; the first two are hash-only and labelled as such) and 2026-12-13. Latest: sha256 `f9a215e5903009e7d4176b02e0ac122cfd877540e9ddb859474ef916cb94062c`, devnet slot 532,639,236, tx [`2Tx3ZiGj…YUjJMz`](https://explorer.solana.com/tx/2Tx3ZiGjEjJMbpQnZqbjxgs4yzUr9Eg9qYTs3zVPWk6hfME1pj3sXG7AztNBfSXGdH5swUakJKP5vAWZGkYUjJMz?cluster=devnet).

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

## Daily anchoring cron

The daily anchor runs on **Vercel Cron** (free tier, `vercel.json`, 04:17 UTC daily) hitting `/api/cron/anchor`. It snapshots the top 20 from live CoinGecko data, hashes the compact canonical string (previous anchor's hash inside — hash chain), and writes `SOLSCOPE v2 | <date> | sha256:<hash> | tokens:20 | data:<full compact snapshot>` to Solana devnet via the Memo program, so v2 anchors verify straight from chain with no published file needed. Idempotent: if today (UTC) is already anchored it exits without a second transaction. The devnet keypair lives only in the `DEVNET_KEYPAIR_JSON` Vercel env var (sensitive) and the route is protected by `CRON_SECRET`; no key is in this repo. `scripts/anchor.mjs` remains for manual v1 anchors with published snapshot files.

## Embed + badge + bot

- Badge: `![Latest anchor](https://solscope-rouge.vercel.app/api/badge.svg)` — live date + verified state.
- Embed widget: `<iframe src="https://solscope-rouge.vercel.app/embed" width="380" height="320" style="border:0"></iframe>`
- Telegram/Discord bot: `scripts/bot.mjs` posts each new anchor; preview with `node scripts/bot.mjs --dry-run`. Sending needs the owner's bot token / webhook in env (`TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`, or `DISCORD_WEBHOOK_URL`) — no token is stored in this repo.

## License

MIT — see [LICENSE](LICENSE).

## Why devnet / honest limits

- Anchoring runs on **Solana devnet** (test network) with a throwaway wallet: zero-cost, publicly readable, and enough to prove the verification loop end to end. No real funds move and there are no mainnet writes yet — mainnet anchoring is the first roadmap item once daily anchoring is automated.
- Daily anchoring is automated by Vercel Cron (04:17 UTC); the timeline shows exactly the anchors read from chain — no placeholder days.
- Prices are CoinGecko reference values and can lag under rate limits; if CoinGecko rate-limits, pages show a graceful "temporarily unavailable" / delayed-data state instead of fake data.
- SolScope is a discovery and verification tool, not financial advice. It never asks you to connect a wallet.

## Roadmap

- Mainnet anchoring (daily devnet cron is live).
- "New long-tail token" alerts when a token first passes the filter.
- Read-only wallet connect to match your holdings against the radar.
- Historical rank explorer across anchored days.

## Tech

Next.js (App Router) + TypeScript, Three.js WebGL hero, `@solana/web3.js`, CoinGecko API. Deployed on Vercel.

Built for the Long Tail: CoinGecko API Hackathon on Solana (Superteam × CoinGecko), Consumer Apps track.
