# TailGuard

**Evidence-first due-diligence agent for Solana's long tail.**

Paste a Solana mint address. TailGuard plans the investigation, pulls CoinGecko
market, security, pool, and holder data, cross-checks mint/freeze authorities
against Solana RPC, then produces a transparent score, decision, agent trace,
and copyable memo. Every score movement appears in an evidence ledger with its
source — no invented numbers.

Built for the **Long Tail Hackathon (CoinGecko API × Superteam), AI Agents
track**, during the Dec 1–15, 2026 build window.

![TailGuard dashboard](screenshots/dashboard.png)
![Evidence ledger](screenshots/evidence.png)
![Live CLI run on Bonk, Dec 15 2026](screenshots/live-cli-bonk.png)
![Live evidence ledger on Bonk, Dec 15 2026](screenshots/live-evidence-bonk.png)

> Dashboard screenshots use the clearly labeled sample fixture. The two
> `live-*-bonk.png` captures are from a real Dec 15, 2026 live run on Bonk
> (`docs/live-run-bonk-2026-12-15.json`): 74/100 (B), RESEARCH FURTHER.

## Run it

Requires Node.js 22.6+ (uses native TypeScript type stripping; zero runtime
dependencies).

```bash
cp .env.example .env   # add COINGECKO_API_KEY for live data
npm start              # http://localhost:4173
npm test
npm run cli -- So11111111111111111111111111111111111111112
npm run cli -- <mint> --json
```

Docker/Podman:

```bash
docker build -t tailguard .
docker run --rm -p 4173:4173 -e COINGECKO_API_KEY=... tailguard
```

Without an API key the app runs live on the public GeckoTerminal API
(CoinGecko's onchain product — the same endpoints minus the `/onchain`
prefix), so judges get real data with zero setup. A CoinGecko pro or demo
key (`COINGECKO_API_KEY`, `COINGECKO_KEY_TYPE=demo` for demo keys) switches
to the keyed CoinGecko Onchain endpoints. The clearly labeled sample
fixture is only a last resort when live data is unreachable; fixture values
are never presented as live market data.

## How CoinGecko API is used

CoinGecko is the core data layer. With an Analyst hackathon key
(`x-cg-pro-api-key` header, key kept server-side in `.env`):

- `GET /onchain/networks/solana/tokens/{address}/info` — name, symbol,
  GT Score, mint/freeze authority.
- `GET /onchain/networks/solana/tokens/{address}?include=top_pools` — price,
  24h change, volume, market cap/FDV, pool liquidity and pool age.
- `GET /onchain/networks/solana/tokens/{address}/top_holders` — holder
  concentration (Analyst endpoint).

Partial failures are tolerated: missing fields become explicit evidence-ledger
penalties and warnings instead of silent defaults. Data is attributed in the
UI and memo as **“Data by CoinGecko API.”**

## How Solana is used

- Input is a Solana mint address (base58 validated).
- All CoinGecko onchain queries use network `solana`.
- Mint and freeze authorities are independently cross-checked with Solana
  JSON-RPC `getAccountInfo` (`jsonParsed`) against mainnet-beta; RPC values
  win on disagreement and the discrepancy is surfaced as a warning.
- The agent is read-only: it never asks for a private key, signs, or trades.

## Agent design

1. **Plan** — resolve mint, choose CoinGecko tools, plan RPC verification.
2. **Collect** — fetch token info, pools/market data, and top holders in parallel.
3. **Verify** — compare authority fields with Solana account state.
4. **Decide** — transparent weighted rules over liquidity, turnover, authorities,
   holder concentration, GT Score, price move, and pool age.
5. **Explain** — evidence ledger + memo; each claim names its source.

The score, grade, and decision are computed by TailGuard, **not CoinGecko
fields**. This is research tooling, not financial advice.

## Project layout

```text
src/agent.ts      scoring, evidence ledger, memo
src/coingecko.ts  CoinGecko client + labeled sample fallback
src/solana.ts     Solana RPC authority cross-check
src/server.ts     zero-dependency HTTP server + JSON API
src/cli.ts        command-line agent
public/index.html dashboard UI
test/             node:test suite
docs/             demo script, submission packet, live-run evidence
```

## Status / submission checklist

- [x] Working web UI, CLI, tests, Docker image definition
- [x] Evidence ledger, agent trace, memo export
- [x] Live-data verification (Dec 13: keyless GeckoTerminal path verified on
  Wrapped SOL — live price/liquidity/GT Score/holders; hackathon Analyst
  key registration closed Dec 12, pro/demo key still supported via `.env`)
- [ ] Public GitHub repo
- [x] Final demo video 75s in live mode (`docs/demo-final-v2-2026-12-15.mp4`, built Dec 15 from a live Bonk run: real CLI output, evidence ledger, and disclosures on screen; script in `docs/demo-script.md`)
- [ ] Submit on Superteam Earn by Dec 15, 23:59 UTC — only after the owner's go-ahead
