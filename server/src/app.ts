import type { IncomingMessage, ServerResponse } from "node:http";

import { PublicError, toPublicError } from "./claude.js";
import { JSON_TASKS, STREAMING_TASKS, type Task } from "./prompts.js";
import { RateLimiter } from "./ratelimit.js";
import { ValidationError, validateInput } from "./validate.js";

/** Uygulamanın ihtiyaç duyduğu yapay zekâ işlemleri (test için soyutlanmıştır). */
export interface Gateway {
  readonly model: string;
  stream(task: Task, input: Record<string, string | number>, onText: (t: string) => void, signal?: AbortSignal): Promise<void>;
  json(task: Task, input: Record<string, string | number>, signal?: AbortSignal): Promise<unknown>;
}

export interface AppOptions {
  gateway: Gateway;
  /** İzin verilen kökenler; boş ya da "*" ise her köken kabul edilir. */
  allowedOrigins: string[];
  rateLimit: RateLimiter;
  maxBodyBytes?: number;
  /** Ters vekil arkasında çalışırken X-Forwarded-For başlığına güvenilsin mi? */
  trustProxy?: boolean;
  log?: (line: string) => void;
}

const TASKS = new Set<string>([...STREAMING_TASKS, ...JSON_TASKS]);

export function createHandler(opts: AppOptions) {
  const maxBody = opts.maxBodyBytes ?? 32 * 1024;
  const log = opts.log ?? (() => {});
  const anyOrigin = opts.allowedOrigins.length === 0 || opts.allowedOrigins.includes("*");

  function cors(req: IncomingMessage, res: ServerResponse): boolean {
    const origin = req.headers.origin;
    if (!origin) return true; // mobil uygulamalar Origin göndermez
    if (anyOrigin || opts.allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", anyOrigin ? "*" : origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "content-type, accept");
      res.setHeader("Access-Control-Max-Age", "86400");
      return true;
    }
    return false;
  }

  function clientIp(req: IncomingMessage): string {
    if (opts.trustProxy) {
      const fwd = req.headers["x-forwarded-for"];
      const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(",")[0]?.trim();
      if (first) return first;
    }
    return req.socket.remoteAddress ?? "unknown";
  }

  function sendJson(res: ServerResponse, status: number, body: unknown): void {
    if (res.headersSent) return;
    const data = JSON.stringify(body);
    res.writeHead(status, {
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(data),
      "cache-control": "no-store",
    });
    res.end(data);
  }

  async function readBody(req: IncomingMessage): Promise<unknown> {
    const type = req.headers["content-type"] ?? "";
    if (!type.toLowerCase().startsWith("application/json")) {
      throw new PublicError("İçerik türü application/json olmalıdır.", 415);
    }
    const declared = Number(req.headers["content-length"] ?? 0);
    if (declared > maxBody) throw new PublicError("İstek çok büyük.", 413);
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      const buf = chunk as Buffer;
      size += buf.length;
      if (size > maxBody) throw new PublicError("İstek çok büyük.", 413);
      chunks.push(buf);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw new PublicError("Geçersiz JSON.", 400);
    }
  }

  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const started = Date.now();
    const url = new URL(req.url ?? "/", "http://localhost");
    res.setHeader("X-Content-Type-Options", "nosniff");

    if (!cors(req, res)) {
      sendJson(res, 403, { error: "Bu kökene izin verilmiyor." });
      return;
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.method === "GET" && (url.pathname === "/health" || url.pathname === "/")) {
      sendJson(res, 200, { ok: true, service: "the-kuran-ai-server", model: opts.gateway.model });
      return;
    }

    const match = /^\/api\/([a-z]+)\/?$/.exec(url.pathname);
    if (!match || !TASKS.has(match[1]!)) {
      sendJson(res, 404, { error: "Bulunamadı." });
      return;
    }
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST, OPTIONS");
      sendJson(res, 405, { error: "Yalnızca POST desteklenir." });
      return;
    }
    const task = match[1] as Task;
    const ip = clientIp(req);
    if (!opts.rateLimit.allow(ip)) {
      res.setHeader("Retry-After", "60");
      sendJson(res, 429, { error: "Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar deneyin." });
      return;
    }

    let input: Record<string, string | number>;
    try {
      input = validateInput(task, await readBody(req));
    } catch (error) {
      if (error instanceof ValidationError) sendJson(res, 400, { error: error.message });
      else if (error instanceof PublicError) sendJson(res, error.status, { error: error.message });
      else sendJson(res, 400, { error: "İstek okunamadı." });
      return;
    }

    // İstemci bağlantıyı kapatırsa Claude isteğini de iptal et.
    const abort = new AbortController();
    res.on("close", () => {
      if (!res.writableFinished) abort.abort();
    });

    if (STREAMING_TASKS.has(task)) {
      res.writeHead(200, {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store",
        connection: "keep-alive",
        "x-accel-buffering": "no",
      });
      const send = (payload: unknown) => {
        if (!res.writableEnded) res.write(`data: ${JSON.stringify(payload)}\n\n`);
      };
      // Bazı vekil sunucular uzun süre veri gelmezse bağlantıyı kapatır.
      const keepAlive = setInterval(() => {
        if (!res.writableEnded) res.write(": ping\n\n");
      }, 15_000);
      try {
        await opts.gateway.stream(task, input, (text) => send({ text }), abort.signal);
      } catch (error) {
        const pub = toPublicError(error);
        if (pub.status !== 499) send({ error: pub.message });
        log(`[${task}] hata: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        clearInterval(keepAlive);
        if (!res.writableEnded) {
          res.write("data: [DONE]\n\n");
          res.end();
        }
      }
      log(`[${task}] ${ip} akış ${Date.now() - started} ms`);
      return;
    }

    try {
      const result = await opts.gateway.json(task, input, abort.signal);
      sendJson(res, 200, { result });
    } catch (error) {
      const pub = toPublicError(error);
      log(`[${task}] hata: ${error instanceof Error ? error.message : String(error)}`);
      sendJson(res, pub.status === 499 ? 400 : pub.status, { error: pub.message });
    }
    log(`[${task}] ${ip} ${Date.now() - started} ms`);
  };
}
