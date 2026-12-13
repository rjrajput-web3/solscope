import WalletMonitor from "@/components/WalletMonitor";
import { TxNetwork, WalletGraph } from "@/components/LiveChain";
export default function Page() { return (<>
  <section className="section page-head"><h1>👛 Live wallet monitoring</h1><p className="flat">Paste any Solana wallet address. Balance, holdings and recent transactions from real mainnet. No connect, no signing.</p></section>
  <WalletMonitor />
  <section className="section" aria-label="Live transactions and wallet graph"><div className="section-head"><h2>Live chain</h2><span className="hint">real on-chain data, network labelled</span></div><TxNetwork /><WalletGraph /></section>
</>); }
