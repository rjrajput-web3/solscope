import Link from "next/link";

export default function HowPage() {
  return (
    <>
      <section className="hero">
        <h1>
          How <span className="grad">SolScope</span> works
        </h1>
        <p>
          SolScope is a discovery radar for Solana&apos;s long-tail tokens, built on the CoinGecko
          API, with a daily market snapshot anchored on Solana devnet for public verification.
        </p>
      </section>

      <section className="section">
        <div className="grid">
          <div className="card">
            <h3>CoinGecko is the data core</h3>
            <p>
              Every price, market cap, volume, sparkline, trend and chart in SolScope comes from
              the CoinGecko API: <span className="mono">/coins/markets</span> (solana-ecosystem
              category), <span className="mono">/search/trending</span>,{" "}
              <span className="mono">/simple/price</span>,{" "}
              <span className="mono">/coins/&#123;id&#125;/market_chart</span>,{" "}
              <span className="mono">/coins/&#123;id&#125;</span> and{" "}
              <span className="mono">/global</span>. The app runs on CoinGecko&apos;s free Demo tier
              with server-side caching, so it stays inside the free rate limits.
            </p>
          </div>
          <div className="card">
            <h3>Native tokens only</h3>
            <p>
              CoinGecko&apos;s solana-ecosystem category is dominated by stablecoins and wrapped
              assets from other chains. SolScope filters those out so the radar shows actual Solana
              projects — the long tail that is hard to discover elsewhere.
            </p>
          </div>
          <div className="card">
            <h3>Solana does the proving</h3>
            <p>
              Once a day, the top-20 snapshot is hashed (SHA-256) and anchored on Solana devnet via
              the SPL Memo program. This page reads those anchors back over Solana RPC and lets you
              recompute the hash in your browser. Mainnet health and slot are also read live from
              Solana RPC.
            </p>
          </div>
          <div className="card">
            <h3>Honest limits</h3>
            <p>
              Anchoring runs on devnet (test network) with a throwaway wallet — no real funds, no
              mainnet writes. Prices are CoinGecko reference values and can lag on the free tier.
              SolScope is a discovery and verification tool, not financial advice, and it never asks
              you to connect a wallet.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Try it</h2>
        </div>
        <p style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/" className="btn primary">
            Open the radar →
          </Link>
          <Link href="/proof" className="btn">
            Verify an onchain snapshot
          </Link>
        </p>
      </section>
    </>
  );
}
