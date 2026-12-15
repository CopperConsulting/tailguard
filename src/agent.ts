import type { AgentReport, Evidence, TokenSnapshot } from "./types.ts";

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const isSolanaAddress = (value: string): boolean => BASE58.test(value.trim());

const money = (v: number | null): string =>
  v === null || !Number.isFinite(v) ? "not returned" : `$${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
// Token prices are often sub-cent (long-tail mints); 2dp would print $0.
const price = (v: number | null): string => {
  if (v === null || !Number.isFinite(v)) return "not returned";
  if (v !== 0 && Math.abs(v) < 0.01) return `$${Number(v.toPrecision(4)).toLocaleString("en-US", { maximumFractionDigits: 10 })}`;
  if (Math.abs(v) < 1) return `$${v.toLocaleString("en-US", { maximumFractionDigits: 6 })}`;
  return money(v);
};
const pct = (v: number | null): string =>
  v === null || !Number.isFinite(v) ? "not returned" : `${v.toFixed(2)}%`;

function grade(score: number): AgentReport["grade"] {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

export function analyzeSnapshot(snapshot: TokenSnapshot): AgentReport {
  if (!isSolanaAddress(snapshot.mint)) throw new Error("Invalid Solana mint address");
  let score = 30;
  const evidence: Evidence[] = [];
  const add = (claim: string, value: string, source: string, impact: number) => {
    score += impact;
    evidence.push({ claim, value, source, impact, verdict: impact > 2 ? "positive" : impact < -2 ? "risk" : "neutral" });
  };

  const liq = snapshot.liquidityUsd;
  add("Pool liquidity", money(liq), "CoinGecko onchain token / top pools",
    liq === null ? -8 : liq >= 1_000_000 ? 14 : liq >= 250_000 ? 10 : liq >= 50_000 ? 4 : liq >= 10_000 ? -4 : -14);

  const turnover = liq && snapshot.volume24hUsd !== null ? snapshot.volume24hUsd / liq : null;
  add("24h volume / liquidity", turnover === null ? "not returned" : `${turnover.toFixed(2)}x`,
    "CoinGecko onchain token market data",
    turnover === null ? -4 : turnover >= 0.1 && turnover <= 2 ? 8 : turnover > 5 ? -10 : turnover < 0.01 ? -6 : 2);

  // Only claim the RPC cross-check when it actually ran: solana.ts records a
  // warning when RPC is unavailable or returns no parsed mint info.
  const rpcVerified = !snapshot.warnings.some((w) =>
    w.includes("RPC cross-check unavailable") || w.includes("did not return parsed mint info"));
  const authoritySource = rpcVerified
    ? "CoinGecko Token Info + Solana RPC cross-check"
    : "CoinGecko Token Info (Solana RPC cross-check unavailable this run)";
  add("Mint authority", snapshot.mintAuthority ?? "revoked / none returned", authoritySource,
    snapshot.mintAuthority ? -15 : 10);
  add("Freeze authority", snapshot.freezeAuthority ?? "revoked / none returned", authoritySource,
    snapshot.freezeAuthority ? -12 : 8);

  const top10 = snapshot.top10HolderPct;
  add("Top-10 holder concentration", pct(top10), "CoinGecko top holders (Analyst)",
    top10 === null ? -5 : top10 <= 20 ? 10 : top10 <= 35 ? 4 : top10 <= 55 ? -6 : -15);

  add("GT Score", snapshot.gtScore === null ? "not returned" : snapshot.gtScore.toFixed(1), "CoinGecko Token Info",
    snapshot.gtScore === null ? -3 : snapshot.gtScore >= 70 ? 8 : snapshot.gtScore >= 45 ? 3 : -8);

  const move = snapshot.priceChange24hPct;
  add("24h price move", pct(move), "CoinGecko onchain token market data",
    move === null ? -3 : Math.abs(move) <= 15 ? 4 : Math.abs(move) <= 40 ? -2 : -10);

  const age = snapshot.oldestPoolAgeDays;
  add("Oldest observed pool age", age === null ? "not returned" : `${age.toFixed(1)} days`, "CoinGecko top pools",
    age === null ? -3 : age >= 180 ? 7 : age >= 30 ? 4 : age >= 7 ? 0 : -8);

  score = Math.max(0, Math.min(100, Math.round(score)));
  const decision = score >= 70 ? "RESEARCH FURTHER" : score >= 50 ? "WATCH" : "AVOID FOR NOW";
  const risks = evidence.filter((e) => e.verdict === "risk").map((e) => e.claim.toLowerCase());
  const summary = `${snapshot.symbol} scores ${score}/100 (${grade(score)}). Agent decision: ${decision}.` +
    (risks.length ? ` Main risks: ${risks.join(", ")}.` : " No major risk flag crossed the agent's thresholds.");
  const disclaimer = "TailGuard score and decision are computed by this project, not CoinGecko fields. This is research tooling, not financial advice. Verify before acting.";
  const trace = [
    { step: "Plan", detail: "Resolve mint, fetch CoinGecko market/security/holder data, cross-check authorities on Solana RPC.", status: "done" as const },
    { step: "Collect", detail: `${snapshot.endpoints.length} CoinGecko endpoint(s); mode=${snapshot.sourceMode}.`, status: snapshot.warnings.length ? "warning" as const : "done" as const },
    { step: "Verify", detail: rpcVerified
      ? "Mint/freeze authority compared with Solana account state; RPC values win on disagreement."
      : "Solana RPC cross-check unavailable this run; authority values are CoinGecko-only and labeled as such.", status: rpcVerified ? "done" as const : "warning" as const },
    { step: "Decide", detail: "Transparent weighted rules; every score movement is listed in the evidence ledger.", status: "done" as const },
  ];
  const memoMarkdown = [
    `# TailGuard memo — ${snapshot.name} (${snapshot.symbol})`,
    ``,
    `- Mint: \`${snapshot.mint}\``,
    `- Mode: ${snapshot.sourceMode}${snapshot.sourceMode === "sample" ? " (fixture data, clearly not live)" : ""}`,
    `- Score: **${score}/100 (${grade(score)})**`,
    `- Decision: **${decision}**`,
    `- Price: ${price(snapshot.priceUsd)} · Liquidity: ${money(snapshot.liquidityUsd)} · 24h volume: ${money(snapshot.volume24hUsd)}`,
    ``,
    `## Evidence ledger`,
    ...evidence.map((e) => `- **${e.claim}:** ${e.value} (${e.impact >= 0 ? "+" : ""}${e.impact}) — ${e.source}`),
    ...(snapshot.warnings.length
      ? [``, `## Disclosures`, ...snapshot.warnings.map((w) => `- ${w}`)]
      : []),
    ``,
    `> ${disclaimer}`,
    `> Data by CoinGecko API.`,
  ].join("\n");

  return {
    mint: snapshot.mint, generatedAt: new Date().toISOString(), sourceMode: snapshot.sourceMode,
    score, grade: grade(score), decision, summary, snapshot, evidence, trace, memoMarkdown, disclaimer,
  };
}
