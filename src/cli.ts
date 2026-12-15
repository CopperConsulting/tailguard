import { analyzeSnapshot, isSolanaAddress } from "./agent.ts";
import { fetchSnapshot } from "./coingecko.ts";
import { crossCheckAuthorities } from "./solana.ts";

const mint = process.argv[2] ?? "So11111111111111111111111111111111111111112";
if (!isSolanaAddress(mint)) { console.error("Usage: npm run cli -- <solana-mint-address>"); process.exit(2); }
const report = analyzeSnapshot(await crossCheckAuthorities(await fetchSnapshot(mint)));
console.log(process.argv.includes("--json") ? JSON.stringify(report, null, 2) : report.memoMarkdown);
