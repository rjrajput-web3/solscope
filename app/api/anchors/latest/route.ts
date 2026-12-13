import { anchorPayload } from "@/lib/anchorPayload";

export const revalidate = 300;

/** GET /api/anchors/latest — the newest anchor with its snapshot data. */
export async function GET() {
  const payload = await anchorPayload(20);
  const latest = payload.anchors[0] ?? null;
  if (!latest) {
    return Response.json(
      { app: "SolScope", cluster: "devnet", error: "no anchors read from devnet" },
      { status: 503 }
    );
  }
  return Response.json(
    { app: payload.app, cluster: payload.cluster, anchor_wallet: payload.anchor_wallet, latest },
    { headers: { "Cache-Control": "public, max-age=300" } }
  );
}
