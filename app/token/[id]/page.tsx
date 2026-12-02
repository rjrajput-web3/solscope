import Link from "next/link";
import { getCoin, getMarketChart } from "@/lib/coingecko";
import { fmtPrice, fmtUsd, fmtPct, pctClass } from "@/lib/format";
import PriceChart from "@/components/PriceChart";

export const revalidate = 300;

const RANGES = [
  { label: "24H", days: 1 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
];

export default async function TokenPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const { id } = await params;
  const { days: daysParam } = await searchParams;
  const days = RANGES.some((r) => String(r.days) === daysParam) ? Number(daysParam) : 7;

  const [coin, chart] = await Promise.all([getCoin(id), getMarketChart(id, days)]);

  if (!coin) {
    return (
      <section className="hero">
        <h1>Token not found</h1>
        <p>
          CoinGecko has no data for “{id}” right now.{" "}
          <Link href="/" style={{ color: "var(--accent2)" }}>
            Back to the radar →
          </Link>
        </p>
      </section>
    );
  }

  const md = (coin.market_data ?? {}) as Record<string, unknown>;
  const num = (v: unknown): number | null =>
    typeof v === "number" ? v : null;
  const usd = (v: unknown): number | null => {
    if (v && typeof v === "object") {
      const u = (v as Record<string, unknown>).usd;
      return typeof u === "number" ? u : null;
    }
    return null;
  };
  const image = (coin.image ?? {}) as Record<string, string>;
  const desc = ((coin.description ?? {}) as Record<string, string>).en ?? "";
  const price = usd(md.current_price);
  const chg24 = num(md.price_change_percentage_24h);
  const chg7d = num(md.price_change_percentage_7d);
  const chg30d = num(md.price_change_percentage_30d);
  const categories = Array.isArray(coin.categories)
    ? (coin.categories as string[]).filter(Boolean).slice(0, 6)
    : [];

  return (
    <>
      <div className="detail-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.large || image.small} alt={String(coin.symbol)} width={46} height={46} />
        <h1>
          {String(coin.name)}{" "}
          <span style={{ color: "var(--muted)", fontSize: 20 }}>
            {String(coin.symbol).toUpperCase()}
          </span>
        </h1>
        {typeof coin.market_cap_rank === "number" && (
          <span className="pill purple">rank #{coin.market_cap_rank}</span>
        )}
      </div>

      <div className="detail-price">{fmtPrice(price)}</div>
      <div style={{ color: "var(--muted)", fontSize: 14 }}>
        24h <span className={pctClass(chg24)}>{fmtPct(chg24)}</span> · 7d{" "}
        <span className={pctClass(chg7d)}>{fmtPct(chg7d)}</span> · 30d{" "}
        <span className={pctClass(chg30d)}>{fmtPct(chg30d)}</span>
      </div>

      <div className="chart-card">
        <div className="range-row">
          {RANGES.map((r) => (
            <Link
              key={r.days}
              href={`/token/${id}?days=${r.days}`}
              className={days === r.days ? "active" : ""}
            >
              {r.label}
            </Link>
          ))}
        </div>
        <PriceChart data={chart} />
      </div>

      <div className="stats" style={{ marginTop: 16 }}>
        <div className="stat">
          <div className="label">Market cap</div>
          <div className="value">{fmtUsd(usd(md.market_cap))}</div>
        </div>
        <div className="stat">
          <div className="label">Volume 24h</div>
          <div className="value">{fmtUsd(usd(md.total_volume))}</div>
        </div>
        <div className="stat">
          <div className="label">High 24h</div>
          <div className="value">{fmtPrice(usd(md.high_24h))}</div>
        </div>
        <div className="stat">
          <div className="label">Low 24h</div>
          <div className="value">{fmtPrice(usd(md.low_24h))}</div>
        </div>
        <div className="stat">
          <div className="label">All-time high</div>
          <div className="value">{fmtPrice(usd(md.ath))}</div>
          <div className={`sub ${pctClass(num(md.ath_change_percentage))}`}>
            {fmtPct(num(md.ath_change_percentage))} from ATH
          </div>
        </div>
        <div className="stat">
          <div className="label">Circulating supply</div>
          <div className="value">
            {typeof md.circulating_supply === "number"
              ? Math.round(md.circulating_supply).toLocaleString()
              : "—"}
          </div>
        </div>
      </div>

      {categories.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Categories</h2>
          </div>
          <div className="chips">
            {categories.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
        </section>
      )}

      {desc && (
        <section className="section">
          <div className="section-head">
            <h2>About {String(coin.name)}</h2>
          </div>
          <div
            className="desc"
            dangerouslySetInnerHTML={{ __html: desc.split("\r\n\r\n")[0] }}
          />
          <p className="desc" style={{ fontSize: 12.5 }}>
            Description and market data from CoinGecko.
          </p>
        </section>
      )}

      <p style={{ marginTop: 26 }}>
        <Link href="/" className="btn">
          ← Back to radar
        </Link>
      </p>
    </>
  );
}
