import { anchorPayload } from "@/lib/anchorPayload";

export const revalidate = 300;

/** GET /api/anchors — every snapshot anchor: on-chain hash + published data. */
export async function GET() {
  const payload = await anchorPayload(20);
  return Response.json(payload, {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
