import assert from "node:assert/strict";
import test from "node:test";
import { analyzeSnapshot, isSolanaAddress } from "../src/agent.ts";
import sample from "../fixtures/sample.json" with { type: "json" };
import type { TokenSnapshot } from "../src/types.ts";

test("validates Solana addresses", () => {
  assert.equal(isSolanaAddress("So11111111111111111111111111111111111111112"), true);
  assert.equal(isSolanaAddress("not-an-address"), false);
});

test("sample token gets evidence-backed report", () => {
  const report = analyzeSnapshot(sample as TokenSnapshot);
  assert.ok(report.score >= 70);
  assert.equal(report.evidence.length, 8);
  assert.match(report.memoMarkdown, /Data by CoinGecko API/);
  assert.match(report.disclaimer, /not CoinGecko fields/);
});

test("live authorities and concentration are penalized", () => {
  const risky = { ...(sample as TokenSnapshot), mintAuthority: "abc", freezeAuthority: "def", top10HolderPct: 80, liquidityUsd: 1000 };
  const report = analyzeSnapshot(risky);
  assert.ok(report.score < 50);
  assert.equal(report.decision, "AVOID FOR NOW");
});

test("sub-cent token price is not rounded to $0 in the memo", () => {
  const cheap = { ...(sample as TokenSnapshot), priceUsd: 0.00001234 };
  const report = analyzeSnapshot(cheap);
  assert.match(report.memoMarkdown, /Price: \$0\.00001234/);
});

test("RPC-unavailable runs do not claim an RPC cross-check", () => {
  const noRpc = { ...(sample as TokenSnapshot), warnings: ["Solana RPC cross-check unavailable: fetch failed"] };
  const report = analyzeSnapshot(noRpc);
  const mint = report.evidence.find((e) => e.claim === "Mint authority");
  assert.match(mint?.source ?? "", /RPC cross-check unavailable/);
  assert.match(report.memoMarkdown, /## Disclosures/);
  assert.equal(report.trace.find((t) => t.step === "Verify")?.status, "warning");
});
