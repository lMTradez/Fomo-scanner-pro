
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const RPC_URL = "https://api.mainnet-beta.solana.com";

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
        throw new Error("Solana network request failed.");
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || "Solana RPC error.");
      }

      return data.result;
    };

    const signatures = await rpc("getSignaturesForAddress", [
      wallet,
      { limit: 20 }
    ]);

    const transactions = await Promise.all(
      signatures.slice(0, 10).map(async (item: any) => {
        try {
          const tx = await rpc("getTransaction", [
            item.signature,
            {
              encoding: "jsonParsed",
              maxSupportedTransactionVersion: 0
            }
          ]);

          if (!tx) {
  return {
    signature: item.signature,
    error: "Transaction details unavailable from RPC."
  };
}

          const keys = tx.transaction.message.accountKeys || [];
          const walletIndex = keys.findIndex(
            (key: any) =>
              (typeof key === "string" ? key : key.pubkey) === wallet
          );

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
            const balances = [
              ...(meta.preTokenBalances || []),
              ...(meta.postTokenBalances || [])
            ];

            const mints = Array.from(
              new Set(balances.map((b: any) => b.mint))
            );

            for (const mint of mints) {
              const before = (meta.preTokenBalances || [])
                .filter(
                  (b: any) => b.mint === mint && b.owner === wallet
                )
                .reduce(
                  (sum: number, b: any) =>
                    sum + Number(b.uiTokenAmount?.uiAmount || 0),
                  0
                );

              const after = (meta.postTokenBalances || [])
                .filter(
                  (b: any) => b.mint === mint && b.owner === wallet
                )
                .reduce(
                  (sum: number, b: any) =>
                    sum + Number(b.uiTokenAmount?.uiAmount || 0),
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
            status: item.err ? "Failed" : "Successful",
            solChange,
            tokenChanges: changes
          };
} catch (error) {
  return {
    signature: item.signature,
    error:
      error instanceof Error
        ? error.message
        : "Transaction lookup failed."  };
      })
    );

    const activity = transactions.filter(Boolean);

    const activity = transactions.filter(Boolean);

    return NextResponse.json({
      wallet,
      transactionsChecked: activity.length,
      recentSignatures: signatures.length,
      activity,
      disclaimer:
        "Wallet activity data is not proof of profitable trading or smart-money status. Token balance changes may include transfers, not just trades.",
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Smart Money data unavailable."
      },
      { status: 502 }
    );
  }
}
