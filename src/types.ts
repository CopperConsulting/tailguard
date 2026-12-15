export interface TokenSnapshot {
  mint: string;
  name: string;
  symbol: string;
  priceUsd: number | null;
  priceChange24hPct: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  marketCapUsd: number | null;
  gtScore: number | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  topHolderPct: number | null;
  top10HolderPct: number | null;
  poolCount: number | null;
  oldestPoolAgeDays: number | null;
  sourceMode: "live" | "sample";
  fetchedAt: string;
  endpoints: string[];
  warnings: string[];
}

export interface Evidence {
  claim: string;
  value: string;
  source: string;
  impact: number;
  verdict: "positive" | "neutral" | "risk";
}

export interface AgentReport {
  mint: string;
  generatedAt: string;
  sourceMode: "live" | "sample";
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  decision: "RESEARCH FURTHER" | "WATCH" | "AVOID FOR NOW";
  summary: string;
  snapshot: TokenSnapshot;
  evidence: Evidence[];
  trace: Array<{ step: string; detail: string; status: "done" | "warning" }>;
  memoMarkdown: string;
  disclaimer: string;
}
