import type { TokenSnapshot } from "./types.ts";

async function rpc(method: string, params: unknown[]): Promise<unknown> {
  const url = process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";
  const res = await fetch(url, {
    method: "POST", headers: { "content-type": "application/json" },
    signal: AbortSignal.timeout(4000), body: JSON.stringify({ jsonrpc: "2.0", id: "tailguard", method, params }),
  });
  if (!res.ok) throw new Error(`Solana RPC ${res.status}`);
  const body = await res.json() as { result?: unknown; error?: { message?: string } };
  if (body.error) throw new Error(body.error.message ?? "Solana RPC error");
  return body.result;
}

/** Cross-check CoinGecko authority fields against Solana account state. */
export async function crossCheckAuthorities(snapshot: TokenSnapshot): Promise<TokenSnapshot> {
  try {
    const result = await rpc("getAccountInfo", [snapshot.mint, { encoding: "jsonParsed", commitment: "confirmed" }]) as {
      value?: { data?: { parsed?: { info?: { mintAuthority?: string | null; freezeAuthority?: string | null } } } };
    };
    const info = result.value?.data?.parsed?.info;
    if (!info) return { ...snapshot, warnings: [...snapshot.warnings, "Solana RPC did not return parsed mint info."] };
    const warnings = [...snapshot.warnings];
    if ((info.mintAuthority ?? null) !== snapshot.mintAuthority) warnings.push("Mint authority differs between CoinGecko and Solana RPC; RPC value used.");
    if ((info.freezeAuthority ?? null) !== snapshot.freezeAuthority) warnings.push("Freeze authority differs between CoinGecko and Solana RPC; RPC value used.");
    return { ...snapshot, mintAuthority: info.mintAuthority ?? null, freezeAuthority: info.freezeAuthority ?? null, warnings };
  } catch (error) {
    return { ...snapshot, warnings: [...snapshot.warnings, `Solana RPC cross-check unavailable: ${error instanceof Error ? error.message : String(error)}`] };
  }
}
