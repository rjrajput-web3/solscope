import Link from "next/link";
import { getAnchors, explorerTxUrl } from "@/lib/solana";
import { getAnchorStatuses } from "@/lib/snapshots";
import { shortHash } from "@/lib/format";

export const revalidate = 300;

export const metadata = {
  title: "Pitch deck — SolScope",
  description:
    "SolScope pitch deck: Solana's long-tail radar with daily snapshots anchored on Solana devnet, verifiable by anyone.",
};

export default async function DeckPage() {
  const anchors = await getAnchors(20);
  const statuses = await getAnchorStatuses(anchors);
  const latest = statuses[0];
  const verified = statuses.filter((s) => s.verified).length;

  return (
    <div className="deck">
      <p className="deck-actions">
        <a href="/solscope-pitch-deck.pdf" className="btn primary" download>
          Download PDF deck ↓
        </a>{" "}
        <Link href="/verify" className="btn">
          Try live verification →
        </Link>
      </p>

      <section className="slide slide-hero">
        <span className="eyebrow">CoinGecko API × Solana · Long Tail hackathon</span>
        <h1>
          SolScope
          <span className="grad"> Solana&apos;s long tail, on one radar</span>
        </h1>
        <p>
          Discover real Solana projects in live CoinGecko data — and verify what the market looked
          like on any anchored day, because the daily top 20 is hashed and written to Solana
          devnet.
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/deck/home-desktop.png" alt="SolScope homepage with the 3D radar hero and verified snapshot card" />
        <p className="slide-foot">Live: solscope-rouge.vercel.app</p>
      </section>

      <section className="slide">
        <span className="slide-kicker">1 · Problem</span>
        <h2>Solana&apos;s real projects are buried in noise</h2>
        <ul>
          <li>
            CoinGecko&apos;s <span className="mono">solana-ecosystem</span> category is dominated
            by stablecoins, wrapped BTC/ETH, tokenized gold and SOL derivatives.
          </li>
          <li>The native long tail — the projects actually building on Solana — is hard to see.</li>
          <li>
            And market history is trust-me data: a screenshot of yesterday&apos;s ranking proves
            nothing.
          </li>
        </ul>
      </section>

      <section className="slide">
        <span className="slide-kicker">2 · Solution</span>
        <h2>A filtered radar, plus proof</h2>
        <ul>
          <li>
            <strong>Radar:</strong> native Solana tokens only, top 50 live by market cap with
            price, 24h/7d change, volume and 7-day sparklines.
          </li>
          <li>
            <strong>Token pages:</strong> charts (24h–90d), stats, ATH, categories — all CoinGecko
            API.
          </li>
          <li>
            <strong>Proof:</strong> every day the top 20 is snapshotted, SHA-256 hashed and
            anchored on Solana devnet. Anyone can recompute the hash in their browser.
          </li>
        </ul>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/deck/home-mobile.png" alt="SolScope on mobile" className="slide-img-mobile" />
      </section>

      <section className="slide">
        <span className="slide-kicker">3 · Live demo flow</span>
        <h2>Sixty seconds, start to verified</h2>
        <ol>
          <li>Open the radar — 50 native tokens, live prices, movers, trending.</li>
          <li>Open a token — chart and market stats from CoinGecko.</li>
          <li>
            Open <span className="mono">/verify</span> — click “Load today&apos;s snapshot”, then
            “Compute SHA-256 &amp; compare”.
          </li>
          <li>Green: “Matches on-chain hash”. Change one price digit — red mismatch.</li>
          <li>Click through to the anchor transaction on Solana Explorer.</li>
        </ol>
      </section>

      <section className="slide">
        <span className="slide-kicker">4 · Architecture</span>
        <h2>CoinGecko → filter → hash → devnet memo</h2>
        <div className="arch" aria-label="Architecture diagram">
          <span>CoinGecko API</span>
          <i>→</i>
          <span>Native-token filter</span>
          <i>→</i>
          <span>Rank top 50 / snapshot top 20</span>
          <i>→</i>
          <span>SHA-256 canonical JSON</span>
          <i>→</i>
          <span>Solana devnet Memo tx</span>
        </div>
        <ul>
          <li>Next.js (App Router) on Vercel; CoinGecko calls server-side with caching.</li>
          <li>
            Anchor script (<span className="mono">scripts/anchor.mjs</span>) writes{" "}
            <span className="mono">SOLSCOPE v1 | date | sha256:… | tokens:20</span> via the SPL
            Memo program.
          </li>
          <li>
            The app reads anchors back over Solana RPC; public JSON at{" "}
            <span className="mono">/api/anchors</span>.
          </li>
        </ul>
      </section>

      <section className="slide">
        <span className="slide-kicker">5 · Verification</span>
        <h2>Don&apos;t trust us. Recompute it.</h2>
        <ul>
          <li>
            {statuses.length} anchors read live from devnet, {verified} with published data that
            re-hashes to the on-chain value.
          </li>
          {latest && (
            <li>
              Latest anchor {latest.anchor.date}: sha256{" "}
              <span className="mono">{shortHash(latest.anchor.sha256)}</span>, devnet slot{" "}
              {latest.anchor.slot.toLocaleString()},{" "}
              <a href={explorerTxUrl(latest.anchor.signature)} target="_blank" rel="noreferrer">
                view on Explorer ↗
              </a>
              .
            </li>
          )}
          <li>Verification runs in the judge&apos;s browser (Web Crypto) — no backend to trust.</li>
          <li>Anchored so far on 2026-12-02 (six filter iterations, the last four with published data) and 2026-12-13.</li>
        </ul>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/deck/verify-desktop.png" alt="Live hash verifier showing a matching on-chain hash" />
      </section>

      <section className="slide">
        <span className="slide-kicker">6 · Honest limits</span>
        <h2>What SolScope is not</h2>
        <ul>
          <li>
            Anchors are on <strong>Solana devnet</strong> (test network) with a throwaway wallet —
            no real funds, no mainnet writes yet.
          </li>
          <li>Prices are CoinGecko reference values and can lag on rate limits; the UI says so instead of faking data.</li>
          <li>Early anchors from filter iterations are labelled by run; hash-only entries say so.</li>
          <li>Discovery and verification tool — not financial advice, never asks for a wallet.</li>
        </ul>
      </section>

      <section className="slide">
        <span className="slide-kicker">7 · Roadmap</span>
        <h2>Next</h2>
        <ul>
          <li>Automated daily anchoring (cron) so the timeline grows every day, then mainnet anchoring.</li>
          <li>“New long-tail token” alerts when a token first passes the filter.</li>
          <li>Wallet connect to match your holdings against the radar (read-only).</li>
          <li>Historical rank explorer: how the anchored top 20 changed day by day.</li>
        </ul>
        <p className="slide-foot">
          Live app: solscope-rouge.vercel.app · Verify: /verify · Code:
          github.com/rjrajput-web3/solscope
        </p>
      </section>
    </div>
  );
}
