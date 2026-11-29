import Anthropic from "@anthropic-ai/sdk";

import { chatMessages, type Prompts, type Task, type TaskInput, userMessage } from "./prompts.js";

/** Kullanıcıya gösterilebilecek, Türkçe hata. */
export class PublicError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
  }
}

const FALLBACK_BETA = "server-side-fallback-2026-07-01";
const REFUSAL_MESSAGE = "Bu istek güvenlik nedeniyle yanıtlanamadı. Lütfen farklı ifadelerle tekrar deneyin.";

/** SDK hatalarını uygulamada gösterilecek Türkçe mesajlara çevirir. */
export function toPublicError(error: unknown): PublicError {
  if (error instanceof PublicError) return error;
  if (error instanceof Anthropic.APIUserAbortError) return new PublicError("İstek iptal edildi.", 499);
  if (error instanceof Anthropic.AuthenticationError) {
    return new PublicError("Sunucunun API anahtarı geçersiz. Lütfen sunucu yöneticisine bildirin.", 502);
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return new PublicError("Sunucunun API anahtarının bu modele erişim izni yok.", 502);
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new PublicError("Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar deneyin.", 429);
  }
  if (error instanceof Anthropic.InternalServerError) {
    return new PublicError("Servis şu an yoğun. Lütfen birkaç dakika sonra tekrar deneyin.", 503);
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new PublicError("Yapay zekâ servisine bağlanılamadı. Lütfen tekrar deneyin.", 502);
  }
  if (error instanceof Anthropic.APIError) {
    return new PublicError(`Yapay zekâ servisi bir hata döndürdü (HTTP ${error.status ?? "?"}).`, 502);
  }
  return new PublicError("Beklenmeyen bir hata oluştu.", 500);
}

export class ClaudeGateway {
  constructor(
    private readonly client: Anthropic,
    private readonly prompts: Prompts,
  ) {}

  get model(): string {
    return this.prompts.model;
  }

  private base(task: Task, input: TaskInput, maxTokens: number) {
    return {
      model: this.prompts.model,
      max_tokens: maxTokens,
      system: this.prompts.system[task],
      messages: task === "soru" ? chatMessages(input) : [{ role: "user" as const, content: userMessage(task, input) }],
      betas: [FALLBACK_BETA],
      // Güvenlik sınıflandırıcısı reddederse Anthropic'in önerdiği modelle
      // aynı çağrı içinde yeniden denenir.
      fallbacks: "default" as const,
    };
  }

  /**
   * Rüya tabiri ve ayet açıklaması gibi uzun, serbest metin yanıtlarını akış
   * hâlinde üretir. `onText` her yeni metin parçası için çağrılır.
   */
  async stream(
    task: Task,
    input: TaskInput,
    onText: (text: string) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const stream = this.client.beta.messages.stream(
      { ...this.base(task, input, 16000), output_config: { effort: this.prompts.effort } },
      { signal },
    );
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta" && event.delta.text) {
        onText(event.delta.text);
      }
    }
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") throw new PublicError(REFUSAL_MESSAGE, 422);
  }

  /**
   * Hâl ayetleri ve zikir önerisi gibi yapılandırılmış yanıtları, görevin
   * JSON şemasına uygun bir nesne olarak döndürür.
   */
  async json(task: Task, input: TaskInput, signal?: AbortSignal): Promise<unknown> {
    const schema = this.prompts.schemas[task];
    if (!schema) throw new PublicError("Bu görev için şema tanımlı değil.", 500);
    const message = await this.client.beta.messages.create(
      {
        ...this.base(task, input, 8000),
        output_config: { effort: this.prompts.effort, format: { type: "json_schema", schema } },
      },
      { signal },
    );
    if (message.stop_reason === "refusal") throw new PublicError(REFUSAL_MESSAGE, 422);
    if (message.stop_reason === "max_tokens") {
      throw new PublicError("Yanıt yarım kaldı. Lütfen daha kısa bir metinle tekrar deneyin.", 502);
    }
    const text = message.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("");
    try {
      return JSON.parse(text);
    } catch {
      throw new PublicError("Yanıt okunamadı. Lütfen tekrar deneyin.", 502);
    }
  }
}
