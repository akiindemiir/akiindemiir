import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Uygulamanın desteklediği yapay zekâ görevleri. */
export type Task = "ruya" | "ayet" | "hal" | "zikir" | "soru";

/** Dini Sorular sohbetinde bir mesaj. */
export interface ChatMessage {
  rol: "kullanici" | "asistan";
  metin: string;
}

/** Doğrulanmış istek girdisi. */
export type TaskInput = Record<string, string | number | ChatMessage[]>;

export const STREAMING_TASKS: ReadonlySet<Task> = new Set<Task>(["ruya", "ayet", "soru"]);
export const JSON_TASKS: ReadonlySet<Task> = new Set<Task>(["hal", "zikir"]);

export interface PromptFile {
  model: string;
  effort: "low" | "medium" | "high" | "xhigh" | "max";
  common: string;
  system: Record<Task, string>;
  schemas: Partial<Record<Task, Record<string, unknown>>>;
}

export interface Prompts {
  model: string;
  effort: PromptFile["effort"];
  system: Record<Task, string>;
  schemas: Partial<Record<Task, Record<string, unknown>>>;
}

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * Talimatlar, Flutter uygulamasıyla ortak olan `assets/ai/prompts.json`
 * dosyasından okunur. Docker imajında `PROMPTS_PATH` ile farklı bir yol verilebilir.
 */
export function loadPrompts(file = process.env.PROMPTS_PATH): Prompts {
  const candidates = [
    file,
    path.resolve(here, "../../assets/ai/prompts.json"),
    path.resolve(here, "../prompts.json"),
  ].filter((p): p is string => Boolean(p));
  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      const raw = JSON.parse(readFileSync(candidate, "utf8")) as PromptFile;
      const system = Object.fromEntries(
        Object.entries(raw.system).map(([k, v]) => [k, v.replaceAll("{common}", raw.common)]),
      ) as Record<Task, string>;
      return { model: raw.model, effort: raw.effort ?? "medium", system, schemas: raw.schemas };
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`prompts.json okunamadı: ${String(lastError)}`);
}

/** Uygulamadaki `AiService.userMessage` ile birebir aynı kullanıcı mesajları. */
export function userMessage(task: Task, input: TaskInput): string {
  switch (task) {
    case "ruya": {
      const context = String(input.baglam ?? "").trim();
      return (
        `Gördüğüm rüya:\n${input.ruya}\n\n` +
        (context ? `Rüyayı gören hakkında ek bilgiler:\n${context}\n\n` : "") +
        "Bu rüyayı İslâmî tabir ilmine göre yorumlar mısın?"
      );
    }
    case "ayet":
      return (
        `${input.sure_adi} Sûresi (${input.sure}. sûre), ${input.ayet}. ayet\n\n` +
        `Arapça: ${input.arapca}\n\n` +
        `Diyanet meali: ${input.meal}\n\n` +
        "Bu ayetin iniş ortamını, varsa nüzul sebebini ve anlamını açıklar mısın?"
      );
    case "hal":
      return `Şu anki hâlim:\n${input.metin}`;
    case "zikir":
      return `Zikir çekmek istediğim niyet / ihtiyaç:\n${input.niyet}`;
    case "soru":
      return chatMessages(input).at(-1)?.content ?? "";
  }
}

/** Sohbet mesajlarını Anthropic mesaj biçimine çevirir. */
export function chatMessages(input: TaskInput): { role: "user" | "assistant"; content: string }[] {
  const list = (input.mesajlar ?? []) as ChatMessage[];
  return list.map((m) => ({ role: m.rol === "kullanici" ? ("user" as const) : ("assistant" as const), content: m.metin }));
}
