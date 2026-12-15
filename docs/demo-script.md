# TailGuard demo script (≤3 minutes, target ~2:15)

**0:00–0:20 — Problem.** “Solana has millions of long-tail tokens. Before
anyone trades one, somebody has to check liquidity, holder concentration, and
whether mint or freeze authority is still live. TailGuard is an agent that does
that first pass — and shows its work.”

**0:20–0:45 — Run.** Paste a Solana mint, click Run agent. Point at the agent
trace: plan, collect, verify, decide. “It pulls CoinGecko token info, top
pools, and top holders, then cross-checks authorities directly on Solana RPC.”

**0:45–1:25 — Evidence ledger.** Walk 3–4 rows: liquidity, top-10 holders,
mint authority, GT Score. “Every score movement names its source. Missing data
is penalized and disclosed — the agent never invents a number.”

**1:25–1:50 — Decision + memo.** Show score/decision and copy the memo.
“The score is TailGuard's own computation, not a CoinGecko field, and it's
research tooling, not financial advice.”

**1:50–2:15 — Close.** Show CLI (`npm run cli -- <mint>`) and README run steps.
“Zero-dependency TypeScript, Docker-ready, Data by CoinGecko API. Built for
Long Tail's AI Agents track.”

Recording notes: use live data once the Analyst key arrives; if recording in
sample mode, say so on camera. Keep under 3:00, public link (YouTube/Loom/X).
