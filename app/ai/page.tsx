import { getSolanaTokens } from "@/lib/coingecko";
import { analyzeAll } from "@/lib/analytics";
import TokenIntel from "@/components/TokenIntel";
import { IntelligenceSection, ForensicSection } from "@/components/Analytics";
export const revalidate = 300;
export default async function Page() {
  const tokens = await getSolanaTokens(50);
  const signals = analyzeAll(tokens);
  return (<>
    <section className="section page-head"><h1>🤖 AI token analysis</h1><p className="flat">AI analysis from verified facts only, clearly labelled. Formula signals below are not AI.</p></section>
    {tokens.length > 0 && <TokenIntel mode="ai" tokens={tokens.slice(0,12).map((t,i)=>({id:t.id,symbol:t.symbol,name:t.name,image:t.image,price:t.current_price,ch24:t.price_change_percentage_24h,ch7:t.price_change_percentage_7d_in_currency ?? null,mcap:t.market_cap,vol:t.total_volume,risk:signals[i]?.risk ?? 0,momentum:signals[i]?.momentum ?? 0}))} />}
    {signals.length > 0 && <IntelligenceSection signals={signals} />}
    {signals.length > 0 && <ForensicSection signals={signals} />}
  </>);
}
