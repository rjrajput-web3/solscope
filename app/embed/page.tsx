import { getAnchors, explorerTxUrl } from "@/lib/solana";
import { getAnchorStatuses } from "@/lib/snapshots";
import { fmtPrice, fmtPct, pctClass, shortHash } from "@/lib/format";
import TokenIcon from "@/components/TokenIcon";

export const revalidate = 300;

export const metadata = {
  title: "SolScope embed",
  description: "Embeddable SolScope latest anchored snapshot widget.",
};

/**
 * Embeddable widget: iframe this page anywhere.
 * <iframe src="https://solscope-rouge.vercel.app/embed" width="360" height="300" style="border:0"></iframe>
 */
export default async function EmbedPage() {
  const statuses = await getAnchorStatuses(await getAnchors(5));
  const latest = statuses[0];
  return (
    <div className="embed-widget">
      <div className="embed-head">
        <strong>SolScope</strong>
        <span className="pill">Solana long-tail top 5</span>
      </div>
      {latest?.snapshot ? (
        <>
          <ol className="embed-list">
            {latest.snapshot.tokens.slice(0, 5).map((t, i) => (
              <li key={t.symbol}>
                <span style={{display:"inline-flex",alignItems:"center",gap:8}}>#{i + 1} <TokenIcon symbol={t.symbol} size={28} /> <strong>{t.symbol}</strong></span>
                <span className="mono">{fmtPrice(t.price_usd)}</span>
                <span className={`mono ${pctClass(t.change_24h_pct)}`}>{fmtPct(t.change_24h_pct)}</span>
              </li>
            ))}
          </ol>
          <div className="embed-foot">
            Anchored {latest.anchor.date} · sha256 {shortHash(latest.anchor.sha256)} ·{" "}
            {latest.verified ? "✓ verified" : "hash only"}
            <br />
            <a href="https://solscope-rouge.vercel.app/verify" target="_blank" rel="noreferrer">
              Verify it yourself →
            </a>{" "}
            ·{" "}
            <a href={explorerTxUrl(latest.anchor.signature)} target="_blank" rel="noreferrer">
              Explorer ↗
            </a>
          </div>
        </>
      ) : (
        <p className="flat">No anchored snapshot available right now.</p>
      )}
    </div>
  );
}
