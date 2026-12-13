import { getWalletReport } from "@/lib/onchain";
import { getSolPrice } from "@/lib/coingecko";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const address = (new URL(req.url).searchParams.get("address") || "").trim().slice(0, 60);
  if (!address) return Response.json({ error: "address required" }, { status: 400 });
  const sol = await getSolPrice().catch(() => null);
  return Response.json(await getWalletReport(address, sol?.price ?? null), { headers: { "cache-control": "no-store" } });
}
