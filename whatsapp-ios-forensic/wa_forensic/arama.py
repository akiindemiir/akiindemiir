"""Anahtar kelime araması (adli incelemede isabet listesi).

Arama büyük/küçük harfe ve Türkçe i/ı/İ/I farkına duyarsızdır: "iban", "IBAN" ve "İban" aynı kabul edilir.
Bu, kaçırılan isabet riskini azaltmak için bilinçli olarak geniş tutulmuştur; isabetler uzman tarafından
bağlamıyla birlikte değerlendirilmelidir.
"""

from __future__ import annotations


def fold(s: str | None) -> str:
    return (s or "").replace("İ", "i").replace("I", "i").replace("ı", "i").casefold()


def parse_terms(spec: str | None) -> list[str]:
    if not spec:
        return []
    seen, out = set(), []
    for t in spec.split(","):
        t = t.strip()
        if t and fold(t) not in seen:
            seen.add(fold(t))
            out.append(t)
    return out


def keyword_hits(chats: list[dict], terms: list[str], context: int = 45) -> list[dict]:
    """Her isabet: terim, sohbet no/adı, mesaj sıra no, tarih, gönderen, bağlam, canlı/kurtarılan."""
    hits = []
    folded_terms = [(t, fold(t)) for t in terms]
    for ci, chat in enumerate(chats, 1):
        for mi, m in enumerate(chat["messages"], 1):
            text = m.get("content") or ""
            ft = fold(text)
            for term, ftm in folded_terms:
                k = ft.find(ftm)
                if k < 0:
                    continue
                a, b = max(0, k - context), min(len(text), k + len(term) + context)
                snippet = ("…" if a else "") + text[a:b].replace("\n", " ") + ("…" if b < len(text) else "")
                hits.append({
                    "terim": term, "sohbet_no": ci, "sohbet": chat["name"], "mesaj_no": mi, "date": m.get("date"),
                    "gonderen": m.get("sender"), "baglam": snippet,
                    "durum": m.get("recovery_label") or "Canlı kayıt",
                })
    return hits


def hit_counts(hits: list[dict], terms: list[str]) -> dict:
    return {t: sum(1 for h in hits if h["terim"] == t) for t in terms}
