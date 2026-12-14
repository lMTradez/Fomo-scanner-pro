
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const HELIUS_API_KEY = process.env.HELIUS_API_KEY;
const RPC_URL = HELIUS_API_KEY
  ? `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`
  : "https://api.mainnet-beta.solana.com";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const wallet = searchParams.get("wallet")?.trim();

    if (!wallet || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet)) {
      return NextResponse.json(
        { error: "Please provide a valid Solana wallet address." },
        { status: 400 }
      );
    }

    const rpc = async (method: string, params: any[]) => {
      const response = await fetch(RPC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params
        })
      });

      if (!response.ok) {
        throw new Error(`Solana RPC HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || "Solana RPC error.");
      }

      return data.result;
    };

    const signatures = await rpc("getSignaturesForAddress", [
      wallet,
      { limit: 20, commitment: "confirmed" }
    ]);

    if (!Array.isArray(signatures)) {
      throw new Error("Solana returned an invalid signature response.");
    }

    const results = await Promise.all(
      signatures.slice(0, 10).map(async (item: any) => {
        try {
          const tx = await rpc("getTransaction", [
            item.signature,
            {
              encoding: "jsonParsed",
              commitment: "confirmed",
              maxSupportedTransactionVersion: 1
            }
          ]);

          if (!tx) {
            return {
              signature: item.signature,
              error: "Transaction details unavailable from RPC."
            };
          }

          const keys = tx.transaction?.message?.accountKeys || [];

          const walletIndex = keys.findIndex((key: any) => {
            const address =
              typeof key === "string" ? key : key.pubkey;
            return address === wallet;
          });

          const meta = tx.meta;
          let solChange = null;

          if (meta && walletIndex >= 0) {
            solChange =
              (meta.postBalances[walletIndex] -
                meta.preBalances[walletIndex]) /
              1_000_000_000;
          }

          const changes: any[] = [];

          if (meta) {
            const mints = Array.from(
              new Set(
                [
                  ...(meta.preTokenBalances || []),
                  ...(meta.postTokenBalances || [])
                ].map((balance: any) => balance.mint)
              )
            );

            for (const mint of mints) {
              const before = (meta.preTokenBalances || [])
                .filter(
                  (balance: any) =>
                    balance.mint === mint &&
                    balance.owner === wallet
                )
                .reduce(
                  (sum: number, balance: any) =>
                    sum +
                    Number(
                      balance.uiTokenAmount?.uiAmountString || 0
                    ),
                  0
                );

              const after = (meta.postTokenBalances || [])
                .filter(
                  (balance: any) =>
                    balance.mint === mint &&
                    balance.owner === wallet
                )
                .reduce(
                  (sum: number, balance: any) =>
                    sum +
                    Number(
                      balance.uiTokenAmount?.uiAmountString || 0
                    ),
                  0
                );

              const change = after - before;

              if (change !== 0) {
                changes.push({ mint, change });
              }
            }
          }

          return {
            signature: item.signature,
            time: item.blockTime
              ? new Date(item.blockTime * 1000).toISOString()
              : null,
            status: meta?.err ? "Failed" : "Successful",
            solChange,
            tokenChanges: changes
          };
        } catch (error) {
          return {
            signature: item.signature,
            error:
              error instanceof Error
                ? error.message
                : "Transaction lookup failed."
          };
        }
      })
    );

    const activity = results.filter(
      (result: any) => !result.error
    );

    const lookupErrors = results.filter(
      (result: any) => result.error
    );

    return NextResponse.json({
      wallet,
      recentSignatures: signatures.length,
      transactionsRequested: Math.min(signatures.length, 10),
      transactionsChecked: activity.length,
      lookupErrors,
      activity,
      disclaimer:
        "Wallet activity is not proof of profitable trading or smart-money status. Balance changes may include transfers, not just trades.",
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Smart Money data temporarily unavailable."
      },
      { status: 502 }
    );
  }
}
