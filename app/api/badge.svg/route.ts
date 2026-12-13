import { anchorPayload } from "@/lib/anchorPayload";

export const revalidate = 300;

/** GET /api/badge.svg — live project badge: latest anchor date + verified state. */
export async function GET() {
  const payload = await anchorPayload(5);
  const latest = payload.anchors[0];
  const label = "SolScope anchor";
  const value = latest
    ? `${latest.date} ${latest.verified ? "✓ verified" : "anchored"}`
    : "no anchors";
  const color = latest?.verified ? "#14f195" : "#9945ff";
  const labelW = 118;
  const valueW = Math.max(110, value.length * 7.2 + 16);
  const w = labelW + valueW;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="28" role="img" aria-label="${label}: ${value}">
  <rect width="${w}" height="28" rx="6" fill="#101527"/>
  <rect x="${labelW}" width="${valueW}" height="28" rx="6" fill="${color}"/>
  <rect x="${labelW}" width="8" height="28" fill="${color}"/>
  <text x="${labelW / 2}" y="19" fill="#eef1ff" font-family="Verdana,sans-serif" font-size="12" text-anchor="middle">${label}</text>
  <text x="${labelW + valueW / 2}" y="19" fill="#04120b" font-family="Verdana,sans-serif" font-size="12" font-weight="bold" text-anchor="middle">${value}</text>
</svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=300",
    },
  });
}
