import { getTokenIntel } from "@/lib/onchain";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = (u.searchParams.get("id") || "").slice(0, 80);
  const symbol = (u.searchParams.get("symbol") || "").slice(0, 20);
  const price = Number(u.searchParams.get("price")) || null;
  if (!id) return Response.json({ error: "id required" }, { status: 400 });
  return Response.json(await getTokenIntel(id, symbol, price), { headers: { "cache-control": "no-store" } });
}
