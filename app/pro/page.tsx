
"use client";

import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CandlestickChart,
  CircleDollarSign,
  LockKeyhole,
  ShieldCheck,
  Signal,
  TrendingUp,
  Waves,
} from "lucide-react";

export default function ProTerminal() {
  return (
    <main className="min-h-screen bg-[#070b12] text-white">
      <div className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(#183047 1px, transparent 1px), linear-gradient(90deg, #183047 1px, transparent 1px)",
          backgroundSize: "35px 35px",
        }}
      />

      <div className="relative mx-auto max-w-7xl p-4 md:p-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-2 text-emerald-400">
              <Activity size={20} />
              <span className="text-xs font-bold tracking-[0.25em]">
                FOMO PRO
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-tight">
              Trading Terminal
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Private futures analysis workstation
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
            <LockKeyhole size={17} className="text-emerald-400" />
            <span className="text-sm text-emerald-300">
              Owner Workspace
            </span>
          </div>
        </header>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          {[
            { name: "NASDAQ 100", symbol: "NQ", icon: TrendingUp },
            { name: "S&P 500", symbol: "ES", icon: BarChart3 },
          ].map((market) => (
            <div key={market.symbol}
              className="rounded-2xl border border-white/10 bg-[#101925]/90 p-5 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">{market.name}</p>
                  <h2 className="mt-1 text-2xl font-bold">{market.symbol}</h2>
                </div>
                <market.icon className="text-emerald-400" size={28} />
              </div>
              <div className="mt-8 rounded-xl border border-white/10 bg-[#080e17] p-6 text-center">
                <CandlestickChart className="mx-auto text-slate-500" size={32} />
                <p className="mt-3 text-sm text-slate-300">
                  Market chart connection pending
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  No simulated prices displayed as live data
                </p>
              </div>
            </div>
          ))}
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-[#101925] p-5">
          <div className="flex items-center gap-2">
            <Signal className="text-emerald-400" size={20} />
            <h2 className="text-lg font-bold">FOMO Signal Engine</h2>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <ArrowUp className="text-emerald-400" />
              <h3 className="mt-3 font-bold text-emerald-400">LONG</h3>
              <p className="mt-1 text-xs text-slate-400">
                Awaiting confirmation
              </p>
            </div>

            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5">
              <ArrowDown className="text-red-400" />
              <h3 className="mt-3 font-bold text-red-400">SHORT</h3>
              <p className="mt-1 text-xs text-slate-400">
                Awaiting confirmation
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#080e17] p-5">
              <Waves className="text-slate-400" />
              <h3 className="mt-3 font-bold">NO TRADE</h3>
              <p className="mt-1 text-xs text-slate-400">
                Default until data is connected
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#101925] p-5">
            <h2 className="font-bold">Prediction Breakdown</h2>
            <div className="mt-5 space-y-4 text-sm text-slate-400">
              <p>Trend analysis — Awaiting data</p>
              <p>VWAP — Awaiting data</p>
              <p>RSI / MACD — Awaiting data</p>
              <p>Volume — Awaiting data</p>
              <p>Market structure — Awaiting data</p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#101925] p-5">
            <h2 className="font-bold">Risk Management</h2>
            <div className="mt-5 space-y-4 text-sm text-slate-400">
              <p>Entry — Not calculated</p>
              <p>Stop loss — Not calculated</p>
              <p>Take profit — Not calculated</p>
              <p>Risk / reward — Not calculated</p>
              <div className="flex items-center gap-2 pt-2 text-emerald-400">
                <ShieldCheck size={18} />
                Paper trading first
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-8 flex items-center justify-center gap-2 pb-6 text-xs text-slate-500">
          <CircleDollarSign size={15} />
          FOMO PRO · Private Trading Workspace
        </footer>
      </div>
    </main>
  );
}
