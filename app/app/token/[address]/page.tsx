
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Activity,
  ExternalLink,
  TrendingUp,
  Droplets,
  BarChart3
} from "lucide-react";

export default function TokenPage() {
  const params = useParams();
  const address = params.address as string;

  const [token, setToken] = useState<any>(null);
  const [risk, setRisk] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadToken() {
    if (!address) return;

    setLoading(true);
    setError("");

    try {
      const [marketResponse, riskResponse] = await Promise.all([
        fetch(
          `/api/market?q=${encodeURIComponent(address)}`,
          { cache: "no-store" }
        ),
        fetch(
          `/api/risk?mint=${encodeURIComponent(address)}`,
          { cache: "no-store" }
        )
      ]);

      const marketData = await marketResponse.json();
      const riskData = await riskResponse.json();

      if (!marketResponse.ok) {
        throw new Error(
          marketData.error || "Unable to load token market data."
        );
      }

      const pairs = (marketData.pairs || [])
        .filter(
          (p: any) =>
            p.chainId === "solana" &&
            p.baseToken?.address === address
        )
        .sort(
          (a: any, b: any) =>
            Number(b.liquidity?.usd || 0) -
            Number(a.liquidity?.usd || 0)
        );

      if (!pairs.length) {
        throw new Error(
          "No Solana trading pairs found for this token."
        );
      }

      setToken(pairs[0]);
      setRisk(riskData);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to load token."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadToken();
  }, [address]);

  const money = (n: any) => {
    const value = Number(n || 0);

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: value < 1 ? 8 : 2
    }).format(value);
  };

  const compact = (n: any) => {
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 2
    }).format(Number(n || 0));
  };

  if (loading) {
    return (
      <main className="shell">
        <div className="panel">
          Loading token intelligence...
        </div>
      </main>
    );
  }

  if (error || !token) {
    return (
      <main className="shell">
        <div className="panel">
          <Link href="/">← Back to Discover</Link>
          <h2>Unable to load token</h2>
          <p>{error || "Token information unavailable."}</p>
          <button onClick={loadToken}>Try again</button>
        </div>
      </main>
    );
  }

  const change = Number(token.priceChange?.h24 || 0);

  return (
    <main className="shell">
      <header className="topbar">
        <Link href="/" className="primary-link">
          <ArrowLeft size={18} /> Back to Scanner
        </Link>

        <span className="live">
          <i /> SOLANA TOKEN
        </span>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">
            INDIVIDUAL TOKEN INTELLIGENCE
          </div>

          <h1>
            {token.baseToken?.name || "Unknown Token"}
          </h1>

          <p>
            {token.baseToken?.symbol || "UNKNOWN"}
          </p>

          <div className="wallet-address">
            {address}
          </div>

          <button
            className="secondary"
            onClick={loadToken}
          >
            <RefreshCw size={15} /> Refresh analysis
          </button>
        </div>
      </section>

      <section className="stats">
        <div className="stat">
          <span>LIVE PRICE</span>
          <b>{money(token.priceUsd)}</b>
        </div>

        <div className="stat">
          <span>24H CHANGE</span>
          <b className={change >= 0 ? "positive" : "negative"}>
            {change.toFixed(2)}%
          </b>
        </div>

        <div className="stat">
          <span>MARKET CAP</span>
          <b>${compact(token.marketCap || token.fdv)}</b>
        </div>
      </section>

      <section className="stats">
        <div className="stat">
          <Droplets />
          <span>LIQUIDITY</span>
          <b>{money(token.liquidity?.usd)}</b>
        </div>

        <div className="stat">
          <BarChart3 />
          <span>24H VOLUME</span>
          <b>${compact(token.volume?.h24)}</b>
        </div>

        <div className="stat">
          <Activity />
          <span>TRANSACTIONS</span>
          <b>
            {compact(
              Number(token.txns?.h24?.buys || 0) +
              Number(token.txns?.h24?.sells || 0)
            )}
          </b>
        </div>
      </section>

<section className="panel">
  <div className="panel-head">
    <div>
      <h2>Live Market Chart</h2>
      <p>
        Real-time Solana trading pair · DexScreener
      </p>
    </div>
    <span className="live">
      <i /> LIVE
    </span>
  </div>

  {token.pairAddress ? (
    <div
      style={{
        width: "100%",
        height: "520px",
        overflow: "hidden",
        borderRadius: "12px",
        background: "#080b12"
      }}
    >
      <iframe
        key={token.pairAddress}
        title={`${token.baseToken?.symbol || "Token"} live market chart`}
        src={`https://dexscreener.com/solana/${token.pairAddress}?embed=1&loadChartSettings=0&trades=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&interval=15&chartType=price`}
        width="100%"
        height="100%"
        style={{
          border: 0,
          display: "block"
        }}
        allow="clipboard-write"
        loading="eager"
      />
    </div>
  ) : (
    <div className="empty">
      Live chart unavailable for this trading pair.
    </div>
  )}

  <p className="footnote">
    Live chart provided by DexScreener.
    Chart availability depends on an indexed trading pair.
  </p>
</section>

      <section className="panel">
        <h2>
          <ShieldCheck /> RugCheck risk analysis
        </h2>

        {risk?.error ? (
          <div className="notice warning">
            <AlertTriangle size={17} />
            {risk.error}
          </div>
        ) : risk ? (
          <>
            <div className="risk-score">
              <span>PROVIDER RUGCHECK SCORE</span>
              <b>{risk.rugcheckScore ?? "Unavailable"}</b>
              <small>
                Provider score, not a probability of safety.
              </small>
            </div>

            <h3>Warnings ({risk.warnings?.length || 0})</h3>

            {(risk.warnings || []).map(
              (warning: string, i: number) => (
                <div className="notice warning" key={i}>
                  <AlertTriangle size={16} />
                  {warning}
                </div>
              )
            )}

            <h3>Reported risks ({risk.risks?.length || 0})</h3>

            {(risk.risks || []).length ? (
              risk.risks.map((item: string, i: number) => (
                <div className="risk-line" key={i}>
                  {item}
                </div>
              ))
            ) : (
              <p className="muted">
                No risk items returned by provider.
                This does not guarantee safety.
              </p>
            )}
          </>
        ) : (
          <p>Risk information unavailable.</p>
        )}
      </section>

      <section className="panel">
        <h2>
          <TrendingUp /> Trading activity
        </h2>

        <div className="stats">
          <div className="stat">
            <span>24H BUYS</span>
            <b>{compact(token.txns?.h24?.buys)}</b>
          </div>

          <div className="stat">
            <span>24H SELLS</span>
            <b>{compact(token.txns?.h24?.sells)}</b>
          </div>

          <div className="stat">
            <span>PRICE CHANGE</span>
            <b className={change >= 0 ? "positive" : "negative"}>
              {change.toFixed(2)}%
            </b>
          </div>
        </div>

        <a
          className="primary-link"
          href={`https://dexscreener.com/solana/${address}`}
          target="_blank"
          rel="noreferrer"
        >
          View chart on DexScreener
          <ExternalLink size={16} />
        </a>
      </section>

      <section className="panel">
        <h3>Token information</h3>

        <p>
          <b>Token address:</b>
        </p>

        <code>{address}</code>

        <p>
          <b>DEX:</b> {token.dexId || "Unknown"}
        </p>

        <p>
          <b>Trading pair:</b>{" "}
          {token.quoteToken?.symbol || "Unknown"}
        </p>

        <p className="footnote">
          Market data is supplied by DexScreener.
          Risk data is supplied by RugCheck.
          This page is a research tool, not a guarantee
          of token safety or investment performance.
        </p>
      </section>
    </main>
  );
}
