import { readFile } from "node:fs/promises";
import type { TokenSnapshot } from "./types.ts";

type Json = Record<string, unknown>;
const asObj = (v: unknown): Json => (v && typeof v === "object" ? v as Json : {});
const num = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => typeof v === "string" && v.length ? v : null;

async function getJson(url: string, headers: Record<string, string>): Promise<Json> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { ...headers, accept: "application/json" } });
  if (!res.ok) throw new Error(`CoinGecko ${res.status} for ${new URL(url).pathname}`);
  return asObj(await res.json());
}

const authority = (v: unknown): string | null => {
  const raw = str(v);
  if (!raw || raw.toLowerCase() === "no" || raw.toLowerCase() === "none") return null;
  if (raw.toLowerCase() === "yes") return "active (reported by CoinGecko)";
  if (raw.toLowerCase() === "unknown") return "unknown (reported by CoinGecko)";
  return raw;
};
function poolStats(included: unknown): { liquidity: number | null; volume: number | null; count: number | null; ageDays: number | null; priceChange24hPct: number | null } {
  const pools = Array.isArray(included) ? included.map(asObj) : [];
  if (!pools.length) return { liquidity: null, volume: null, count: null, ageDays: null, priceChange24hPct: null };
  let liquidity = 0, volume = 0, oldest: number | null = null;
  for (const pool of pools) {
    const a = asObj(pool.attributes);
    liquidity += num(a.reserve_in_usd) ?? 0;
    volume += num(asObj(a.volume_usd).h24) ?? 0;
    const created = str(a.pool_created_at);
    if (created) {
      const days = (Date.now() - Date.parse(created)) / 86_400_000;
      if (Number.isFinite(days)) oldest = Math.max(oldest ?? 0, days);
    }
  }
  const first = asObj(pools[0]?.attributes);
  return { liquidity: liquidity || null, volume: volume || null, count: pools.length, ageDays: oldest,
    priceChange24hPct: num(asObj(first.price_change_percentage).h24) };
}

export async function fetchSnapshot(mint: string): Promise<TokenSnapshot> {
  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  // With a key: CoinGecko Onchain endpoints (pro or demo plan).
  // Without a key: the same onchain data via the public GeckoTerminal
  // API (CoinGecko's onchain product; identical paths minus /onchain).
  // Sample fixtures are only a last resort when live data is unreachable.
  const keyType = process.env.COINGECKO_KEY_TYPE?.trim().toLowerCase();
  const base = (process.env.COINGECKO_BASE_URL
    ?? (apiKey ? "https://pro-api.coingecko.com/api/v3" : "https://api.geckoterminal.com/api/v2")).replace(/\/$/, "");
  const prefix = apiKey ? "/onchain" : "";
  const headers: Record<string, string> = apiKey
    ? { [keyType === "demo" ? "x-cg-demo-api-key" : "x-cg-pro-api-key"]: apiKey }
    : {};
  const paths = {
    info: `${prefix}/networks/solana/tokens/${mint}/info`,
    token: `${prefix}/networks/solana/tokens/${mint}?include=top_pools`,
    holders: `${prefix}/networks/solana/tokens/${mint}/top_holders`,
  };
  const warnings: string[] = apiKey ? []
    : ["No CoinGecko API key set; live data via public GeckoTerminal (CoinGecko Onchain) endpoints."];
  const endpoints: string[] = [];
  const load = async (path: string): Promise<Json> => {
    endpoints.push(path);
    try { return await getJson(`${base}${path}`, headers); }
    catch (error) { warnings.push(error instanceof Error ? error.message : String(error)); return {}; }
  };
  const [infoRaw, tokenRaw, holdersRaw] = await Promise.all([load(paths.info), load(paths.token), load(paths.holders)]);
  if (!Object.keys(infoRaw).length && !Object.keys(tokenRaw).length) {
    const raw = await readFile(new URL("../fixtures/sample.json", import.meta.url), "utf8");
    const sample = JSON.parse(raw) as TokenSnapshot;
    return { ...sample, mint, fetchedAt: new Date().toISOString(),
      warnings: [...warnings, "Live onchain data unreachable; showing clearly labeled sample fixture data."] };
  }
  const info = asObj(asObj(infoRaw.data).attributes);
  const token = asObj(asObj(tokenRaw.data).attributes);
  const pools = poolStats(tokenRaw.included);
  const holderAttrs = asObj(asObj(holdersRaw.data).attributes);
  const holderRows = Array.isArray(holderAttrs.holders) ? holderAttrs.holders.map(asObj)
    : Array.isArray(holdersRaw.data) ? holdersRaw.data.map(asObj) : [];
  const holderPcts = holderRows.filter((h) => !/\b(lp|liquidity|pool)\b/i.test(str(h.label) ?? ""))
    .map((h) => {
      const a = asObj(h.attributes);
      return num(h.percentage) ?? num(a.percentage) ?? num(a.percent);
    }).filter((v): v is number => v !== null).sort((a, b) => b - a);
  const distributionTop10 = num(asObj(asObj(info.holders).distribution_percentage).top_10);

  return {
    mint,
    name: str(info.name) ?? str(token.name) ?? "Unknown Solana token",
    symbol: str(info.symbol) ?? str(token.symbol) ?? "UNKNOWN",
    priceUsd: num(token.price_usd),
    priceChange24hPct: pools.priceChange24hPct ?? num(asObj(token.price_change_percentage).h24),
    liquidityUsd: pools.liquidity ?? num(token.total_reserve_in_usd),
    volume24hUsd: pools.volume ?? num(asObj(token.volume_usd).h24),
    marketCapUsd: num(token.market_cap_usd) ?? num(token.fdv_usd),
    gtScore: num(info.gt_score),
    mintAuthority: authority(info.mint_authority),
    freezeAuthority: authority(info.freeze_authority),
    topHolderPct: holderPcts[0] ?? null,
    top10HolderPct: holderPcts.length ? holderPcts.slice(0, 10).reduce((a, b) => a + b, 0) : distributionTop10,
    poolCount: pools.count,
    oldestPoolAgeDays: pools.ageDays,
    sourceMode: "live",
    fetchedAt: new Date().toISOString(),
    endpoints,
    warnings,
  };
}
