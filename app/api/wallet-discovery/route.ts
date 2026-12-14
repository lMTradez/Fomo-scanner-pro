
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const HELIUS_API_KEY = process.env.HELIUS_API_KEY;

const RPC_URL = HELIUS_API_KEY
  ? `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`
  : null;

export async function GET(request: Request) {
  try {
    if (!RPC_URL) {
      return NextResponse.json(
        { error: "Helius API key is not configured." },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const mint = searchParams.get("mint")?.trim();

    if (!mint || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) {
      return NextResponse.json(
        { error: "Please provide a valid Solana token mint." },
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
        throw new Error(`Helius HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error.message || "Helius RPC error.");
      }

      return data.result;
    };

    const signatures = await rpc("getSignaturesForAddress", [
      mint,
      { limit: 20, commitment: "confirmed" }
    ]);

    if (!Array.isArray(signatures)) {
      throw new Error("Invalid transaction signature response.");
    }

    const transactions = await Promise.all(
      signatures.slice(0, 15).map(async (item: any) => {
        try {
          const tx = await rpc("getTransaction", [
            item.signature,
            {
              encoding: "jsonParsed",
              commitment: "confirmed",
              maxSupportedTransactionVersion: 1
            }
          ]);

          if (!tx || tx.meta?.err) return null;

          const before = tx.meta?.preTokenBalances || [];
          const after = tx.meta?.postTokenBalances || [];

          const owners = new Set<string>();

          [...before, ...after].forEach((balance: any) => {
            if (balance.mint === mint && balance.owner) {
              owners.add(balance.owner);
            }
          });

          const changes: any[] = [];

          for (const owner of owners) {
            const oldAmount = before
              .filter(
                (b: any) =>
                  b.mint === mint && b.owner === owner
              )
              .reduce(
                (sum: number, b: any) =>
                  sum + Number(b.uiTokenAmount?.uiAmountString || 0),
                0
              );

            const newAmount = after
              .filter(
                (b: any) =>
                  b.mint === mint && b.owner === owner
              )
              .reduce(
                (sum: number, b: any) =>
                  sum + Number(b.uiTokenAmount?.uiAmountString || 0),
                0
              );

            const change = newAmount - oldAmount;

            if (change !== 0) {
              changes.push({ wallet: owner, change });
            }
          }

          return {
            signature: item.signature,
            time: item.blockTime
              ? new Date(item.blockTime * 1000).toISOString()
              : null,
            changes
          };
        } catch {
          return null;
        }
      })
    );

    const walletMap = new Map<string, any>();

    for (const tx of transactions) {
      if (!tx) continue;

      for (const change of tx.changes) {
        const existing = walletMap.get(change.wallet) || {
          wallet: change.wallet,
          activityCount: 0,
          netTokenChange: 0,
          increases: 0,
          decreases: 0,
          transactions: []
        };

        existing.activityCount++;
        existing.netTokenChange += change.change;

        if (change.change > 0) {
          existing.increases++;
        } else {
          existing.decreases++;
        }

        existing.transactions.push({
          signature: tx.signature,
          time: tx.time,
          change: change.change
        });

        walletMap.set(change.wallet, existing);
      }
    }

    const wallets = Array.from(walletMap.values()).sort(
      (a, b) => b.activityCount - a.activityCount
    );

    return NextResponse.json({
      mint,
      signaturesFound: signatures.length,
      transactionsChecked: signatures.slice(0, 15).length,
      walletsDiscovered: wallets.length,
      wallets,
      disclaimer:
        "Discovered wallets are candidates based on token balance changes. Changes may include transfers and do not prove profitable trading.",
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Wallet discovery temporarily unavailable."
      },
      { status: 502 }
    );
  }
}
