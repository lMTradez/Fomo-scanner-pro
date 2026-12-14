
import { NextResponse } from "next/server";

export const revalidate = 30;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");

    let pairs: any[] = [];

    if (query) {
      const response = await fetch(
        `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(query)}`,
        { next: { revalidate: 30 } }
      );

      if (!response.ok) {
        throw new Error("DexScreener search unavailable");
      }

      const data = await response.json();

      pairs = (data.pairs || []).filter(
        (pair: any) => pair.chainId === "solana"
      );
    } else {
      const [profilesResponse, boostsResponse] =
        await Promise.all([
          fetch(
            "https://api.dexscreener.com/token-profiles/latest/v1",
            { next: { revalidate: 30 } }
          ),
          fetch(
            "https://api.dexscreener.com/token-boosts/latest/v1",
            { next: { revalidate: 30 } }
          ),
        ]);

      if (!profilesResponse.ok || !boostsResponse.ok) {
        throw new Error("Token discovery provider unavailable");
      }

      const [profiles, boosts] = await Promise.all([
        profilesResponse.json(),
        boostsResponse.json(),
      ]);

      const addresses = Array.from(
        new Set(
          [...(profiles || []), ...(boosts || [])]
            .filter((token: any) => token.chainId === "solana")
            .map((token: any) => token.tokenAddress)
            .filter(Boolean)
        )
      ).slice(0, 30);

      if (addresses.length) {
        const response = await fetch(
          `https://api.dexscreener.com/tokens/v1/solana/${addresses.join(",")}`,
          { next: { revalidate: 30 } }
        );

        if (!response.ok) {
          throw new Error("Unable to retrieve token prices");
        }

        pairs = await response.json();
      }
    }

    pairs.sort(
      (a, b) =>
        Number(b.volume?.h24 || 0) -
        Number(a.volume?.h24 || 0)
    );

    return NextResponse.json({
      pairs,
      count: pairs.length,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Market data unavailable",
        pairs: [],
      },
      { status: 502 }
    );
  }
}
