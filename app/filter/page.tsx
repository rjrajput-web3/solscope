import Link from "next/link";
import { getExcludedTokens } from "@/lib/coingecko";
import { fmtPrice, fmtUsd } from "@/lib/format";
import TokenIcon from "@/components/TokenIcon";

export const revalidate = 300;

export const metadata = {
  title: "Explainable filter — SolScope",
  description:
    "Every token excluded from the SolScope radar, with the exact rule and the actual values that excluded it.",
};

export default async function FilterPage() {
  const { excluded, kept, total } = await getExcludedTokens();
  const byRule = new Map<string, typeof excluded>();
  for (const t of excluded) {
    const list = byRule.get(t.rule) ?? [];
    list.push(t);
    byRule.set(t.rule, list);
  }
  const groups = [...byRule.entries()].sort((a, b) => b[1].length - a[1].length);

  return (
    <>
      <section className="hero">
        <span className="eyebrow">Explainable filter · same rules build the snapshot</span>
        <h1>
          Why is a token <span className="grad">not on the radar?</span>
        </h1>
        <p>
          CoinGecko&apos;s solana-ecosystem category returned {total} tokens. {kept} pass the
          native-project filter (the radar shows the top 50); {excluded.length} are excluded
          below, each with the exact rule that fired and the actual values behind it. The rules
          live in{" "}
          <a
            href="https://github.com/rjrajput-web3/solscope/blob/main/lib/filter.mjs"
            target="_blank"
            rel="noreferrer"
            style={{ color: "var(--accent2)" }}
          >
            lib/filter.mjs
          </a>{" "}
          and are shared by this page and the daily anchor script, so the radar and the onchain
          snapshot always agree.
        </p>
      </section>

      {excluded.length === 0 ? (
        <section className="section">
          <p className="flat">
            CoinGecko data is temporarily unavailable (rate limit). Refresh in a minute — no
            reasons are invented when data is missing.
          </p>
        </section>
      ) : (
        groups.map(([rule, tokens]) => (
          <section className="section" key={rule}>
            <div className="section-head">
              <h2 style={{ textTransform: "capitalize" }}>{rule}</h2>
              <span className="hint">{tokens.length} tokens excluded by this rule</span>
            </div>
            <div className="excluded-list">
              {tokens.map((t) => (
                <div className="excluded-row" key={t.id}>
                  <TokenIcon src={t.image} symbol={t.symbol} size={30} />
                  <span className="excluded-name">
                    <strong>{t.symbol}</strong> <span>{t.name}</span>
                    <small>
                      {fmtPrice(t.price)} · mcap {fmtUsd(t.marketCap)} · vol {fmtUsd(t.volume)}
                    </small>
                  </span>
                  <span className="excluded-why">{t.detail}</span>
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      <section className="section">
        <p>
          <Link href="/" className="btn primary">
            Back to the radar →
          </Link>
        </p>
      </section>
    </>
  );
}
