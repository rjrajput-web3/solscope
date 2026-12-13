import { ImageResponse } from "next/og";
import { loadSnapshots } from "@/lib/snapshots";

export const alt = "SolScope proof card: anchored Solana long-tail snapshot";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CardOgImage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const snaps = (await loadSnapshots()).filter((s) => s.date === date);
  const snap = snaps.sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];

  if (!snap) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#070a14", color: "#eef1ff", fontSize: 44, fontFamily: "sans-serif" }}>
          SolScope — no snapshot for {date}
        </div>
      ),
      { ...size }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "56px 72px",
          background:
            "radial-gradient(900px 480px at 85% -10%, rgba(153,69,255,0.55), transparent 60%), radial-gradient(700px 420px at 5% 110%, rgba(20,241,149,0.35), transparent 55%), #070a14",
          color: "#eef1ff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ fontSize: 40, fontWeight: 800 }}>SolScope</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#14f195", border: "2px solid rgba(20,241,149,0.5)", borderRadius: 999, padding: "6px 18px" }}>
            Anchored on Solana devnet
          </div>
          <div style={{ fontSize: 26, color: "#9aa5c7", marginLeft: "auto" }}>{date}</div>
        </div>
        <div style={{ fontSize: 44, fontWeight: 850, marginTop: 30 }}>
          Solana long-tail top 20
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 26 }}>
          {snap.tokens.slice(0, 5).map((t, i) => (
            <div key={t.symbol} style={{ display: "flex", gap: 18, fontSize: 30, alignItems: "baseline" }}>
              <span style={{ color: "#14f195", fontWeight: 800, width: 64 }}>#{i + 1}</span>
              <span style={{ fontWeight: 800, width: 150 }}>{t.symbol}</span>
              <span style={{ color: "#9aa5c7" }}>{t.name}</span>
              <span style={{ marginLeft: "auto", color: t.change_24h_pct >= 0 ? "#14f195" : "#ff5c7a" }}>
                {t.change_24h_pct >= 0 ? "+" : ""}
                {t.change_24h_pct.toFixed(2)}%
              </span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "auto", fontSize: 21, color: "#9aa5c7", display: "flex", flexDirection: "column", gap: 6 }}>
          <span>sha256 {snap.sha256.slice(0, 32)}…</span>
          <span style={{ color: "#14f195", fontWeight: 700 }}>
            Verify it yourself: solscope-rouge.vercel.app/verify
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
