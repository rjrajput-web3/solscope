import { getSolanaTokens } from "@/lib/coingecko";
import { analyzeAll } from "@/lib/analytics";
import WatchlistDashboard from "@/components/Watchlist";

export const revalidate = 300;
export const metadata = { title: "Your dashboard — SolScope" };

export default async function Dashboard() {
  const tokens = await getSolanaTokens(50);
  return (
    <section className="section" style={{ borderTop: "none" }}>
      <div className="section-head">
        <h2>Your dashboard</h2>
        <span className="hint">watchlist + alerts saved in this browser · no account · no wallet signing</span>
      </div>
      <WatchlistDashboard signals={analyzeAll(tokens)} />
    </section>
  );
}
