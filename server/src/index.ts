import { createServer } from "node:http";

import Anthropic from "@anthropic-ai/sdk";

import { createHandler } from "./app.js";
import { ClaudeGateway } from "./claude.js";
import { loadPrompts } from "./prompts.js";
import { RateLimiter } from "./ratelimit.js";

const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? "0.0.0.0";
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "*")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const perMinute = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 12);

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY ortam değişkeni tanımlı değil.");
  process.exit(1);
}

const prompts = loadPrompts();
// Anahtar ANTHROPIC_API_KEY ortam değişkeninden okunur.
const client = new Anthropic({ maxRetries: 2, timeout: 5 * 60 * 1000 });
const handler = createHandler({
  gateway: new ClaudeGateway(client, prompts),
  allowedOrigins,
  rateLimit: new RateLimiter(perMinute, 60_000),
  trustProxy: process.env.TRUST_PROXY === "1",
  log: (line) => console.log(new Date().toISOString(), line),
});

const server = createServer((req, res) => {
  handler(req, res).catch((error: unknown) => {
    console.error("İşlenmeyen hata:", error);
    if (!res.headersSent) {
      res.writeHead(500, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Beklenmeyen bir hata oluştu." }));
    } else {
      res.end();
    }
  });
});
server.requestTimeout = 6 * 60 * 1000;

server.listen(port, host, () => {
  console.log(`The Kur'an yapay zekâ sunucusu http://${host}:${port} adresinde (${prompts.model})`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  });
}
