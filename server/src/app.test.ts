import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";

import { createHandler, type Gateway } from "./app.js";
import { PublicError } from "./claude.js";
import { loadPrompts, type TaskInput, userMessage } from "./prompts.js";
import { RateLimiter } from "./ratelimit.js";
import { ValidationError, validateInput } from "./validate.js";

class FakeGateway implements Gateway {
  readonly model = "test-model";
  calls: { task: string; input: TaskInput }[] = [];
  async stream(task: string, input: TaskInput, onText: (t: string) => void) {
    this.calls.push({ task, input });
    if (input.ruya === "reddedilecek bir rüya") throw new PublicError("reddedildi", 422);
    onText("Merhaba ");
    onText("dünya");
  }
  async json(task: string, input: TaskInput) {
    this.calls.push({ task, input });
    return { ozet: `özet: ${input.metin ?? input.niyet}` };
  }
}

describe("prompts", () => {
  it("ortak talimatlar her göreve yerleştirilir", () => {
    const p = loadPrompts();
    assert.equal(p.model, "claude-opus-5-5");
    for (const task of ["ruya", "ayet", "hal", "zikir", "soru"] as const) {
      assert.ok(p.system[task].length > 200, task);
      assert.ok(!p.system[task].includes("{common}"), task);
    }
    assert.ok(p.schemas.hal && p.schemas.zikir);
  });

  it("kullanıcı mesajları uygulama ile aynıdır", () => {
    assert.equal(
      userMessage("ruya", { ruya: "Denizde yüzüyordum", baglam: "" }),
      "Gördüğüm rüya:\nDenizde yüzüyordum\n\nBu rüyayı İslâmî tabir ilmine göre yorumlar mısın?",
    );
    assert.match(userMessage("ruya", { ruya: "x", baglam: "Evliyim" }), /ek bilgiler:\nEvliyim\n\n/);
    assert.equal(userMessage("hal", { metin: "Çok üzgünüm" }), "Şu anki hâlim:\nÇok üzgünüm");
  });
});

describe("validateInput", () => {
  it("geçerli girdiyi kırpar ve fazladan alanları atar", () => {
    const out = validateInput("hal", { metin: "  çok mutluyum  ", fazla: 1 });
    assert.deepEqual(out, { metin: "çok mutluyum" });
  });
  it("geçersiz girdileri reddeder", () => {
    assert.throws(() => validateInput("hal", {}), ValidationError);
    assert.throws(() => validateInput("ruya", { ruya: "kısa" }), ValidationError);
    assert.throws(() => validateInput("ayet", { sure: 115, ayet: 1, sure_adi: "x", arapca: "x" }), ValidationError);
    assert.throws(() => validateInput("zikir", { niyet: "x".repeat(501) }), ValidationError);
    assert.throws(() => validateInput("zikir", [1, 2]), ValidationError);
  });
});

describe("sohbet doğrulaması", () => {
  it("geçerli sohbeti kabul eder", () => {
    const out = validateInput("soru", {
      mesajlar: [
        { rol: "kullanici", metin: " Abdest nasıl alınır? " },
        { rol: "asistan", metin: "..." },
        { rol: "kullanici", metin: "Ya mest varsa?" },
      ],
    });
    assert.equal((out.mesajlar as unknown[]).length, 3);
  });
  it("geçersiz sohbetleri reddeder", () => {
    assert.throws(() => validateInput("soru", { mesajlar: [] }), ValidationError);
    assert.throws(() => validateInput("soru", { mesajlar: [{ rol: "asistan", metin: "x" }] }), ValidationError);
    assert.throws(() => validateInput("soru", { mesajlar: [{ rol: "kullanici", metin: "x".repeat(4001) }] }), ValidationError);
    assert.throws(() => validateInput("soru", { mesajlar: [{ rol: "sistem", metin: "x" }] }), ValidationError);
  });
});

describe("RateLimiter", () => {
  it("pencere içinde sınırı uygular", () => {
    const rl = new RateLimiter(2, 1000);
    assert.ok(rl.allow("a", 0));
    assert.ok(rl.allow("a", 10));
    assert.ok(!rl.allow("a", 20));
    assert.ok(rl.allow("b", 20));
    assert.ok(rl.allow("a", 1500));
  });
});

describe("HTTP sunucusu", () => {
  let server: Server;
  let base: string;
  const gateway = new FakeGateway();

  before(async () => {
    server = createServer(
      createHandler({ gateway, allowedOrigins: ["https://ornek.app"], rateLimit: new RateLimiter(10, 60_000) }),
    );
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(() => new Promise<void>((r) => server.close(() => r())));

  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    fetch(base + path, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    });

  it("sağlık kontrolü", async () => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, service: "the-kuran-ai-server", model: "test-model" });
  });

  it("rüya tabirini SSE olarak akıtır", async () => {
    const res = await post("/api/ruya", { ruya: "Rüyamda beyaz bir kuş gördüm" });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /text\/event-stream/);
    const text = await res.text();
    assert.equal(text, 'data: {"text":"Merhaba "}\n\ndata: {"text":"dünya"}\n\ndata: [DONE]\n\n');
  });

  it("akış hatasını SSE hata olayı olarak iletir", async () => {
    const res = await post("/api/ruya", { ruya: "reddedilecek bir rüya" });
    const text = await res.text();
    assert.ok(text.startsWith('data: {"error":"reddedildi"}'));
  });

  it("Dini Sorular sohbeti SSE ile akar", async () => {
    const res = await post("/api/soru", { mesajlar: [{ rol: "kullanici", metin: "Sehiv secdesi nedir?" }] });
    assert.equal(res.status, 200);
    assert.match(await res.text(), /data: \[DONE\]/);
    assert.equal(gateway.calls.at(-1)?.task, "soru");
  });

  it("JSON görevleri result döndürür", async () => {
    const res = await post("/api/zikir", { niyet: "şifa" });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { result: { ozet: "özet: şifa" } });
  });

  it("doğrulama, yöntem ve yol hataları", async () => {
    assert.equal((await post("/api/hal", { metin: "" })).status, 400);
    assert.equal((await post("/api/bilinmeyen", {})).status, 404);
    assert.equal((await fetch(`${base}/api/hal`)).status, 405);
    const bad = await fetch(`${base}/api/hal`, { method: "POST", headers: { "content-type": "text/plain" }, body: "x" });
    assert.equal(bad.status, 415);
    const big = await post("/api/hal", { metin: "x".repeat(40_000) });
    assert.equal(big.status, 413);
  });

  it("CORS: izinli köken kabul edilir, diğerleri reddedilir", async () => {
    const ok = await fetch(`${base}/api/hal`, { method: "OPTIONS", headers: { origin: "https://ornek.app" } });
    assert.equal(ok.status, 204);
    assert.equal(ok.headers.get("access-control-allow-origin"), "https://ornek.app");
    const denied = await post("/api/hal", { metin: "merhaba" }, { origin: "https://kotu.example" });
    assert.equal(denied.status, 403);
  });

  it("hız sınırını uygular", async () => {
    let limited = false;
    for (let i = 0; i < 12; i++) {
      const res = await post("/api/hal", { metin: "deneme" });
      await res.arrayBuffer();
      if (res.status === 429) limited = true;
    }
    assert.ok(limited);
  });
});
