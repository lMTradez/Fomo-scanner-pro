
"use client";

import { useEffect, useState } from "react";

type Activity = {
  signature: string;
  time: string | null;
  status: string;
  solChange: number | null;
  tokenChanges: { mint: string; change: number }[];
};

type WalletData = {
  wallet: string;
  transactionsChecked: number;
  recentSignatures: number;
  lookupErrors: { signature: string; error: string }[];
  activity: Activity[];
  disclaimer: string;
};

export default function SmartMoneyPage() {
  const [wallet, setWallet] = useState("");
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function trackWallet() {
    if (!wallet.trim()) {
      setError("Enter a Solana wallet address.");
      return;
    }

    setLoading(true);
    setError("");
    setData(null);

    try {
      const response = await fetch(
        `/api/smart-money?wallet=${encodeURIComponent(wallet.trim())}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load wallet.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#080b12] text-white p-5">
      <div className="max-w-5xl mx-auto space-y-6">

        <header className="flex items-center justify-between">
          <div>
            <p className="text-cyan-400 text-sm font-bold tracking-widest">
              FOMO SCANNER PRO
            </p>
            <h1 className="text-3xl font-black mt-1">
              Smart Money
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              Track Solana wallet activity.
            </p>
          </div>
          <span className="text-xs border border-cyan-500/40 text-cyan-300 rounded-full px-3 py-2">
            LIVE TRACKER
          </span>
        </header>

        <section className="bg-[#111827] border border-gray-800 rounded-2xl p-5">
          <h2 className="font-bold text-lg mb-2">
            Track a wallet
          </h2>
          <p className="text-gray-400 text-sm mb-4">
            Enter a public Solana wallet address.
          </p>

          <input
            value={wallet}
            onChange={(e) => setWallet(e.target.value)}
            placeholder="Paste Solana wallet address..."
            className="w-full bg-[#080b12] border border-gray-700 rounded-xl p-4 text-sm outline-none focus:border-cyan-400"
          />

          <button
            onClick={trackWallet}
            disabled={loading}
            className="w-full mt-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-black font-bold p-4"
          >
            {loading ? "Analyzing wallet..." : "Track Wallet"}
          </button>

          {error && (
            <p className="text-red-400 text-sm mt-3">{error}</p>
          )}
        </section>

        {data && (
          <>
            <section className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
                <p className="text-gray-400 text-xs">Transactions checked</p>
                <p className="text-2xl font-black mt-2">
                  {data.transactionsChecked}
                </p>
              </div>

              <div className="bg-[#111827] border border-gray-800 rounded-xl p-4">
                <p className="text-gray-400 text-xs">Recent signatures</p>
                <p className="text-2xl font-black mt-2">
                  {data.recentSignatures}
                </p>
              </div>

              <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 col-span-2 md:col-span-1">
                <p className="text-gray-400 text-xs">Lookup errors</p>
                <p className="text-2xl font-black mt-2">
                  {data.lookupErrors.length}
                </p>
              </div>
            </section>

            <section className="bg-[#111827] border border-gray-800 rounded-2xl p-5">
              <h2 className="font-bold text-lg mb-3">
                Wallet activity
              </h2>

              <p className="text-gray-500 text-xs break-all mb-4">
                {data.wallet}
              </p>

              {data.activity.length === 0 ? (
                <p className="text-gray-400 text-sm">
                  No transaction activity found.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.activity.map((item) => (
                    <article
                      key={item.signature}
                      className="border border-gray-800 rounded-xl p-4"
                    >
                      <div className="flex justify-between gap-3">
                        <span className="text-green-400 text-xs font-bold">
                          {item.status}
                        </span>
                        <span className="text-gray-500 text-xs">
                          {item.time
                            ? new Date(item.time).toLocaleString()
                            : "Time unavailable"}
                        </span>
                      </div>

                      <p className="text-xs text-gray-500 break-all mt-3">
                        {item.signature}
                      </p>

                      <div className="mt-3">
                        <p className="text-sm font-bold">
                          SOL change: {item.solChange ?? "Unavailable"}
                        </p>
                      </div>

                      {item.tokenChanges.map((change, index) => (
                        <div
                          key={`${change.mint}-${index}`}
                          className="mt-3 bg-[#080b12] rounded-lg p-3"
                        >
                          <p className="text-xs text-gray-400 break-all">
                            Token: {change.mint}
                          </p>
                          <p className={
                            change.change > 0
                              ? "text-green-400 text-sm font-bold mt-1"
                              : "text-red-400 text-sm font-bold mt-1"
                          }>
                            {change.change > 0 ? "+" : ""}
                            {change.change.toFixed(6)}
                          </p>
                        </div>
                      ))}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <p className="text-gray-500 text-xs leading-5">
          Wallet balance changes can include transfers and are not
          necessarily trades. This tracker does not establish
          profitability or guarantee future performance.
        </p>

      </div>
    </main>
  );
}
