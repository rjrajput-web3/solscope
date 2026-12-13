import { ImageResponse } from "next/og";

export const alt = "SolScope — Solana long-tail radar, verified on Solana devnet";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px 84px",
          background:
            "radial-gradient(900px 480px at 85% -10%, rgba(153,69,255,0.55), transparent 60%), radial-gradient(700px 420px at 5% 110%, rgba(20,241,149,0.35), transparent 55%), #070a14",
          color: "#eef1ff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "linear-gradient(135deg, #9945ff, #14f195)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 800,
              color: "#04120b",
            }}
          >
            S
          </div>
          <div style={{ fontSize: 44, fontWeight: 800 }}>SolScope</div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#14f195",
              border: "2px solid rgba(20,241,149,0.5)",
              borderRadius: 999,
              padding: "6px 18px",
            }}
          >
            Verified on Solana devnet
          </div>
        </div>
        <div
          style={{
            fontSize: 76,
            fontWeight: 850,
            lineHeight: 1.08,
            letterSpacing: -1.5,
            marginTop: 44,
            maxWidth: 980,
          }}
        >
          Solana&apos;s long tail, on one radar
        </div>
        <div style={{ fontSize: 30, color: "#9aa5c7", marginTop: 28, maxWidth: 960, lineHeight: 1.4 }}>
          Live CoinGecko data for real Solana projects. Daily top-20 snapshots hashed and anchored
          onchain. Recompute the hash in your browser.
        </div>
      </div>
    ),
    { ...size }
  );
}
