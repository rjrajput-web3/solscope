import Link from "next/link";
import { notFound } from "next/navigation";
import { loadSnapshots } from "@/lib/snapshots";
import { explorerTxUrl } from "@/lib/solana";
import { fmtPrice, fmtUsd, fmtPct, pctClass } from "@/lib/format";
import CopyButton from "@/components/CopyButton";
import TokenIcon from "@/components/TokenIcon";

export const revalidate = 300;

async function snapshotFor(date: string) {
  const snaps = (await loadSnapshots()).filter((s) => s.date === date);
  return snaps.sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0] ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const snap = await snapshotFor(date);
  if (!snap) return { title: "Proof card — SolScope" };
  const top = snap.tokens.slice(0, 5).map((t) => t.symbol).join(", ");
  return {
    title: `SolScope proof card ${date} — top 20 anchored on Solana devnet`,
    description: `Top 5: ${top}. SHA-256 ${snap.sha256.slice(0, 16)}… anchored on Solana devnet. Verify it yourself.`,
    openGraph: {
      title: `SolScope ${date}: Solana long-tail top 20, anchored onchain`,
      description: `Top 5: ${top}. Recompute the hash and compare with the chain.`,
      type: "website",
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function CardPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const snap = await snapshotFor(date);
  if (!snap) notFound();
  const shareText = encodeURIComponent(
    `Solana long-tail top 20 on ${date}, hashed and anchored on Solana devnet. Top 5: ${snap.tokens
      .slice(0, 5)
      .map((t) => t.symbol)
      .join(", ")}. Verify the hash yourself:`
  );
  const shareUrl = encodeURIComponent(`https://solscope-rouge.vercel.app/card/${date}`);

  return (
    <>
      <section className="hero">
        <span className="eyebrow">Shareable proof card</span>
        <h1>
          {date} <span className="grad">anchored snapshot</span>
        </h1>
        <p>
          Post this page on X and the card image below is attached automatically. Anyone can open
          the verify link and recompute the hash against the chain.
        </p>
      </section>

      <section className="section">
        <div className="proof-share-card">
          <div className="proof-share-head">
            <strong>SolScope</strong>
            <span className="pill">✓ Anchored on Solana devnet</span>
            <span className="mono">{date}</span>
          </div>
          <ol className="proof-share-top">
            {snap.tokens.slice(0, 5).map((t, i) => (
              <li key={t.symbol}>
                <span className="rank-badge">#{i + 1}</span>
                <TokenIcon symbol={t.symbol} size={36} />
                <strong>{t.symbol}</strong>
                <span className="proof-share-name">{t.name}</span>
                <span className="mono">{fmtPrice(t.price_usd)}</span>
                <span className={`mono ${pctClass(t.change_24h_pct)}`}>
                  {fmtPct(t.change_24h_pct)}
                </span>
                <span className="mono proof-share-mcap">{fmtUsd(t.market_cap_usd)}</span>
              </li>
            ))}
          </ol>
          <div className="proof-share-hash mono">sha256 {snap.sha256}</div>
          <div className="proof-share-foot">
            Verify: solscope-rouge.vercel.app/verify · Snapshot {snap.timestamp.slice(0, 16).replace("T", " ")} UTC
          </div>
        </div>

        <div className="verifier-actions">
          <a
            className="btn primary"
            href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
            target="_blank"
            rel="noreferrer"
          >
            Post on X ↗
          </a>
          <a className="btn" href={`/card/${date}/opengraph-image`} download={`solscope-proof-${date}.png`}>
            Download card image ↓
          </a>
          <CopyButton text={`https://solscope-rouge.vercel.app/card/${date}`} label="Copy card link" />
          <Link href="/verify" className="btn">
            Verify this hash →
          </Link>
          <a className="btn" href={explorerTxUrl(snap.tx)} target="_blank" rel="noreferrer">
            Anchor tx on Explorer ↗
          </a>
        </div>
      </section>
    </>
  );
}
