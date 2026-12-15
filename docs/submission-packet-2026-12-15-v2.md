# TailGuard — submission packet v2, Tue Dec 15, 2026 (afternoon audit)

**Deadline: today 5:59pm CT** (Dec 15, 23:59 UTC) · Long Tail Hackathon, AI Agents track
Listing: https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data/

## Prize correction (read this first)
This morning's packet said "$25,000 USDC + API plans" — that is the whole
hackathon across tracks. **This track pays cash to 1st–3rd only: $3,000 /
$2,000 / $1,250 USDC**, each plus a 1-year CoinGecko Lite plan (worth $5,988,
not cash). 4th–5th get a 1-year Analyst plan only ($1,548 value, no USDC).
Still worth submitting — the build is done — but size the effort to $3k top
prize, not $25k.

## Afternoon audit against the listing's "What to submit"
- [x] Live app or demo link: no hosted UI — listing allows linking the repo
      for agents/bots. Repo link fills this once public.
- [ ] Public GitHub repo — needs the owner's go-ahead (created public directly;
      the connector cannot flip private→public).
- [x] Demo video ≤3 min, viewable by anyone with the link: **v2 is 75s**
      (`docs/demo-final-v2-2026-12-15.mp4`), narrated, built from a real
      Dec 15 live Bonk run — verbatim CLI output, evidence ledger, and the
      run's disclosures on screen. Replaces the morning slide-style cut,
      which risked the listing's "slides without a working build" exclusion.
      Still needs the owner to upload (YouTube/Loom/X) and paste the link.
- [x] README: setup steps, `.env.example` (no real keys), "How CoinGecko
      API is used", "How Solana is used", built Dec 1–15 (new project, not
      an existing one). Screenshots: 4 in README — 2 sample-labeled UI
      captures + 2 live Bonk captures from today.
- [x] Attribution: "Data by CoinGecko API" in UI, memo, README, and demo.
- [x] Eligibility: CoinGecko data is the core layer; Solana mint input +
      RPC `getAccountInfo` authority cross-check; one project, one track;
      no keys committed (`.env` gitignored, grep-verified Dec 15).
- [x] Judges can run it: zero-dependency, `npm start` / `npm run cli`,
      keyless live mode via public CoinGecko Onchain endpoints. Tests 5/5.

## Fix made in this audit (integrity)
The memo previously claimed "CoinGecko Token Info + Solana RPC cross-check"
even on runs where RPC was unavailable. Now the source label, agent trace,
and a new memo "Disclosures" section state plainly when the RPC check did
not run. Covered by a new test. Scoring unchanged.

## Verified live this afternoon (Dec 15, ~12:18pm CT)
- Bonk (`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`): **74/100 (B),
  RESEARCH FURTHER** — liquidity $372,297, volume/liquidity 0.89x,
  mint/freeze revoked, top-10 holders 40.34%, GT Score 60.3, pool age
  228.8 days. Raw run: `docs/live-run-bonk-2026-12-15.json`.
- Tests 5/5, `npm run check` clean. Demo token switched from Wrapped SOL
  (scored 45/D "avoid" on pool-age/turnover quirks) to Bonk, a coherent
  long-tail story.

## Paste-ready Superteam submission text
**Project name:** TailGuard — evidence-first Solana token due-diligence agent

**One-liner:** Paste a Solana mint; TailGuard investigates it with
CoinGecko data, verifies authorities on Solana RPC, and explains every
point of its risk score.

**Role of the CoinGecko API:** CoinGecko is the core data layer: onchain
token info (GT Score, mint/freeze authority), token market data with top
pools (price, liquidity, volume, pool age), and top-holders data for
concentration. Every number in the agent's memo traces to one of these
endpoints; missing data is penalized and disclosed, never invented. Live
data runs on CoinGecko Onchain endpoints; a keyed CoinGecko pro/demo key
is supported via `.env` with no code change. Attribution: "Data by
CoinGecko API."

**How it uses Solana:** Solana mint input (base58 validated), CoinGecko
`solana` network queries, and an independent Solana mainnet RPC
`getAccountInfo` cross-check of mint/freeze authorities — RPC wins on
disagreement and the discrepancy is surfaced; when RPC is unavailable the
memo labels authority values CoinGecko-only. Read-only: no keys, signing,
or trading.

**Links to fill at submit time:**
- Public GitHub repo: https://github.com/CopperConsulting/tailguard
- Demo video (75s): [upload `docs/demo-final-v2-2026-12-15.mp4`, paste link]
- Team X handle: [the owner to provide, or leave blank if the form allows]

## Remaining steps — the owner only, in order (~20 min total)
1. **Approve creating the public GitHub repo** (one tap). I push the
   committed v2 package immediately.
2. **Upload the 75s demo video** and paste its link.
3. **Superteam Earn submit** with the paste-ready text above, before
   5:59pm CT. Optional: post the build-in-public draft in
   tagging @coingecko_api and @superteam.

Nothing has been pushed, posted, or submitted yet.
