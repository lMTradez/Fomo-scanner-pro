
import { NextResponse } from "next/server";

export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mint = searchParams.get("mint")?.trim();

    if (!mint) {
      return NextResponse.json(
        { error: "Please provide a token mint address." },
        { status: 400 }
      );
    }

    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) {
      return NextResponse.json(
        { error: "Invalid Solana token mint address." },
        { status: 400 }
      );
    }

    const [rugResponse, dexResponse] = await Promise.all([
      fetch(`https://api.rugcheck.xyz/v1/tokens/${mint}/report`, {
        cache: "no-store",
      }),
      fetch(`https://api.dexscreener.com/latest/dex/tokens/${mint}`, {
        cache: "no-store",
      }),
    ]);

    if (!rugResponse.ok) {
      throw new Error(
        `RugCheck report unavailable (HTTP ${rugResponse.status}).`
      );
    }

    const rug = await rugResponse.json();

    const dex = dexResponse.ok ? await dexResponse.json() : {};
    const pairs = (dex.pairs || [])
      .filter((p: any) => p.chainId === "solana")
      .sort(
        (a: any, b: any) =>
          Number(b.liquidity?.usd || 0) -
          Number(a.liquidity?.usd || 0)
      );

    const pair = pairs[0];

    const warnings = (rug.warnings || []).map(
      (w: any) => typeof w === "string" ? w : w.name || w.description || JSON.stringify(w)
    );

    const risks = (rug.risks || []).map(
      (r: any) => typeof r === "string" ? r : r.name || r.description || JSON.stringify(r)
    );

    return NextResponse.json({
      mint,
      token: rug.tokenMeta || pair?.baseToken || null,
      rugcheckScore: rug.score ?? null,
      scoreNormalized: rug.score_normalised ?? null,
      warnings,
      risks,
      liquidity: pair?.liquidity?.usd ?? null,
      volume24h: pair?.volume?.h24 ?? null,
      marketCap: pair?.marketCap ?? pair?.fdv ?? null,
      priceUsd: pair?.priceUsd ?? null,
      disclaimer:
        "Provider data only. A low risk score does not guarantee safety. Always independently verify token authorities, holders, liquidity and sellability.",
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Risk analysis unavailable.",
      },
      { status: 502 }
    );
  }
}
