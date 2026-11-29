/**
 * Basit, bellek içi IP başına hız sınırlayıcı (kayan pencere).
 * Tek sunuculu küçük kurulumlar içindir; ölçeklenen kurulumlarda bir
 * paylaşımlı depo (ör. Redis) kullanılmalıdır.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** İsteğe izin verilirse true döner. */
  allow(key: string, now = Date.now()): boolean {
    const from = now - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      return false;
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > 10_000) this.prune(now);
    return true;
  }

  private prune(now: number): void {
    const from = now - this.windowMs;
    for (const [k, v] of this.hits) {
      if (!v.some((t) => t > from)) this.hits.delete(k);
    }
  }
}
