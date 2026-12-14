"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Activity, AlertTriangle, ArrowUpRight, Bell, ChartNoAxesCombined, CircleHelp, ExternalLink, Eye, Gem, RefreshCw, Search, ShieldCheck, Wallet, Zap } from "lucide-react";

type Pair = any;
const fmt = (n: number) => n >= 1e9 ? `$${(n/1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n/1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n/1e3).toFixed(1)}K` : `$${n.toFixed(2)}`;
const short = (s: string) => s ? `${s.slice(0,5)}…${s.slice(-5)}` : "—";

export default function Home() {
  const { publicKey, connected } = useWallet();
  const [tab, setTab] = useState("Discover");
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [mint, setMint] = useState("");
  const [risk, setRisk] = useState<any>(null);
  const [walletData, setWalletData] = useState<any>(null);
  const [watch, setWatch] = useState<string[]>([]);
  const [alerts, setAlerts] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");

  const loadMarket = useCallback(async (q = "") => {
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/market${q ? `?q=${encodeURIComponent(q)}` : ""}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Unable to load market");
      setPairs(j.pairs || []); setLastUpdated(new Date().toLocaleTimeString());
    } catch (e) { setError(e instanceof Error ? e.message : "Market data unavailable"); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => { loadMarket(); const id = setInterval(() => loadMarket(), 45000); return () => clearInterval(id); }, [loadMarket]);
  useEffect(() => {
    if (publicKey) fetch(`/api/portfolio?address=${publicKey.toBase58()}`).then(r=>r.json()).then(setWalletData).catch(()=>setWalletData(null));
    else setWalletData(null);
  }, [publicKey]);

  const runRisk = async () => {
    setRisk(null);
    const r = await fetch(`/api/risk?mint=${encodeURIComponent(mint.trim())}`);
    const j = await r.json(); setRisk(j);
  };
  const runWallet = async () => {
    if (!publicKey) return;
    const r = await fetch(`/api/wallet-activity?address=${publicKey.toBase58()}`);
    setWalletData(await r.json());
  };
  const toggleWatch = (address: string) => setWatch(v => v.includes(address) ? v.filter(x=>x!==address) : [...v,address]);
  const filtered = useMemo(() => pairs.filter(p => !query || `${p.baseToken?.name} ${p.baseToken?.symbol}`.toLowerCase().includes(query.toLowerCase())), [pairs, query]);

  const stats = useMemo(() => ({
    tokens: pairs.length,
    volume: pairs.reduce((s,p)=>s+Number(p.volume?.h24||0),0),
    liquidity: pairs.reduce((s,p)=>s+Number(p.liquidity?.usd||0),0)
  }), [pairs]);

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="brand-icon"><Zap size={21}/></div><div><b>FOMO SCANNER <span>PRO</span></b><small>SOLANA INTELLIGENCE TERMINAL</small></div></div>
      <div className="top-actions"><span className="live"><i/> MARKET FEED</span><WalletMultiButton className="wallet-button"/></div>
    </header>
    <section className="hero">
      <div><div className="eyebrow">ON-CHAIN RESEARCH TERMINAL</div><h1>Find the signal.<br/><em>Filter the noise.</em></h1><p>Discover Solana tokens, inspect risk signals and monitor public wallet activity — before you make a decision.</p></div>
      <div className="hero-mark"><Activity size={78}/><span>MAINNET · SOLANA</span></div>
    </section>
    <nav className="tabs">{["Discover","Risk Scanner","Wallet","Watchlist"].map(t=><button key={t} onClick={()=>setTab(t)} className={tab===t?"active":""}>{t}</button>)}</nav>

    {tab==="Discover" && <>
      <section className="stats">
        <Stat label="PAIRS LOADED" value={String(stats.tokens)} icon={<Gem/>}/>
        <Stat label="24H VOLUME · LOADED PAIRS" value={fmt(stats.volume)} icon={<ChartNoAxesCombined/>}/>
        <Stat label="REPORTED LIQUIDITY" value={fmt(stats.liquidity)} icon={<Activity/>}/>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Token discovery</h2><p>Latest Solana token profiles and boosted-token pairs</p></div><button className="icon-btn" onClick={()=>loadMarket()} disabled={busy}><RefreshCw size={16}/></button></div>
        <div className="searchbar"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Filter loaded tokens by name or ticker"/><button onClick={()=>loadMarket(query)}>Search market</button></div>
        {error && <div className="notice warning"><AlertTriangle size={17}/>{error}</div>}
        <div className="table-wrap"><table><thead><tr><th>TOKEN</th><th>PRICE</th><th>LIQUIDITY</th><th>24H VOLUME</th><th>24H</th><th>TOOLS</th></tr></thead>
          <tbody>{filtered.map((p:any,i:number)=><tr key={p.pairAddress||p.baseToken?.address||i}>
            
<td>
  <Link
    href={`/token/${encodeURIComponent(p.baseToken?.address || "")}`}
    className="token-cell"
    style={{
      color: "inherit",
      textDecoration: "none",
      display: "flex",
      flexDirection: "column",
      cursor: "pointer"
    }}
  >
    <b>{p.baseToken?.name || "Unknown"}</b>
    <small>
      {p.baseToken?.symbol || "—"} ·{" "}
      {short(p.baseToken?.address || "")}
    </small>
    <small style={{ color: "#38bdf8" }}>
      View token analysis →
    </small>
  </Link>
</td>
<small>{p.baseToken?.symbol||"—"} · {short(p.baseToken?.address||"")}</small></div></td>
            <td>{p.priceUsd ? `$${Number(p.priceUsd).toPrecision(5)}` : "—"}</td>
            <td>{fmt(Number(p.liquidity?.usd||0))}</td><td>{fmt(Number(p.volume?.h24||0))}</td>
            <td className={Number(p.priceChange?.h24)>=0?"positive":"negative"}>{p.priceChange?.h24!=null?`${Number(p.priceChange.h24).toFixed(2)}%`:"—"}</td>
            <td><div className="row-actions"><button title="Watch token" onClick={()=>toggleWatch(p.baseToken?.address)}><Eye size={15}/></button><button title="Scan risk" onClick={()=>{setMint(p.baseToken?.address||"");setTab("Risk Scanner")}}><ShieldCheck size={15}/></button><a title="Open FOMO" href="https://fomo.family/" target="_blank" rel="noreferrer"><ExternalLink size={15}/></a></div></td>
          </tr>)}</tbody></table>{!filtered.length && <div className="empty">{busy?"Loading market data…":"No pairs returned. Refresh or search another token."}</div>}</div>
        <div className="footnote">Source: DexScreener public API · Refreshed {lastUpdated||"—"} · Data may be delayed or incomplete.</div>
      </section>
    </>}

    {tab==="Risk Scanner" && <section className="panel">
      <div className="panel-head"><div><h2><ShieldCheck/> Rug & risk scanner</h2><p>Combines public RugCheck report fields with DEX liquidity snapshots.</p></div></div>
      <div className="searchbar"><Search size={17}/><input value={mint} onChange={e=>setMint(e.target.value)} placeholder="Paste Solana token mint address"/><button onClick={runRisk} disabled={!mint.trim()}>Analyze</button></div>
      {risk && <div className="risk-results">
        {risk.error?<div className="notice warning">{risk.error}</div>:<>
          <div className="risk-score"><span>RUGCHECK SCORE</span><b>{risk.rugcheckScore??"Unavailable"}</b><small>Provider score; not a probability of safety.</small></div>
          <h3>Warnings ({risk.warnings?.length||0})</h3>{risk.warnings?.map((x:string,i:number)=><div className="notice warning" key={i}><AlertTriangle size={16}/>{x}</div>)}
          <h3>Reported risks ({risk.risks?.length||0})</h3>{risk.risks?.length?risk.risks.map((x:string,i:number)=><div className="risk-line" key={i}>{x}</div>):<p className="muted">No risk items returned by provider. This does not mean the token is safe.</p>}
          <p className="footnote">{risk.disclaimer}</p>
        </>}
      </div>}
      <div className="notice info"><CircleHelp size={17}/>Always independently verify mint/freeze authority, liquidity ownership, holder concentration, pool lock status and sellability. No automated scanner can guarantee a token is safe.</div>
    </section>}

    {tab==="Wallet" && <section className="panel">
      <div className="panel-head"><div><h2><Wallet/> Wallet portfolio</h2><p>Read-only public balance and SPL token-account viewer.</p></div><button className="secondary" onClick={runWallet} disabled={!connected}>Refresh</button></div>
      {!connected?<div className="empty">Connect a Solana wallet above to view its public on-chain balances.</div>:<>
        <div className="wallet-address">{publicKey?.toBase58()}</div>
        {walletData?.error?<div className="notice warning">{walletData.error}</div>:walletData&&<><div className="balance-card"><span>SOL BALANCE</span><b>{walletData.sol?.toFixed(5)??"—"} SOL</b></div><h3>Token accounts</h3><div className="token-list">{(walletData.tokens||[]).map((t:any)=><div key={t.mint}><b>{t.amount}</b><small>{t.mint}</small></div>)}</div><p className="footnote">Token USD values are not estimated without a verified price feed. This app does not custody funds or initiate transfers.</p></>}
      </>}
      <div className="notice info">Wallet Standard discovery supports compatible installed Solana wallets. Your private key and recovery phrase never leave your wallet.</div>
    </section>}

    {tab==="Watchlist" && <section className="panel"><div className="panel-head"><div><h2><Eye/> Watchlist</h2><p>Saved locally in this browser session.</p></div></div>{watch.length?watch.map(a=><div className="watch-row" key={a}><code>{a}</code><button onClick={()=>toggleWatch(a)}>Remove</button></div>):<div className="empty">Use the eye icon on any discovered token to add it here.</div>}</section>}

    <section className="bottom-grid">
      <div className="panel compact"><h3><Bell/> Alert center</h3><p>Browser alerts can be enabled for this session. Price and rug alerts require a monitored token and a running browser tab.</p><button className="secondary" onClick={async()=>{if("Notification" in window){const p=await Notification.requestPermission();setAlerts(p==="granted")}else setAlerts(false)}}>{alerts?"Alert permission enabled / request":"Enable browser notifications"}</button></div>
      <div className="panel compact"><h3><ExternalLink/> FOMO companion</h3><p>Open FOMO Family separately. Token-specific deep links and private trading APIs are not assumed or fabricated.</p><a className="primary-link" href="https://fomo.family/" target="_blank" rel="noreferrer">Open FOMO Family <ArrowUpRight size={16}/></a></div>
    </section>
    <footer><span>FOMO SCANNER PRO · Independent research tool</span><span>Not affiliated with FOMO Family or DexScreener.</span></footer>
  </main>;
}

function Stat({label,value,icon}:{label:string,value:string,icon:React.ReactNode}) {
  return <div className="stat"><div className="stat-icon">{icon}</div><span>{label}</span><b>{value}</b></div>;
}
