import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { analyzeSnapshot, isSolanaAddress } from "./agent.ts";
import { fetchSnapshot } from "./coingecko.ts";
import { crossCheckAuthorities } from "./solana.ts";

const port = Number(process.env.PORT ?? 4173);
const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  if (url.pathname === "/api/health") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ ok: true, liveData: Boolean(process.env.COINGECKO_API_KEY) }));
  }
  if (url.pathname === "/api/analyze") {
    const mint = url.searchParams.get("mint")?.trim() ?? "";
    if (!isSolanaAddress(mint)) {
      res.writeHead(400, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: "Enter a valid Solana mint address." }));
    }
    try {
      const snapshot = await crossCheckAuthorities(await fetchSnapshot(mint));
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify(analyzeSnapshot(snapshot)));
    } catch (error) {
      res.writeHead(502, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Analysis failed" }));
    }
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
}).listen(port, () => console.log(`TailGuard running at http://localhost:${port}`));
