#!/usr/bin/env python3
"""The Kur'an – Kur'an veri hattı.

Bu betik uygulamanın çevrimdışı çalışabilmesi için gereken Kur'an verilerini
açık kaynaklardan indirir, temizler ve `assets/quran/` altına her katman için
tek bir JSON dosyası (114 sûrelik liste) olarak yazar:
`ar.json`, `okunus.json`, `tefsir.json`, `meal/<id>.json` ve `meta.json`.

Kaynaklar
---------
* Arapça metin  : KFGQPC Hafs (Medine Kral Fahd Kur'an Kompleksi) – fawazahmed0/quran-api
* Türkçe okunuş : Latin harfli okunuş – fawazahmed0/quran-api (qurandatabase.org)
* Mealler       : Diyanet İşleri, Diyanet Vakfı, Elmalılı Hamdi Yazır,
                  Hasan Basri Çantay, Süleyman Ateş, Ali Fikri Yavuz – fawazahmed0/quran-api (tanzil.net)
* Tefsir        : el-Muhtasar fi't-Tefsîr (Tefsir Araştırmaları Merkezi) Türkçe tercümesi – spa5k/tafsir_api (quranenc.com)
* Hadis         : Nevevî, Kırk Hadis (Arapça + Türkçe) – fawazahmed0/hadith-api

Kullanım:  python3 tool/build_quran_data.py
"""
from __future__ import annotations

import json
import os
import re
import shutil
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "tool" / ".cache"
OUT = ROOT / "assets" / "quran"
DATA_OUT = ROOT / "assets" / "data"

QURAN_API = "https://raw.githubusercontent.com/fawazahmed0/quran-api/1"
HADITH_API = "https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions"
TAFSIR_API = "https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir"

# Uygulamada sunulan mealler: id -> (kaynak baskı, görünen ad, açıklama)
MEALS = {
    "diyanet": ("tur-diyanetisleri", "Diyanet İşleri Başkanlığı", "Diyanet İşleri Başkanlığı Kur'an-ı Kerim Meali"),
    "vakfi": ("tur-diyanetvakfi", "Diyanet Vakfı", "Türkiye Diyanet Vakfı Kur'an-ı Kerim Meali"),
    "elmali": ("tur-elmalilihamdiya", "Elmalılı Hamdi Yazır", "Hak Dini Kur'an Dili meali (sadeleştirilmiş)"),
    "cantay": ("tur-hasanbasricanta", "Hasan Basri Çantay", "Kur'an-ı Hakîm ve Meâl-i Kerîm"),
    "ates": ("tur-suleymanates", "Süleyman Ateş", "Yüce Kur'an'ın Çağdaş Tefsiri meali"),
    "yavuz": ("tur-alifikriyavuz", "Ali Fikri Yavuz", "Meâl-i Kerîm"),
}

# Diyanet mushaflarının esas aldığı Mısır (Kahire 1924) nüzul sıralaması.
REVELATION_ORDER = [
    96, 68, 73, 74, 1, 111, 81, 87, 92, 89, 93, 94, 103, 100, 108, 102, 107, 109, 105, 113,
    114, 112, 53, 80, 97, 91, 85, 95, 106, 101, 75, 104, 77, 50, 90, 86, 54, 38, 7, 72,
    36, 25, 35, 19, 20, 56, 26, 27, 28, 17, 10, 11, 12, 15, 6, 37, 31, 34, 39, 40,
    41, 42, 43, 44, 45, 46, 51, 88, 18, 16, 71, 14, 21, 23, 32, 52, 67, 69, 70, 78,
    79, 82, 84, 30, 29, 83, 2, 8, 3, 33, 60, 4, 99, 57, 47, 13, 55, 76, 65, 98,
    59, 24, 22, 63, 58, 49, 66, 64, 61, 62, 48, 5, 9, 110,
]

# Türkçe sure adları ve ad anlamları
SURAH_TR = [
    ("Fâtiha", "Açılış, başlangıç"), ("Bakara", "İnek"), ("Âl-i İmrân", "İmrân ailesi"),
    ("Nisâ", "Kadınlar"), ("Mâide", "Sofra"), ("En'âm", "Hayvanlar"),
    ("A'râf", "Yüksek yerler"), ("Enfâl", "Ganimetler"), ("Tevbe", "Tövbe"),
    ("Yûnus", "Hz. Yûnus"), ("Hûd", "Hz. Hûd"), ("Yûsuf", "Hz. Yûsuf"),
    ("Ra'd", "Gök gürültüsü"), ("İbrâhîm", "Hz. İbrâhim"), ("Hicr", "Hicr bölgesi (Semûd yurdu)"),
    ("Nahl", "Bal arısı"), ("İsrâ", "Gece yolculuğu"), ("Kehf", "Mağara"),
    ("Meryem", "Hz. Meryem"), ("Tâhâ", "Tâ-Hâ harfleri"), ("Enbiyâ", "Peygamberler"),
    ("Hac", "Hac ibadeti"), ("Mü'minûn", "Müminler"), ("Nûr", "Nur, ışık"),
    ("Furkân", "Hakkı bâtıldan ayıran ölçü"), ("Şuarâ", "Şairler"), ("Neml", "Karıncalar"),
    ("Kasas", "Kıssalar"), ("Ankebût", "Örümcek"), ("Rûm", "Rumlar (Bizans)"),
    ("Lokmân", "Hz. Lokmân"), ("Secde", "Secde"), ("Ahzâb", "Birleşik gruplar"),
    ("Sebe'", "Sebe halkı"), ("Fâtır", "Yaratan"), ("Yâsîn", "Yâ-Sîn harfleri"),
    ("Sâffât", "Saf saf duranlar"), ("Sâd", "Sâd harfi"), ("Zümer", "Zümreler, gruplar"),
    ("Mü'min", "İnanan (Gâfir: Bağışlayan)"), ("Fussılet", "Açıklanmış"), ("Şûrâ", "Danışma"),
    ("Zuhruf", "Altın süs"), ("Duhân", "Duman"), ("Câsiye", "Diz çöken"),
    ("Ahkâf", "Kum tepeleri"), ("Muhammed", "Hz. Muhammed"), ("Fetih", "Fetih, zafer"),
    ("Hucurât", "Odalar"), ("Kâf", "Kâf harfi"), ("Zâriyât", "Savuran rüzgârlar"),
    ("Tûr", "Tûr dağı"), ("Necm", "Yıldız"), ("Kamer", "Ay"),
    ("Rahmân", "Rahmân (esirgeyen)"), ("Vâkıa", "Kıyamet olayı"), ("Hadîd", "Demir"),
    ("Mücâdele", "Tartışma"), ("Haşr", "Toplanma, sürgün"), ("Mümtehine", "İmtihan edilen kadın"),
    ("Saf", "Saf, sıra"), ("Cuma", "Cuma günü"), ("Münâfikûn", "Münafıklar"),
    ("Teğâbün", "Aldanış"), ("Talâk", "Boşanma"), ("Tahrîm", "Yasaklama"),
    ("Mülk", "Hükümranlık"), ("Kalem", "Kalem"), ("Hâkka", "Gerçekleşen (kıyamet)"),
    ("Meâric", "Yükseliş yolları"), ("Nûh", "Hz. Nûh"), ("Cin", "Cinler"),
    ("Müzzemmil", "Örtünüp bürünen"), ("Müddessir", "Bürünüp sarınan"), ("Kıyâme", "Kıyamet"),
    ("İnsân", "İnsan"), ("Mürselât", "Gönderilenler"), ("Nebe'", "Büyük haber"),
    ("Nâziât", "Söküp çıkaranlar"), ("Abese", "Yüzünü ekşitti"), ("Tekvîr", "Dürülme"),
    ("İnfitâr", "Yarılma"), ("Mutaffifîn", "Ölçü ve tartıda hile yapanlar"), ("İnşikâk", "Yarılıp çatlama"),
    ("Bürûc", "Burçlar"), ("Târık", "Gece gelen yıldız"), ("A'lâ", "En yüce"),
    ("Gâşiye", "Kuşatan (kıyamet)"), ("Fecr", "Tan yeri ağarması"), ("Beled", "Şehir"),
    ("Şems", "Güneş"), ("Leyl", "Gece"), ("Duhâ", "Kuşluk vakti"),
    ("İnşirâh", "Gönül ferahlığı"), ("Tîn", "İncir"), ("Alak", "Embriyo (asılı duran)"),
    ("Kadir", "Değer, kadir"), ("Beyyine", "Apaçık delil"), ("Zilzâl", "Deprem"),
    ("Âdiyât", "Koşan atlar"), ("Kâria", "Kapıyı çalan (kıyamet)"), ("Tekâsür", "Çoklukla övünme"),
    ("Asr", "Zaman, ikindi vakti"), ("Hümeze", "Arkadan çekiştiren"), ("Fîl", "Fil"),
    ("Kureyş", "Kureyş kabilesi"), ("Mâûn", "Yardım, zekât"), ("Kevser", "Bol nimet"),
    ("Kâfirûn", "İnkâr edenler"), ("Nasr", "Yardım, zafer"), ("Tebbet", "Kurusun (Mesed: hurma lifi)"),
    ("İhlâs", "Samimiyet, tevhid"), ("Felak", "Sabah aydınlığı"), ("Nâs", "İnsanlar"),
]

# Arapça sure adları (mushaflardaki yaygın yazımla)
SURAH_AR = [
    "الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس",
    "هود", "يوسف", "الرعد", "إبراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه",
    "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم",
    "لقمان", "السجدة", "الأحزاب", "سبأ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر",
    "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق",
    "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة",
    "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج",
    "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الإنسان", "المرسلات", "النبأ", "النازعات", "عبس",
    "التكوير", "الانفطار", "المطففين", "الانشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد",
    "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات",
    "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر",
    "المسد", "الإخلاص", "الفلق", "الناس",
]


def fetch(url: str, dest: Path) -> Path:
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(url, timeout=120) as r:  # noqa: S310 - sabit, güvenilir kaynaklar
        data = r.read()
    dest.write_bytes(data)
    return dest


def load_edition(name: str) -> dict[tuple[int, int], str]:
    path = fetch(f"{QURAN_API}/editions/{name}.json", CACHE / "editions" / f"{name}.json")
    verses = json.loads(path.read_text(encoding="utf-8"))["quran"]
    return {(v["chapter"], v["verse"]): v["text"] for v in verses}


_TANWEEN_SPACE = re.compile(
    r"([ࣰًࣱٌࣲٍ]) ([اى])(?=\s|$|[ۖ-ۜ۞۩])"
)


def clean_arabic(text: str) -> str:
    """KFGQPC metnindeki 'tenvin + boşluk + elif' kaymalarını ve RLM işaretlerini düzeltir."""
    text = text.replace("‏", "").strip()
    return _TANWEEN_SPACE.sub(r"\1\2", text)


def clean_tr(text: str) -> str:
    text = text.replace("­", "").replace("´", "'").replace("`", "'").replace("’", "'")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def clean_okunus(text: str) -> str:
    text = text.replace("´", "'").replace("’", "'")
    # "(âlemîne)" gibi vasıl (geçişli okuma) varyantlarını ayırmak için boşluk ekle
    text = re.sub(r"(\S)\(", r"\1 (", text)
    return re.sub(r"\s+", " ", text).strip()


def group_duplicates(texts: list[str]) -> list[str]:
    """Birden fazla ayete birlikte verilmiş mealleri tek seferde gösterir.

    Aynı metin art arda tekrar ediyorsa ilk ayette metni bırakır, diğerlerine
    `^N` işareti koyar (N: mealin verildiği ilk ayet numarası).
    """
    out: list[str] = []
    first = 0
    for i, t in enumerate(texts):
        if i > 0 and t == texts[i - 1]:
            out.append(f"^{first + 1}")
        else:
            first = i
            out.append(t)
    return out


_ENDS_OPEN = re.compile(r"[\w)\]]$")
_STARTS_LOWER = re.compile(r"^[a-zçğıöşüâîû]")


def punctuate(texts: list[str]) -> list[str]:
    """Kaynak meallerde ayet sonundaki noktalar silinmiştir; ayetler art arda
    okunduğunda cümleler birbirine karışmasın diye nokta ekler. Bir sonraki
    ayetin meali küçük harfle başlıyorsa (cümle devam ediyorsa) dokunmaz."""
    out = list(texts)
    for i, t in enumerate(out):
        if not t or t.startswith("^") or not _ENDS_OPEN.search(t):
            continue
        nxt = next((x for x in out[i + 1:] if not x.startswith("^")), "")
        if not _STARTS_LOWER.match(nxt):
            out[i] = t + "."
    return out


def dump(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main() -> int:
    CACHE.mkdir(parents=True, exist_ok=True)
    info_path = fetch(f"{QURAN_API}/info.json", CACHE / "info.json")
    info = json.loads(info_path.read_text(encoding="utf-8"))

    print("Arapça metin ve okunuş indiriliyor…")
    arabic = load_edition("ara-quranuthmanihaf")
    arabic_plain = load_edition("ara-quranuthmanihaf1")
    okunus = load_edition("tur-latinalphabet1")

    print("Mealler indiriliyor…")
    with ThreadPoolExecutor(6) as ex:
        meal_data = dict(zip(MEALS, ex.map(lambda m: load_edition(MEALS[m][0]), MEALS)))

    print("Tefsir indiriliyor…")

    def tafsir(s: int):
        p = fetch(f"{TAFSIR_API}/turkish-mokhtasar/{s}.json", CACHE / "tafsir" / f"{s}.json")
        return {a["ayah"]: a["text"] for a in json.loads(p.read_text(encoding="utf-8"))}

    with ThreadPoolExecutor(8) as ex:
        tafsirs = dict(zip(range(1, 115), ex.map(tafsir, range(1, 115))))

    order_of = {s: i + 1 for i, s in enumerate(REVELATION_ORDER)}
    assert sorted(REVELATION_ORDER) == list(range(1, 115))

    surahs = []
    global_index = 0
    all_ar: list = []
    all_ok: list = []
    all_tf: list = []
    all_meal: dict[str, list] = {mid: [] for mid in MEALS}
    for ch in info["chapters"]:
        s = ch["chapter"]
        verses = ch["verses"]
        n = len(verses)
        name_tr, meaning = SURAH_TR[s - 1]
        juz_list = sorted({v["juz"] for v in verses})
        sajdas = [v["verse"] for v in verses if v["sajda"]]
        surahs.append({
            "n": s,
            "name": name_tr,
            "ar": SURAH_AR[s - 1],
            "en": ch["name"],
            "meaning": meaning,
            "place": "Mekke" if ch["revelation"].lower().startswith("mec") else "Medine",
            "order": order_of[s],
            "ayahs": n,
            "start": global_index + 1,  # Kur'an genelindeki ilk ayet sırası (1..6236)
            "page": verses[0]["page"],
            "juz": juz_list,
            "sajda": sajdas,
        })

        ar = [clean_arabic(arabic[(s, i)]) for i in range(1, n + 1)]
        plain = [arabic_plain[(s, i)].replace("‏", "").strip() for i in range(1, n + 1)]
        ok = [clean_okunus(okunus[(s, i)]) for i in range(1, n + 1)]
        pages = [v["page"] for v in verses]
        juz = [v["juz"] for v in verses]
        all_ar.append({"t": ar, "p": plain, "pg": pages, "j": juz})
        all_ok.append(ok)
        for mid in MEALS:
            texts = [clean_tr(meal_data[mid][(s, i)]) for i in range(1, n + 1)]
            all_meal[mid].append(punctuate(group_duplicates(texts)))
        tf = [clean_tr(tafsirs[s].get(i, "")) for i in range(1, n + 1)]
        all_tf.append(group_duplicates(tf))
        global_index += n

    # Her katman tek dosya: web'de tek istekte yüklenir, dosya sayısı az kalır.
    for old in ("ar", "okunus", "tefsir"):
        shutil.rmtree(OUT / old, ignore_errors=True)
    for mid in MEALS:
        shutil.rmtree(OUT / "meal" / mid, ignore_errors=True)
    dump(OUT / "ar.json", all_ar)
    dump(OUT / "okunus.json", all_ok)
    dump(OUT / "tefsir.json", all_tf)
    for mid in MEALS:
        dump(OUT / "meal" / f"{mid}.json", all_meal[mid])

    meta = {
        "surahs": surahs,
        "juz": [
            {"n": j["juz"], "s": j["start"]["chapter"], "a": j["start"]["verse"],
             "es": j["end"]["chapter"], "ea": j["end"]["verse"]}
            for j in info["juzs"]["references"]
        ],
        "sajdas": [
            {"s": x["chapter"], "a": x["verse"]} for x in info["sajdas"]["references"]
        ],
        "meals": [
            {"id": mid, "name": v[1], "desc": v[2]} for mid, v in MEALS.items()
        ],
        "tefsir": {
            "name": "el-Muhtasar fi't-Tefsîr",
            "desc": "Tefsir Araştırmaları Merkezi tarafından hazırlanan özet tefsirin Türkçe tercümesi (quranenc.com).",
        },
        "total": global_index,
    }
    dump(OUT / "meta.json", meta)

    print("Nevevî Kırk Hadis indiriliyor…")
    ar40 = json.loads(fetch(f"{HADITH_API}/ara-nawawi.min.json", CACHE / "hadith" / "ara-nawawi.json").read_text(encoding="utf-8"))
    tr40 = json.loads(fetch(f"{HADITH_API}/tur-nawawi.min.json", CACHE / "hadith" / "tur-nawawi.json").read_text(encoding="utf-8"))
    ar_by_n = {h["hadithnumber"]: h["text"] for h in ar40["hadiths"]}
    kirk = []
    for h in tr40["hadiths"]:
        text = clean_tr(h["text"])
        m = re.search(r"\[([^\]]+)\]\s*$", text)
        source = m.group(1) if m else ""
        if m:
            text = text[: m.start()].strip()
        kirk.append({"n": h["hadithnumber"], "tr": text, "ar": ar_by_n.get(h["hadithnumber"], "").strip(), "source": source})
    dump(DATA_OUT / "kirk_hadis.json", kirk)

    total = sum(f.stat().st_size for f in OUT.rglob("*.json"))
    print(f"Tamamlandı: {global_index} ayet, {len(surahs)} sure, {total / 1e6:.1f} MB veri yazıldı.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
