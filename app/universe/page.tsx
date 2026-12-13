import { getSolanaTokens } from "@/lib/coingecko";
import Universe3D from "@/components/Universe3D";
export const revalidate = 300;
export default async function Page() {
  const tokens = await getSolanaTokens(50);
  return (<>
    <section className="section page-head"><h1>🌌 3D token universe</h1><p className="flat">Every radar token as a real-logo node. Drag to rotate, tap a coin to open it. Green rim = up 24h, red = down.</p></section>
    {tokens.length > 0 && <section className="section"><Universe3D tokens={tokens.slice(0,36).map(t=>({id:t.id,symbol:t.symbol,name:t.name,image:t.image,ch24:t.price_change_percentage_24h,mcap:t.market_cap}))} /></section>}
  </>);
}
