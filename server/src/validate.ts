import type { Task } from "./prompts.js";

export class ValidationError extends Error {}

type FieldSpec = { type: "string"; max: number; min?: number; optional?: boolean } | { type: "int"; min: number; max: number };

const SPECS: Record<Task, Record<string, FieldSpec>> = {
  ruya: {
    ruya: { type: "string", min: 10, max: 4000 },
    baglam: { type: "string", max: 600, optional: true },
  },
  ayet: {
    sure: { type: "int", min: 1, max: 114 },
    ayet: { type: "int", min: 1, max: 286 },
    sure_adi: { type: "string", min: 1, max: 40 },
    arapca: { type: "string", min: 1, max: 4000 },
    meal: { type: "string", max: 4000, optional: true },
  },
  hal: {
    metin: { type: "string", min: 2, max: 2000 },
  },
  zikir: {
    niyet: { type: "string", min: 2, max: 500 },
  },
};

/** İstek gövdesini görev tanımına göre doğrular ve yalnızca izin verilen alanları döndürür. */
export function validateInput(task: Task, body: unknown): Record<string, string | number> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("İstek gövdesi bir JSON nesnesi olmalıdır.");
  }
  const src = body as Record<string, unknown>;
  const out: Record<string, string | number> = {};
  for (const [name, spec] of Object.entries(SPECS[task])) {
    const value = src[name];
    if (spec.type === "string") {
      if (value === undefined || value === null || value === "") {
        if (spec.optional) {
          out[name] = "";
          continue;
        }
        throw new ValidationError(`'${name}' alanı gereklidir.`);
      }
      if (typeof value !== "string") throw new ValidationError(`'${name}' metin olmalıdır.`);
      const trimmed = value.trim();
      if (trimmed.length < (spec.min ?? 0)) throw new ValidationError(`'${name}' çok kısa.`);
      if (trimmed.length > spec.max) throw new ValidationError(`'${name}' en fazla ${spec.max} karakter olabilir.`);
      out[name] = trimmed;
    } else {
      const n = typeof value === "string" ? Number(value) : value;
      if (typeof n !== "number" || !Number.isInteger(n) || n < spec.min || n > spec.max) {
        throw new ValidationError(`'${name}' ${spec.min}-${spec.max} arasında bir tam sayı olmalıdır.`);
      }
      out[name] = n;
    }
  }
  return out;
}
