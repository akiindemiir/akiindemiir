"""Bütünlük doğrulaması (dogrula) ve yöntem doğrulaması (dogrulama).

dogrula   : Bir rapor klasöründeki her dosyayı HASH_LISTESI.txt ile, işlem kaydını hash zinciriyle doğrular.
dogrulama : Doğru sonucu önceden bilinen başvuru veri setiyle aracın kendisini sınar (ISO/IEC 27041 yaklaşımı:
            yöntemin amaca uygunluğunun ve doğruluğunun belgelenmesi) ve imzalanabilir bir doğrulama raporu üretir.
"""

from __future__ import annotations

import contextlib
import datetime as _dt
import hashlib
import io
import json
import os
import random
import re
import shutil
import sqlite3
import tempfile
import time
import zipfile

from . import TOOL_NAME, __version__
from .evidence import hash_file, tool_fingerprint, verify_custody_log

# --------------------------------------------------------------------------- #
# dogrula: rapor klasörü bütünlüğü
# --------------------------------------------------------------------------- #

_LINE = re.compile(r"^([0-9a-f]{64})  (.+)$")
_CHAIN = re.compile(r"İşlem kaydı zinciri: (\d+) kayıt, son kayıt hash'i ([0-9a-f]{64})")


def verify_case_folder(folder: str) -> dict:
    listing = os.path.join(folder, "HASH_LISTESI.txt")
    if not os.path.isfile(listing):
        return {"sonuc": False, "hata": f"HASH_LISTESI.txt bulunamadı: {folder}"}
    expected, chain_expect = {}, None
    with open(listing, encoding="utf-8") as fh:
        for line in fh:
            line = line.rstrip("\n")
            m = _LINE.match(line)
            if m:
                expected[m.group(2).replace("\\", "/")] = m.group(1)
            c = _CHAIN.search(line)
            if c:
                chain_expect = (int(c.group(1)), c.group(2))
    ok_files, bad, missing = 0, [], []
    for rel, h in expected.items():
        p = os.path.join(folder, *rel.split("/"))
        if not os.path.isfile(p):
            missing.append(rel)
        elif hash_file(p, ("sha256",))["sha256"] != h:
            bad.append(rel)
        else:
            ok_files += 1
    unlisted = []
    for root, _dirs, files in os.walk(folder):
        rel_root = os.path.relpath(root, folder).replace("\\", "/")
        if rel_root.split("/")[0] == "2_calisma":
            continue
        for f in files:
            rel = f if rel_root == "." else f"{rel_root}/{f}"
            if rel != "HASH_LISTESI.txt" and rel not in expected:
                unlisted.append(rel)
    log_path = os.path.join(folder, "islem_kaydi.jsonl")
    chain = verify_custody_log(log_path) if os.path.isfile(log_path) else {"gecerli": False, "hata": "kayıt yok"}
    chain_match = None
    if chain_expect and chain.get("gecerli"):
        chain_match = chain["kayit"] == chain_expect[0] and chain["son_hash"] == chain_expect[1]
    result = bool(expected) and not bad and not missing and chain.get("gecerli") and chain_match is not False
    return {"sonuc": result, "dogrulanan_dosya": ok_files, "degismis": bad, "eksik": missing,
            "listede_olmayan": unlisted, "islem_kaydi": chain, "zincir_listeyle_uyumlu": chain_match}


def print_verification(folder: str, r: dict) -> None:
    print(f"\nKlasör: {folder}")
    if r.get("hata"):
        print(f"SONUÇ: DOĞRULANAMADI – {r['hata']}")
        return
    print(f"Hash listesiyle eşleşen dosya: {r['dogrulanan_dosya']}")
    for k, lbl in (("degismis", "DEĞİŞMİŞ dosya"), ("eksik", "EKSİK dosya"), ("listede_olmayan", "Listede olmayan "
                                                                                                    "(sonradan eklenmiş) dosya")):
        for f in r[k]:
            print(f"  {lbl}: {f}")
    ch = r["islem_kaydi"]
    print("İşlem kaydı zinciri: " + (f"GEÇERLİ ({ch['kayit']} kayıt)" if ch.get("gecerli") else f"BOZUK – {ch.get('hata')}"))
    if r["zincir_listeyle_uyumlu"] is False:
        print("  Kayıt sayısı/son hash, hash listesindeki değerle uyuşmuyor (sondan kayıt silinmiş olabilir).")
    print("SONUÇ: " + ("BÜTÜNLÜK DOĞRULANDI – klasör değiştirilmemiş." if r["sonuc"] else
                       "BÜTÜNLÜK BOZULMUŞ – yukarıdaki farklara bakın."))


# --------------------------------------------------------------------------- #
# dogrulama: yöntem doğrulaması
# --------------------------------------------------------------------------- #

class _Suite:
    def __init__(self):
        self.results = []

    def check(self, kid, name, purpose, expected, actual, ok):
        self.results.append({"kimlik": kid, "ad": name, "amac": purpose, "beklenen": str(expected),
                             "gerceklesen": str(actual), "sonuc": "GEÇTİ" if ok else "KALDI"})

    def error(self, kid, name, purpose, exc):
        self.results.append({"kimlik": kid, "ad": name, "amac": purpose, "beklenen": "hatasız çalışma",
                             "gerceklesen": f"{type(exc).__name__}: {exc}", "sonuc": "KALDI"})


def _run_analysis(source, out_root, **kw):
    from .cli import analyze, make_args
    args = make_args(source=source, out=out_root, formats="json,case", no_older=kw.pop("no_older", True), **kw)
    with contextlib.redirect_stdout(io.StringIO()):
        out = analyze(args)
    with open(os.path.join(out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
        return out, json.load(fh)


def _msgs(rep):
    return [m for c in rep["chats"] for m in c["messages"]]


def _findings(rep):
    return sorted((c["name"], m["date"], m["sender"], m["content"], m["recovery_label"] or "")
                  for c in rep["chats"] for m in c["messages"])


def _build_large(path: str, n: int, n_delete: int, seed: int = 7):
    """n mesajlık veritabanı; yarısı checkpoint sonrası (ana DB), yarısı WAL'da silinmiş n_delete mesaj."""
    from . import referans as ref
    rnd = random.Random(seed)
    for s in ("", "-wal", "-shm"):
        if os.path.exists(path + s):
            os.remove(path + s)
    con = sqlite3.connect(path)
    con.execute("PRAGMA secure_delete=OFF")
    con.execute("PRAGMA journal_mode=WAL")
    con.execute("PRAGMA wal_autocheckpoint=0")
    con.executescript(ref.SCHEMA)
    for name, ent in ref.ENT.items():
        con.execute("INSERT INTO Z_PRIMARYKEY VALUES (?,?,0,0)", (ent, name))
    for c in range(1, 21):
        con.execute("INSERT INTO ZWACHATSESSION (Z_PK,Z_ENT,Z_OPT,ZSESSIONTYPE,ZCONTACTJID,ZPARTNERNAME) "
                    "VALUES (?,?,1,0,?,?)", (c, ref.ENT["WAChatSession"], f"90555{c:07d}@s.whatsapp.net", f"Kişi {c}"))
    rows = []
    for pk in range(1, n + 1):
        c = rnd.randint(1, 20)
        rows.append((pk, ref.ENT["WAMessage"], 2, pk % 2, 0, pk, c, ref.BASE + pk * 60,
                     None if pk % 2 else f"90555{c:07d}@s.whatsapp.net", f"V{pk:010d}",
                     f"Doğrulama mesajı {pk} " + "çğıöşü " * rnd.randint(1, 10)))
    con.executemany("INSERT INTO ZWAMESSAGE (Z_PK,Z_ENT,Z_OPT,ZISFROMME,ZMESSAGETYPE,ZSORT,ZCHATSESSION,ZMESSAGEDATE,"
                    "ZFROMJID,ZSTANZAID,ZTEXT) VALUES (?,?,?,?,?,?,?,?,?,?,?)", rows)
    con.commit()
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    deleted = rnd.sample(range(1, n + 1), n_delete)
    half = n_delete // 2
    con.executemany("DELETE FROM ZWAMESSAGE WHERE Z_PK=?", [(d,) for d in deleted[:half]])
    con.commit()
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    con.executemany("DELETE FROM ZWAMESSAGE WHERE Z_PK=?", [(d,) for d in deleted[half:]])
    con.commit()
    shutil.copyfile(path, path + ".k")
    shutil.copyfile(path + "-wal", path + ".k-wal")
    con.close()
    os.replace(path + ".k", path)
    os.replace(path + ".k-wal", path + "-wal")
    if os.path.exists(path + "-shm"):
        os.remove(path + "-shm")
    return set(deleted)


def run_validation(out_root: str) -> tuple[str, dict]:
    from . import referans as ref
    from .backup import IOSBackup, WrongPassword
    from .chatstorage import DELETED, OLDER_DELETED, PREVIOUS, REVOKED, cocoa_to_dt
    from .cli import parse_tz
    from .report import fmt_dt

    started = time.time()
    tmp = tempfile.mkdtemp(prefix="wa_dogrulama_")
    suite = _Suite()
    data = ref.main(os.path.join(tmp, "referans"))
    hist = ref.build_history(os.path.join(tmp, "gecmis"))
    runs = os.path.join(tmp, "calisma")

    # V01 hash algoritmaları (bilinen test vektörleri, RFC 1321 / FIPS 180)
    p = os.path.join(tmp, "abc.txt")
    with open(p, "wb") as fh:
        fh.write(b"abc")
    h = hash_file(p)
    exp = {"md5": "900150983cd24fb0d6963f7d28e17f72", "sha1": "a9993e364706816aba3e25717850c26c9cd0d89d",
           "sha256": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"}
    suite.check("V01", "Hash algoritmaları", "MD5, SHA-1, SHA-256 hesaplamasının standart test vektörleriyle doğruluğu",
                exp, h, h == exp)

    # V02 zaman dönüşümü: Apple zamanı takvimden bağımsız hesaplanır; yerel saat Türkiye'nin gerçek kurallarıdır
    tz = parse_tz("Europe/Istanbul")
    epoch = _dt.datetime(2001, 1, 1, tzinfo=_dt.timezone.utc)
    cases = {"2001-01-01 00:00:01": "01.01.2001 02:00:01",   # Cocoa 1 sn; Türkiye kış saati UTC+2
             "2015-01-15 12:00:00": "15.01.2015 14:00:00",   # 2016 öncesi kış: UTC+2
             "2015-07-16 12:00:00": "16.07.2015 15:00:00",   # 2016 öncesi yaz: UTC+3
             "2020-01-15 12:00:00": "15.01.2020 15:00:00"}   # 2016 sonrası sabit UTC+3
    actual, ok = {}, True
    for utc_s, local_s in cases.items():
        utc = _dt.datetime.strptime(utc_s, "%Y-%m-%d %H:%M:%S").replace(tzinfo=_dt.timezone.utc)
        cocoa = (utc - epoch).total_seconds()
        d = cocoa_to_dt(cocoa)
        got = (d.strftime("%Y-%m-%d %H:%M:%S") if d else None, fmt_dt(d, tz) if d else None)
        actual[f"{cocoa:.0f}"] = got
        ok &= got == (utc_s, local_s)
    suite.check("V02", "Zaman dönüşümü", "Apple Cocoa zamanının UTC'ye ve Europe/Istanbul'a (2016 öncesi yaz/kış "
                "saati dahil) doğru çevrilmesi", cases, actual, ok)

    # V03 canlı kayıt okuma
    try:
        before = {f: hash_file(os.path.join(dp, f))["sha256"] for dp, _d, fs in os.walk(data["plain"]) for f in fs}
        out, rep = _run_analysis(data["plain"], runs)
        live = [m for m in _msgs(rep) if not m["recovered"]]
        live_chats = [c for c in rep["chats"] if not c["name"].startswith("SİLİNMİŞ")]
        suite.check("V03", "Canlı kayıt okuma", "Şifresiz yedekten canlı mesaj ve sohbetlerin eksiksiz okunması",
                    "103 canlı mesaj, 2 canlı sohbet", f"{len(live)} canlı mesaj, {len(live_chats)} canlı sohbet",
                    len(live) == 103 and len(live_chats) == 2)
        rec = {m["text"]: m["recovery_label"] for m in _msgs(rep) if m["recovered"]}
        want = {**{t: DELETED for t in ref.EXPECT_DELETED_DB + ref.EXPECT_DELETED_WAL},
                ref.EXPECT_PREVIOUS: PREVIOUS, ref.EXPECT_REVOKED: REVOKED}
        got = {t: rec.get(t) for t in want}
        suite.check("V04", "Silinmiş kayıt kurtarma (başvuru senaryosu)",
                    "Ana DB serbest alanı ve WAL'dan silinmiş, düzenlenmiş ve herkesten silinmiş mesajların doğru "
                    "sınıflandırılarak kurtarılması", want, got, got == want)
        deleted_chat = any(c["name"].startswith("SİLİNMİŞ SOHBET") and "Mehmet" in c["name"] for c in rep["chats"])
        suite.check("V05", "Silinmiş sohbetin tespiti", "Tamamen silinen sohbet oturumunun adıyla kurtarılması",
                    "SİLİNMİŞ SOHBET: Mehmet Demir", "bulundu" if deleted_chat else "bulunamadı", deleted_chat)
        fp = [m for m in _msgs(rep) if m["recovered"] and m["text"] and "olağan" in m["text"]]
        suite.check("V06", "Yanlış pozitif denetimi", "Canlı mesajların 'kurtarılmış' olarak raporlanmaması",
                    0, len(fp), not fp)
        after = {f: hash_file(os.path.join(dp, f))["sha256"] for dp, _d, fs in os.walk(data["plain"]) for f in fs}
        suite.check("V07", "Delil değişmezliği", "İnceleme sırasında kaynak yedek dosyalarının hiç değişmemesi "
                    "(salt-okunur işlem)", f"{len(before)} dosya, hash'ler aynı",
                    f"{len(after)} dosya, " + ("hash'ler aynı" if before == after else "FARK VAR"), before == after)
        chain = verify_custody_log(os.path.join(out, "islem_kaydi.jsonl"))
        tampered = os.path.join(tmp, "bozuk.jsonl")
        with open(os.path.join(out, "islem_kaydi.jsonl"), encoding="utf-8") as fh:
            lines = fh.readlines()
        lines[2] = lines[2].replace("Kaynak", "KAYNAK", 1) if "Kaynak" in lines[2] else lines[2].replace("a", "b", 1)
        with open(tampered, "w", encoding="utf-8") as fh:
            fh.writelines(lines)
        detected = not verify_custody_log(tampered)["gecerli"]
        suite.check("V08", "İşlem kaydı zinciri", "Delil zinciri kaydının doğrulanması ve tek karakterlik "
                    "değişikliğin tespiti", "sağlam kayıt geçerli, değiştirilmiş kayıt reddedilir",
                    f"sağlam: {'geçerli' if chain['gecerli'] else 'geçersiz'}, değiştirilmiş: "
                    f"{'reddedildi' if detected else 'KABUL EDİLDİ'}", chain["gecerli"] and detected)
        folder = verify_case_folder(out)
        suite.check("V09", "Rapor klasörü bütünlüğü", "Üretilen rapor klasörünün hash listesine göre doğrulanması",
                    "tüm dosyalar eşleşir", f"{folder['dogrulanan_dosya']} dosya eşleşti, değişmiş "
                    f"{len(folder['degismis'])}, eksik {len(folder['eksik'])}", folder["sonuc"])
        case_doc = json.load(open(os.path.join(out, "3_rapor", "WhatsApp_CASE.jsonld"), encoding="utf-8"))
        n_msg = sum(1 for n in case_doc["@graph"] if n["@type"] == "uco-observable:Message")
        n_file = sum(1 for n in case_doc["@graph"] if n["@type"] == "uco-observable:File")
        suite.check("V10", "CASE/UCO dışa aktarımı", "Standart çıktının tüm mesajları ve delil dosyalarını içermesi",
                    f"{len(_msgs(rep))} mesaj, {len(rep['evidence'])} dosya", f"{n_msg} mesaj, {n_file} dosya",
                    n_msg == len(_msgs(rep)) and n_file == len(rep["evidence"]))
        _o2, rep2 = _run_analysis(data["plain"], runs)
        same = _findings(rep) == _findings(rep2)
        suite.check("V11", "Tekrarlanabilirlik", "Aynı delilin iki kez incelenmesinde aynı bulguların elde edilmesi",
                    "bulgular birebir aynı", "aynı" if same else "FARKLI", same)
    except Exception as exc:  # pragma: no cover - doğrulama raporunda görünür
        suite.error("V03-11", "Başvuru senaryosu", "Canlı/silinmiş kayıt, bütünlük ve dışa aktarım", exc)

    # V12 şifreli yedek
    try:
        _o, rep_enc = _run_analysis(data["enc"], runs, password=ref.PASSWORD)
        same = _findings(rep_enc) == _findings(rep)
        try:
            IOSBackup(data["enc"], "yanlis-parola", workdir=tmp)
            rejected = False
        except WrongPassword:
            rejected = True
        suite.check("V12", "Şifreli yedek", "Doğru parolayla şifreli yedeğin çözülüp şifresizle aynı bulguların "
                    "elde edilmesi; yanlış parolanın reddedilmesi", "aynı bulgular, yanlış parola reddedilir",
                    f"bulgular {'aynı' if same else 'FARKLI'}, yanlış parola "
                    f"{'reddedildi' if rejected else 'KABUL EDİLDİ'}", same and rejected)
    except Exception as exc:
        suite.error("V12", "Şifreli yedek", "Şifreli yedeğin çözülmesi", exc)

    # V13 önceki yedekle karşılaştırma
    try:
        _o, rep_h = _run_analysis(hist["current"], runs, no_older=False, older=[hist["older"]], password=ref.PASSWORD)
        rec = {m["text"]: m["recovery_label"] for m in _msgs(rep_h) if m["recovered"]}
        want = ref.EXPECT_DELETED_DB + ref.EXPECT_DELETED_WAL
        found = [t for t in want if rec.get(t) == OLDER_DELETED]
        carved = rep_h["summary"].get("Kurtarılan – silinmiş mesaj (oyma)")
        suite.check("V13", "Önceki yedekle karşılaştırma", "İz bırakmadan (secure_delete + VACUUM) silinmiş "
                    "mesajların önceki yedekten geri getirilmesi", f"{len(want)} mesaj, oyma 0",
                    f"{len(found)} mesaj, oyma {carved}", len(found) == len(want) and carved == 0)
    except Exception as exc:
        suite.error("V13", "Önceki yedekle karşılaştırma", "Önceki yedekten geri getirme", exc)

    # V14 kaynak çözümleme (Snapshot düzeni, üst klasör, zip)
    try:
        snap_root = os.path.join(tmp, "snap", os.path.basename(data["plain"]))
        shutil.copytree(data["plain"], os.path.join(snap_root, "Snapshot"))
        for f in ("Info.plist", "Status.plist"):
            shutil.copy2(os.path.join(snap_root, "Snapshot", f), os.path.join(snap_root, f))
        open(os.path.join(snap_root, "Manifest.plist"), "wb").close()
        z = os.path.join(tmp, "yedek.zip")
        with zipfile.ZipFile(z, "w") as zf:
            for dp, _d, fs in os.walk(data["plain"]):
                for f in fs:
                    full = os.path.join(dp, f)
                    zf.write(full, os.path.relpath(full, os.path.dirname(data["plain"])))
        counts = {}
        for label, src in (("Snapshot düzeni", snap_root), ("üst klasör", os.path.dirname(snap_root)),
                           ("zip arşivi", z)):
            _o, r = _run_analysis(src, runs)
            counts[label] = sum(1 for m in _msgs(r) if not m["recovered"])
        suite.check("V14", "Kaynak çözümleme", "Yedeğin farklı biçimlerde verilmesinde (Snapshot düzeni, üst klasör, "
                    "zip) aynı verinin bulunması", "her biçimde 103 canlı mesaj", counts,
                    all(v == 103 for v in counts.values()))
    except Exception as exc:
        suite.error("V14", "Kaynak çözümleme", "Farklı kaynak biçimleri", exc)

    # V15 duyarlılık ve kesinlik (büyük veri)
    try:
        big = os.path.join(tmp, "buyuk", "ChatStorage.sqlite")
        os.makedirs(os.path.dirname(big))
        deleted = _build_large(big, 5000, 300)
        _o, rb = _run_analysis(big, runs)
        got = set()
        for m in _msgs(rb):
            if m["recovered"]:
                mm = re.match(r"Doğrulama mesajı (\d+) ", m["text"] or "")
                if mm:
                    got.add(int(mm.group(1)))
        tp = len(got & deleted)
        recall = tp / len(deleted)
        precision = tp / len(got) if got else 0.0
        suite.check("V15", "Kurtarma duyarlılığı ve kesinliği", "5.000 mesajlık veritabanında silinen 300 mesajın "
                    "kurtarılma oranı (duyarlılık) ve yanlış pozitif oranı (kesinlik)",
                    "duyarlılık ≥ %95, kesinlik %100", f"duyarlılık %{recall * 100:.1f} ({tp}/{len(deleted)}), "
                    f"kesinlik %{precision * 100:.1f}", recall >= 0.95 and precision == 1.0)
    except Exception as exc:
        suite.error("V15", "Kurtarma duyarlılığı ve kesinliği", "Büyük veri", exc)

    passed = sum(1 for r in suite.results if r["sonuc"] == "GEÇTİ")
    total = len(suite.results)
    report = {
        "baslik": "Yöntem Doğrulama Raporu",
        "arac": tool_fingerprint(),
        "tarih_utc": _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sure_sn": round(time.time() - started, 1),
        "sonuc": "BAŞARILI" if passed == total else "BAŞARISIZ",
        "gecen": passed, "toplam": total,
        "testler": suite.results,
        "veri_seti": "Araçla birlikte gelen sentetik başvuru veri seti (wa_forensic/referans.py); gerçek kişisel veri "
                     "içermez, doğru sonuçları önceden bilinir.",
    }
    dest = os.path.join(out_root, "WA_Dogrulama_" + _dt.datetime.now().strftime("%Y%m%d_%H%M%S"))
    os.makedirs(dest, exist_ok=True)
    with open(os.path.join(dest, "DOGRULAMA_RAPORU.json"), "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=1)
    _write_validation_pdf(report, os.path.join(dest, "DOGRULAMA_RAPORU.pdf"))
    with open(os.path.join(dest, "HASH_LISTESI.txt"), "w", encoding="utf-8") as fh:
        for f in sorted(os.listdir(dest)):
            if f != "HASH_LISTESI.txt":
                fh.write(f"{hashlib.sha256(open(os.path.join(dest, f), 'rb').read()).hexdigest()}  {f}\n")
    shutil.rmtree(tmp, ignore_errors=True)
    return dest, report


def _write_validation_pdf(rep: dict, path: str) -> None:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import LongTable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    from .report import _pdf_text, _register_fonts
    reg, bold, glyphs, _f = _register_fonts(None)
    T = lambda s: _pdf_text(s, glyphs)  # noqa: E731
    base = ParagraphStyle("b", fontName=reg, fontSize=8.5, leading=11)
    small = ParagraphStyle("s", parent=base, fontSize=7, leading=9)
    h1 = ParagraphStyle("h1", parent=base, fontName=bold, fontSize=16, leading=20, spaceAfter=6)
    h2 = ParagraphStyle("h2", parent=base, fontName=bold, fontSize=11.5, leading=14, spaceBefore=8, spaceAfter=4,
                        textColor=colors.HexColor("#0B3D2E"))
    hdr = ParagraphStyle("hdr", parent=small, fontName=bold, textColor=colors.white)
    tool = rep["arac"]
    story = [Paragraph(T(f"{rep['baslik']} – {TOOL_NAME} v{__version__}"), h1),
             Paragraph(T(f"Tarih (UTC): {rep['tarih_utc']} · Süre: {rep['sure_sn']} sn · Sonuç: {rep['sonuc']} "
                         f"({rep['gecen']}/{rep['toplam']} test geçti)"), base),
             Spacer(1, 3 * mm),
             Paragraph(T("Amaç: Aracın WhatsApp iOS verisi üzerindeki edinim, analiz ve kurtarma işlevlerinin, doğru "
                         "sonucu önceden bilinen bir başvuru veri setiyle sınanarak amaca uygunluğunun ve "
                         "doğruluğunun belgelenmesi (ISO/IEC 27041 yöntem doğrulaması yaklaşımı; NIST CFTT test "
                         "ilkeleri). " + rep["veri_seti"]), small),
             Paragraph(T("Araç kimliği"), h2)]
    rows = [["Kaynak kodu SHA-256", tool["kaynak_kodu_sha256"]]] + \
        [[f"Kütüphane: {k}", v] for k, v in tool["kutuphaneler"].items()]
    t = Table([[Paragraph(T(a), small), Paragraph(T(b), small)] for a, b in rows], colWidths=[45 * mm, 135 * mm])
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#B8C4BF")),
                           ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    story += [t, Paragraph(T("Test sonuçları"), h2)]
    data = [[Paragraph(T(x), hdr) for x in ("No", "Test / amaç", "Beklenen", "Gerçekleşen", "Sonuç")]]
    st = TableStyle([("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#B8C4BF")),
                     ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0B3D2E")), ("VALIGN", (0, 0), (-1, -1), "TOP")])
    for i, r in enumerate(rep["testler"], 1):
        data.append([Paragraph(T(r["kimlik"]), small), Paragraph(T(r["ad"] + " – " + r["amac"]), small),
                     Paragraph(T(r["beklenen"]), small), Paragraph(T(r["gerceklesen"]), small),
                     Paragraph(T(r["sonuc"]), small)])
        st.add("BACKGROUND", (4, i), (4, i), colors.HexColor("#DFF3E6" if r["sonuc"] == "GEÇTİ" else "#FDE2E2"))
    tb = LongTable(data, colWidths=[11 * mm, 55 * mm, 45 * mm, 52 * mm, 17 * mm], repeatRows=1)
    tb.setStyle(st)
    story += [tb, Spacer(1, 8 * mm), Paragraph(T("Doğrulamayı yapan / onaylayan"), h2)]
    sign = Table([[Paragraph(T(x), small), ""] for x in ("Ad soyad", "Unvan", "Tarih", "İmza")],
                 colWidths=[40 * mm, 100 * mm], rowHeights=[9 * mm] * 4)
    sign.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#B8C4BF"))]))
    story.append(sign)

    def on_page(c, doc):
        c.saveState()
        c.setFont(reg, 7)
        c.drawString(15 * mm, 9 * mm, f"{TOOL_NAME} v{__version__} · Yöntem doğrulama raporu")
        c.drawRightString(A4[0] - 15 * mm, 9 * mm, f"Sayfa {doc.page}")
        c.restoreState()

    SimpleDocTemplate(path, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=14 * mm,
                      bottomMargin=16 * mm, title="Yöntem Doğrulama Raporu").build(story, onFirstPage=on_page,
                                                                                    onLaterPages=on_page)

