import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { CursorGlow } from "@/components/Fx";
import { GlobalFx } from "@/components/SceneFx";

export const metadata: Metadata = {
  metadataBase: new URL("https://solscope-rouge.vercel.app"),
  title: "SolScope — Solana Long-Tail Radar",
  description:
    "Discover Solana's long-tail tokens with live CoinGecko data, and verify daily market snapshots anchored on Solana devnet.",
  icons: { icon: "/logo.svg" },
  alternates: { canonical: "/" },
  openGraph: {
    title: "SolScope — Solana Long-Tail Radar",
    description:
      "Discover Solana's long-tail tokens with live CoinGecko data, and verify daily market snapshots anchored on Solana devnet.",
    url: "https://solscope-rouge.vercel.app",
    siteName: "SolScope",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SolScope — Solana Long-Tail Radar",
    description:
      "Discover Solana's long-tail tokens with live CoinGecko data, and verify daily market snapshots anchored on Solana devnet.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CursorGlow />
        <GlobalFx />
        <header className="site-header">
          <div className="header-inner">
            <Link href="/" className="brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="SolScope logo" width={34} height={34} />
              SolScope <span className="tag">SOLANA RADAR</span>
            </Link>
            <nav className="nav" aria-label="SolScope tabs">
              <Link href="/">Home</Link>
              <Link href="/radar">📡 Radar</Link>
              <Link href="/safety">🛡️ Safety</Link>
              <Link href="/whale">🐋 Whale</Link>
              <Link href="/ai">🤖 AI Analysis</Link>
              <Link href="/wallet">👛 Wallet</Link>
              <Link href="/universe">🌌 3D Universe</Link>
              <Link href="/proof">⛓️ Proof</Link>
              <Link href="/verify">Verify</Link>
              <Link href="/how">How it works</Link>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site-footer">
          <div className="wrap" style={{ paddingBottom: 0 }}>
            <div className="footer-links">
              <a href="https://github.com/rjrajput-web3/solscope" target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a href="/api/anchors">Anchors API</a>
              <Link href="/filter">Filter</Link>
              <Link href="/mainnet">Mainnet plan</Link>
              <Link href="/threat-model">Threat model</Link>
              <a
                className="footer-x"
                href="https://x.com/Cryptoworld_01"
                target="_blank"
                rel="noreferrer"
                aria-label="Rohit on X: @Cryptoworld_01"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z"/></svg>
              </a>
              <span>Built for the Long Tail hackathon × Superteam</span>
            </div>
            <div>
              Market data powered by the{" "}
              <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
                CoinGecko API
              </a>
              . Prices are CoinGecko reference values and may be delayed on the free tier.
            </div>
            <div>
              Onchain snapshots are anchored on <strong>Solana devnet</strong> (test network, no real
              funds) via the SPL Memo program. This is a discovery and verification tool, not
              financial advice.
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
