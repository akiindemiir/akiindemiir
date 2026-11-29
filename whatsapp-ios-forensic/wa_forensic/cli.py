"""Komut satırı ve etkileşimli arayüz."""

from __future__ import annotations

import argparse
import copy
import datetime as _dt
import getpass
import glob
import os
import re
import shutil
import sqlite3
import subprocess
import sys

from . import TOOL_NAME, __version__
from .case_uco import CASE_VERSION, write_case
from .backup import (APP_LABELS, CHATSTORAGE, WHATSAPP_BUSINESS_DOMAIN, WHATSAPP_DOMAIN, WHATSAPP_DOMAINS, BackupError,
                     BackupInfo, IOSBackup, PasswordRequired, WrongPassword, backup_file_id, default_backup_roots,
                     meta_file,
                     list_backups, read_backup_info)
from .chatstorage import (DELETED, OLDER_DELETED, PREVIOUS, REVOKED, ChatStorage, build_chats, classify_recovered,
                          compare_with_older, merge_recovered, unify_sessions)
from .device import DeviceError
from .arama import hit_counts, keyword_hits, parse_terms
from .evidence import (CustodyLog, copy_evidence, evidence_record, hash_file, host_info, tool_fingerprint, utc_iso,
                       utc_now)
from .report import fmt_dt, tz_label, write_csv, write_docx, write_html, write_json, write_pdf
from .source import resolve_source
from .sqlite_carver import Carver

ROLES = {
    CHATSTORAGE: "Ana veritabanı (ChatStorage.sqlite)",
    CHATSTORAGE + "-wal": "Önceden yazma günlüğü (WAL)",
    CHATSTORAGE + "-shm": "Paylaşımlı bellek dizini (SHM)",
}
INDEX_FILES = ("Manifest.db", "Manifest.plist", "Info.plist", "Status.plist")

DISCLAIMER = (
    "Bu rapor otomatik bir adli analiz aracıyla üretilmiştir. 'Kurtarılan' olarak işaretli kayıtlar, SQLite "
    "veritabanının WAL dosyası, serbest sayfaları ve ayrılmamış alanlarında kalan kalıntılardan ya da aynı cihazın "
    "önceki yedeklerinden yeniden kurulmuştur; kısmi, eski sürüm veya bağlamından kopuk olabilir. Delil değeri "
    "bakımından her kurtarılan kayıt, raporda belirtilen konum ve SHA-256 değeri üzerinden bir uzman tarafından "
    "doğrulanmalıdır. Kişisel verilerin işlenmesi ve delil olarak kullanılması 6698 sayılı KVKK, 5237 sayılı TCK "
    "(m.132-136, 243-245), 5271 sayılı CMK (m.134, 206, 217) ve 6100 sayılı HMK (m.189) çerçevesinde hukuka uygun "
    "olmalıdır."
)

DEFAULTS = dict(source=None, backup=None, db=None, device=False, udid=None, full_backup=False, wait=None, continuous=False,
                password=None, out=None, case_no="", examiner="", notes="", formats="pdf,docx,html,csv,json,case",
                utc_offset=None, tz_name="Europe/Istanbul", keywords=None, font=None, no_carve=False, chat=None, date_from=None, date_to=None,
                older=None, no_older=False, app=None)


def make_args(**kw) -> argparse.Namespace:
    d = dict(DEFAULTS)
    d.update(kw)
    return argparse.Namespace(**d)


def parse_tz(spec: str | None):
    """'+03:00' gibi sabit fark ya da 'Europe/Istanbul' gibi IANA saat dilimi.

    IANA dilimi tarihsel kuralları (ör. Türkiye'nin 2016 öncesi yaz/kış saati) uygular; sabit fark uygulamaz."""
    spec = (spec or "Europe/Istanbul").strip()
    m = re.fullmatch(r"(?:UTC)?([+-])(\d{1,2}):?(\d{2})?", spec)
    if m:
        sign = 1 if m.group(1) == "+" else -1
        return _dt.timezone(sign * _dt.timedelta(hours=int(m.group(2)), minutes=int(m.group(3) or 0)))
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo(spec)
    except Exception:
        if spec == "Europe/Istanbul":
            print("UYARI: Saat dilimi veritabanı (tzdata) bulunamadı; sabit UTC+03:00 kullanılıyor. 2016 öncesi "
                  "kış aylarındaki mesajlarda saat 1 saat ileri görünebilir. Düzeltmek için: pip install tzdata")
            return _dt.timezone(_dt.timedelta(hours=3))
        raise SystemExit(f"Saat dilimi tanınmadı: {spec}. Örnek: Europe/Istanbul ya da +03:00 "
                         "(Windows'ta IANA dilimleri için 'pip install tzdata' gerekir).")


def parse_offset(s: str) -> _dt.timezone:  # geriye dönük uyumluluk
    return parse_tz(s)


ATTESTATION = (
    "Bu rapordaki bulgular, raporda numaralandırılarak hash değerleri verilen delil dosyaları üzerinde, 'Yöntem' "
    "bölümünde açıklanan yöntem ve 'Araç ve ortam' bölümünde kimliği (kaynak kodu SHA-256) belirtilen yazılım "
    "sürümüyle elde edilmiştir. İnceleme delilin kendisi üzerinde değil çalışma kopyası üzerinde yapılmış; delil "
    "dosyalarının bütünlüğü inceleme başında ve sonunda hash değerleriyle doğrulanmıştır. Aynı delil ve aynı araç "
    "sürümüyle inceleme tekrarlandığında aynı bulgular elde edilir. Bulguların yorumu, raporun 'Sınırlamalar' "
    "bölümü dikkate alınarak yapılmalıdır."
)


def examination_parameters(args, tz) -> dict:
    mode = "USB ile cihazdan edinim" if args.device else "Mevcut yedek / dosya"
    p = {
        "Edinim modu": mode,
        "Verilen kaynak": args.source or args.backup or args.db or ("bağlı iPhone" if args.device else ""),
        "Uygulama": APP_LABELS.get(args.app, "otomatik (WhatsApp, yoksa WhatsApp Business)") if args.app else
        "otomatik (WhatsApp, yoksa WhatsApp Business)",
        "Silinmiş kayıt oyma": "kapalı" if args.no_carve else "açık",
        "Önceki yedeklerle karşılaştırma": "kapalı" if args.no_older else
        ("açık + elle eklenen: " + ", ".join(args.older) if args.older else "açık (otomatik)"),
        "Sohbet filtresi": args.chat or "yok",
        "Tarih aralığı": f"{args.date_from or 'başlangıç'} – {args.date_to or 'son'}",
        "Anahtar kelimeler": args.keywords or "yok",
        "Saat dilimi": tz_label(tz),
        "Çıktı biçimleri": args.formats,
        "Yedek parolası": "verildi (kayda geçirilmedi)" if args.password or os.environ.get("WA_YEDEK_PAROLA")
        else "verilmedi",
    }
    if args.device:
        p["Edinim kapsamı"] = "tam yedek" if args.full_backup else "yalnızca WhatsApp (gerekirse otomatik tam yedek)"
        p["Seçilen cihaz (UDID)"] = args.udid or "takılan ilk iPhone"
    return p


def limitations(args, older_used, carved) -> list:
    out = [
        "Edinim mantıksal düzeydedir (Apple yedekleme servisi): yalnızca iOS'un yedeğe dahil ettiği veriler incelenir; "
        "dosya sisteminin ayrılmamış alanlarına ve yedek dışı tutulan verilere erişilmez.",
        "Mesaj zamanları cihazın kaydettiği değerlerdir (ZMESSAGEDATE); cihaz saatinin doğruluğu ayrıca "
        "değerlendirilmelidir. Ham değer (Apple Cocoa saniyesi) rapor ve CSV'de verilmiştir.",
        "Kişi adları cihazdaki WhatsApp profil adlarına ve sohbet adlarına dayanır; tek başına kimlik tespiti "
        "değildir. Telefon numarası (JID) esas alınmalıdır.",
        "Medya dosyalarının (fotoğraf, video, ses) kendisi incelenmemiş; yalnızca mesaj kayıtlarındaki medya "
        "bilgileri raporlanmıştır.",
    ]
    if carved:
        out.append("Oyma ile kurtarılan kayıtlar veritabanının serbest alanlarındaki kalıntılardır: kısmi olabilir, "
                   "bir kaydın eski sürümü olabilir ve silinme zamanı belirlenemez. Her biri konumu ve SHA-256 "
                   "değeriyle verilmiştir; delil değeri uzmanca değerlendirilmelidir.")
    if older_used:
        out.append("Önceki yedekle karşılaştırmada bulunan mesajların silinme anı, ilgili yedek tarihi ile güncel "
                   "edinim tarihi arasındadır; kesin silinme zamanı belirlenemez. Mesaj, WhatsApp'ın 'sohbeti "
                   "temizle', 'sohbeti sil' ya da süreli mesaj özelliğiyle kalkmış olabilir.")
    if not args.no_carve and not carved:
        out.append("Oyma taramasında kurtarılabilir kalıntı bulunamadı; bu, silinmiş veri olmadığı anlamına gelmez "
                   "(üzerine yazılmış ya da güvenli silinmiş olabilir).")
    return out


def default_out_root() -> str:
    """Raporlar kullanıcı klasöründe, bulut eşitlemesi (OneDrive Masaüstü/Belgeler, iCloud) dışında tutulur."""
    root = os.path.join(os.path.expanduser("~"), "WhatsApp_Adli_Raporlar")
    os.makedirs(root, exist_ok=True)
    return root


def _cloud_synced(path: str) -> bool:
    p = os.path.abspath(path).lower().replace("\\", "/")
    return any(x in p for x in ("/onedrive", "/icloud", "/mobile documents/", "/dropbox", "/google drive"))


def previous_acquisition_roots(out_root: str) -> list[str]:
    """Önceki edinimlerin aranacağı klasörler (eski sürümlerin varsayılan konumları dahil)."""
    home = os.path.expanduser("~")
    bases = [out_root, os.path.join(home, "WhatsApp_Adli_Raporlar"), os.path.join(home, "Desktop"), os.getcwd(),
             os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
    roots, seen = [], set()
    for b in bases:
        for r in sorted(glob.glob(os.path.join(b, "WhatsApp_Adli_Rapor_*", "0_cihaz_yedegi"))):
            rp = os.path.realpath(r)
            if rp not in seen:
                seen.add(rp)
                roots.append(r)
    return roots


def _parse_date(s, tz, end=False):
    if not s:
        return None
    d = _dt.datetime.strptime(s, "%Y-%m-%d")
    if end:
        d = d + _dt.timedelta(days=1) - _dt.timedelta(seconds=1)
    return d.replace(tzinfo=tz)


def _interactive_ok() -> bool:
    try:
        return sys.stdin is not None and sys.stdin.isatty()
    except Exception:
        return False


def _rel(path: str, base: str) -> str:
    try:
        return os.path.relpath(path, base)
    except ValueError:  # Windows'ta farklı sürücü
        return path


def _udid_norm(u) -> str:
    return str(u or "").replace("-", "").upper()


# --------------------------------------------------------------------------- #
# Yedek yardımcıları
# --------------------------------------------------------------------------- #

def open_backup(path: str, password: str | None, workdir: str, log, what: str = "Yedek"):
    """Yedeği açar; şifreliyse parola sorar, hatalı parolada en fazla 3 deneme hakkı verir."""
    info = read_backup_info(path)
    tries = 0
    while True:
        if info.encrypted and not password:
            if not _interactive_ok():
                raise PasswordRequired(f"{what} şifreli; yedek parolası gerekli (--password ya da WA_YEDEK_PAROLA).")
            password = getpass.getpass(f"{what} şifreli. iTunes/Finder yedek parolası (ekranda görünmez): ")
        try:
            return IOSBackup(path, password, workdir=workdir, log=log), password
        except WrongPassword:
            tries += 1
            if not _interactive_ok() or tries >= 3:
                raise
            print("   Parola hatalı, tekrar deneyin.")
            password = None


_DOMAIN_PREF = {WHATSAPP_DOMAIN: 0, "AppDomain-net.whatsapp.WhatsApp": 1, WHATSAPP_BUSINESS_DOMAIN: 2,
                "AppDomain-net.whatsapp.WhatsAppSMB": 3}


def _app_of(domain: str) -> str:
    return "business" if "smb" in (domain or "").lower() else "whatsapp"


def _not_found_message(diag: dict) -> str:
    reasons = []
    if diag.get("whatsapp_kurulu") == "listede yok":
        reasons.append("telefonun uygulama listesinde WhatsApp görünmüyor")
    if not diag.get("whatsapp_alanlari"):
        reasons.append("yedekte WhatsApp'a ait hiçbir dosya kaydı yok")
    elif any("içerik YOK" in c for c in diag.get("chatstorage_kayitlari", [])):
        reasons.append("veritabanı yedeğin dizininde kayıtlı ama içeriği bu klasöre yazılmamış (programın eski "
                       "sürümüyle alınan edinimlerde olabilir). iPhone'u takıp menüde [1]'i seçin; program gerekirse "
                       "kendiliğinden tam yedek alır")
    elif not diag.get("chatstorage_kayitlari"):
        reasons.append("WhatsApp dosyaları var ama ChatStorage.sqlite yok (WhatsApp hiç açılmamış ya da "
                       "numarayla etkinleştirilmemiş olabilir)")
    detail = "; ".join(reasons) or "neden belirlenemedi"
    return (f"WhatsApp ChatStorage.sqlite bu yedekte bulunamadı: {detail}. Ayrıntılar islem_kaydi.jsonl dosyasındaki "
            f"'tanı bilgisi' kaydında. Özet: {diag}")


def extract_chatstorage(bk: IOSBackup, dest_dir: str, log, app: str | None, role_prefix: str = ""):
    """Yedekten WhatsApp (ya da WhatsApp Business) ChatStorage dosyalarını çıkarır ve hash'ler.

    Önce Manifest.db'deki tüm WhatsApp ChatStorage kayıtlarına bakılır (paylaşılan grup kapsayıcısı ya da
    uygulamanın eski Documents konumu); içeriği diskte olan kayıt seçilir. Bulunamazsa, şifresiz yedekte dosya
    içerikleri taranarak ZWAMESSAGE tablolu SQLite veritabanı aranır. O da yoksa tanı bilgisi kaydedilir."""
    cands = bk.chatstorage_candidates()
    if app:
        cands = [c for c in cands if _app_of(c["domain"]) == app]
    cands.sort(key=lambda c: (not c["icerik_var"], _DOMAIN_PREF.get(c["domain"], 9)))
    os.makedirs(dest_dir, exist_ok=True)
    entries = {}
    if cands and cands[0]["icerik_var"]:
        main = cands[0]
        chosen = _app_of(main["domain"])
        entries[CHATSTORAGE] = main
        for suffix in ("-wal", "-shm"):
            e = bk.find(main["domain"], main["relativePath"] + suffix)
            if e:
                entries[CHATSTORAGE + suffix] = e
        others = [f"{c['domain']}/{c['relativePath']}" for c in cands[1:] if c["icerik_var"]]
        if others:
            log.log("Yedekte başka WhatsApp veritabanı da var (incelemek için --uygulama)", diger=others)
    else:
        db_blob, wal_blob = bk.scan_blobs_for_chatstorage()
        if not db_blob:
            diag = bk.diagnostics()
            log.log("ChatStorage.sqlite bulunamadı – tanı bilgisi", **diag)
            raise BackupError(_not_found_message(diag))
        chosen = app or "whatsapp"
        note = "(Manifest.db kaydı yok – içerik taramasıyla bulundu)"
        entries[CHATSTORAGE] = {"fileID": os.path.basename(db_blob), "domain": note, "relativePath": CHATSTORAGE,
                                "flags": 1, "file": None}
        if wal_blob:
            entries[CHATSTORAGE + "-wal"] = {"fileID": os.path.basename(wal_blob), "domain": note,
                                             "relativePath": CHATSTORAGE + "-wal", "flags": 1, "file": None}
        log.log("ChatStorage içerik taramasıyla bulundu", dosya_kimligi=os.path.basename(db_blob),
                wal=os.path.basename(wal_blob) if wal_blob else "yok")
    evidence = []
    for name, entry in entries.items():
        dest = os.path.join(dest_dir, name)
        try:
            meta = bk.extract(entry, dest)
        except BackupError as exc:
            if name == CHATSTORAGE:
                raise
            log.log("Yedekte içerik yok (atlandı)", dosya=name, neden=str(exc))
            continue
        h = hash_file(dest)
        src_hash = hash_file(meta.pop("yedek_kaynak_dosya"))["sha256"]
        log.log("Delil yedekten çıkarıldı", uygulama=APP_LABELS[chosen], dosya=name, alan=entry["domain"],
                goreli_yol=entry["relativePath"], yedek_dosya_kimligi=entry["fileID"], sha256=h["sha256"],
                yedekteki_ham_sha256=src_hash)
        evidence.append(evidence_record(
            dest, role_prefix + ROLES[name], h, yedek_dosya_kimligi=entry["fileID"], alan=entry["domain"],
            goreli_yol=entry["relativePath"], yedekteki_ham_dosya_sha256=src_hash,
            **{k: v for k, v in meta.items() if k in ("LastModified", "Birth", "Size", "ProtectionClass")}))
    return evidence, chosen


def index_evidence(backup_dir: str, role: str, log) -> list:
    recs = []
    for f in INDEX_FILES:
        p = meta_file(backup_dir, f)
        if os.path.isfile(p):
            h = hash_file(p)
            recs.append(evidence_record(p, f"{role}: {f}", h))
            log.log("Yedek dizin dosyası hash'lendi", dosya=f, sha256=h["sha256"])
    return recs


def find_older_backups(udid: str, exclude: str, out_root: str, extra: list | None) -> list:
    """Aynı cihaza (UDID) ait önceki yedekleri bulur: iTunes/Finder yedekleri, arşivlenmiş yedekler ve bu aracın
    önceki edinimleri. Açıkça verilen yollar UDID denetimi olmadan eklenir."""
    roots = default_backup_roots() + previous_acquisition_roots(out_root)
    seen = {os.path.realpath(exclude)} if exclude else set()
    found = []
    for b in list_backups(roots):
        rp = os.path.realpath(b.path)
        if rp in seen or not udid or _udid_norm(b.udid) != _udid_norm(udid):
            continue
        seen.add(rp)
        found.append(b)
    for p in extra or []:
        rp = os.path.realpath(p)
        if rp in seen:
            continue
        seen.add(rp)
        found.append(read_backup_info(p) if os.path.isdir(p) else BackupInfo(path=p, last_backup="dosya"))
    found.sort(key=lambda b: b.last_backup or "")
    return found


# --------------------------------------------------------------------------- #
# İnceleme
# --------------------------------------------------------------------------- #

def analyze(args) -> str:
    tz = parse_tz(args.utc_offset or args.tz_name)
    started = utc_now()
    out_root = args.out or default_out_root()
    out = os.path.join(out_root, "WhatsApp_Adli_Rapor_" + _dt.datetime.now().strftime("%Y%m%d_%H%M%S"))
    ev_dir, work_dir, rep_dir = (os.path.join(out, x) for x in ("1_delil", "2_calisma", "3_rapor"))
    for d in (ev_dir, work_dir, rep_dir):
        os.makedirs(d, exist_ok=True)
    log = CustodyLog(os.path.join(out, "islem_kaydi.jsonl"))
    log.log("İnceleme başlatıldı", arac=TOOL_NAME, surum=__version__, **host_info())
    tool = tool_fingerprint()
    log.log("Araç bütünlüğü", kaynak_kodu_sha256=tool["kaynak_kodu_sha256"], **tool["kutuphaneler"])
    parameters = examination_parameters(args, tz)
    log.log("İnceleme parametreleri", **parameters)
    if _cloud_synced(out):
        log.log("UYARI: çıktı klasörü bulut eşitlemeli bir klasörde", klasor=out)
        print("UYARI: Rapor klasörü OneDrive/iCloud ile eşitlenen bir yerde. Delil ve kişisel veriler buluta "
              "yüklenebilir; --out ile yerel bir klasör seçmeniz önerilir.")
    try:

        evidence, device, live_device = [], None, {}
        password = args.password or os.environ.get("WA_YEDEK_PAROLA")
        app_used = args.app

        # ---- 0) Cihazdan edinim (USB) ----
        if args.device:
            from .device import acquire_from_device
            acq_root = os.path.join(out, "0_cihaz_yedegi")
            backup_dir, live_device, _enc = acquire_from_device(
                acq_root, say=print, udid=args.udid, full_backup=args.full_backup, wait_timeout=args.wait,
                choose=_choose_device if _interactive_ok() else None, log=log)
            args.backup = backup_dir
            args._last_udid = live_device.get("UDID")

        # ---- 1) Kaynağın çözümlenmesi (klasör, üst klasör, .zip, Manifest.db, ChatStorage.sqlite …) ----
        if not args.device:
            given = args.source or args.backup or args.db
            kind, resolved, why = resolve_source(given, work_dir,
                                                 choose=_choose_backup if _interactive_ok() else None, log=log)
            log.log("Kaynak çözümlendi", verilen=given, tur="iPhone yedeği" if kind == "backup" else "veritabanı",
                    kullanilan=resolved, aciklama=why)
            print(f"Kaynak: {why}")
            args.backup, args.db = (resolved, None) if kind == "backup" else (None, resolved)

        # ---- 2) Delil edinimi ----
        current_udid = None
        if args.backup:
            bk, password = open_backup(args.backup, password, work_dir, log, what="Yedek")
            current_udid = bk.info.udid
            device = bk.info.as_dict()
            device.update(live_device)
            log.log("iOS yedeği açıldı", klasor=args.backup, cihaz=bk.info.device_name, model=bk.info.product_type,
                    ios=bk.info.ios_version, sifreli=bk.info.encrypted)
            evidence += index_evidence(args.backup, "Cihaz yedeği" if args.device else "Kaynak yedek", log)
            evs, app_used = extract_chatstorage(bk, ev_dir, log, args.app)
            evidence += evs
            bk.close()
        else:
            src = args.db
            if not os.path.isfile(src):
                raise SystemExit(f"Dosya bulunamadı: {src}")
            for suffix in ("", "-wal", "-shm"):
                s = src + suffix
                if os.path.exists(s):
                    name = CHATSTORAGE + suffix
                    dest = os.path.join(ev_dir, name)
                    h = copy_evidence(s, dest, log, ROLES[name])
                    evidence.append(evidence_record(dest, ROLES[name], h, kaynak_yol=os.path.abspath(s)))

        db_ev = os.path.join(ev_dir, CHATSTORAGE)
        wal_ev = db_ev + "-wal"
        with open(db_ev, "rb") as fh:
            if fh.read(16) != b"SQLite format 3\x00":
                raise SystemExit("Çıkarılan dosya SQLite değil (şifre çözme başarısız ya da dosya bozuk).")

        work_db = os.path.join(work_dir, CHATSTORAGE)
        shutil.copy2(db_ev, work_db)
        if os.path.exists(wal_ev):
            shutil.copy2(wal_ev, work_db + "-wal")
        log.log("Çalışma kopyası oluşturuldu (analiz delil üzerinde yapılmaz)", hedef=work_db)

        # ---- 2) Canlı veri ----
        cs = ChatStorage(work_db)
        integrity = cs.integrity()
        data = cs.load()
        schemas = cs.schemas()
        log.log("Canlı veri okundu", sohbet=len(data["sessions"]), mesaj=len(data["messages"]), butunluk=integrity)

        # ---- 3) Önceki yedeklerle karşılaştırma ----
        older_items, older_sessions, older_used, older_skipped = [], {}, [], []
        if not args.no_older and (current_udid or args.older):
            olders = find_older_backups(current_udid, args.backup, out_root, args.older)
            if olders:
                log.log("Aynı cihaza ait önceki yedek(ler) bulundu", adet=len(olders))
            for i, ob in enumerate(olders, 1):
                label = f"Önceki yedek {i} ({ob.last_backup or 'tarihsiz'})"
                sub = os.path.join(ev_dir, f"onceki_yedek_{i}")
                role = f"Önceki yedek {i} ({ob.last_backup or 'tarihsiz'}) – "
                try:
                    if os.path.isfile(ob.path):
                        os.makedirs(sub, exist_ok=True)
                        evs = []
                        for suffix in ("", "-wal"):
                            if os.path.exists(ob.path + suffix):
                                d = os.path.join(sub, CHATSTORAGE + suffix)
                                h = copy_evidence(ob.path + suffix, d, log, role + ROLES[CHATSTORAGE + suffix])
                                evs.append(evidence_record(d, role + ROLES[CHATSTORAGE + suffix], h,
                                                           kaynak_yol=os.path.abspath(ob.path + suffix)))
                    else:
                        obk, _pw = open_backup(ob.path, password, os.path.join(work_dir, f"onceki_{i}"), log,
                                               what=f"Önceki yedek ({ob.last_backup})")
                        evs, _a = extract_chatstorage(obk, sub, log, app_used, role_prefix=role)
                        obk.close()
                    owork = os.path.join(work_dir, f"onceki_{i}", CHATSTORAGE)
                    os.makedirs(os.path.dirname(owork), exist_ok=True)
                    shutil.copy2(os.path.join(sub, CHATSTORAGE), owork)
                    if os.path.exists(os.path.join(sub, CHATSTORAGE + "-wal")):
                        shutil.copy2(os.path.join(sub, CHATSTORAGE + "-wal"), owork + "-wal")
                    ocs = ChatStorage(owork)
                    odata = ocs.load()
                    ocs.close()
                    items, sess = compare_with_older(data, odata, label)
                except (BackupError, ValueError, OSError, sqlite3.DatabaseError) as exc:
                    log.log("Önceki yedek atlandı", yedek=ob.path, neden=str(exc))
                    older_skipped.append((ob, str(exc), isinstance(exc, (PasswordRequired, WrongPassword))))
                    continue
                evidence += evs
                older_items += items
                for k, v in sess.items():
                    older_sessions.setdefault(k, v)
                older_used.append((i, ob))
                log.log("Önceki yedekle karşılaştırıldı", yedek=ob.path, tarih=ob.last_backup, yeni_bulgu=len(items))

        # ---- 4) Silinmiş kayıt oyma ----
        records, stats = [], {}
        if not args.no_carve:
            log.log("Silinmiş kayıt taraması başladı (WAL, serbest sayfa, ayrılmamış alan)")
            carver = Carver(db_ev, wal_ev if os.path.exists(wal_ev) else None, schemas, log)
            records = carver.run()
            stats = carver.stats
            carver.close()
            log.log("Silinmiş kayıt taraması bitti", ham_aday=len(records), **stats)
        classified, deleted_sessions = classify_recovered(records, data)
        unify_sessions(older_items, older_sessions, deleted_sessions)
        recovered = merge_recovered(older_items, classified)
        chats = build_chats(data, recovered, deleted_sessions, args.chat,
                            _parse_date(args.date_from, tz), _parse_date(args.date_to, tz, end=True))
        cs.close()

        # ---- 5) Bütünlük doğrulaması ----
        integrity_ok = True
        for n, ev in enumerate(evidence, 1):
            ev["delil_no"] = f"D-{n:03d}"
            again = hash_file(ev["yol"])
            ok = again["sha256"] == ev["sha256"] and again["md5"] == ev["md5"]
            integrity_ok &= ok
            ev["dogrulama"] = f"{'BAŞARILI' if ok else 'BAŞARISIZ'} – {utc_iso()}"
            log.log("Delil bütünlüğü yeniden doğrulandı", delil_no=ev["delil_no"], dosya=ev["ad"], rol=ev["rol"],
                    sha256=ev["sha256"], sonuc="BAŞARILI" if ok else "BAŞARISIZ")
            ev["yol"] = _rel(ev["yol"], out)

        # ---- 6) Rapor ----
        terms = parse_terms(args.keywords)
        hits = keyword_hits(chats, terms) if terms else []
        if terms:
            log.log("Anahtar kelime araması", terimler=terms, isabet=hit_counts(hits, terms))
        all_msgs = [m for c in chats for m in c["messages"]]
        dates = [m["date"] for m in all_msgs if m["date"]]
        count = lambda lbl: sum(1 for m in all_msgs if m["recovery_label"] == lbl)  # noqa: E731
        summary = {
            "İncelenen uygulama": APP_LABELS.get(app_used or "whatsapp", "WhatsApp"),
            "Raporlanan sohbet sayısı": len(chats),
            "Canlı (mevcut) mesaj": sum(1 for m in all_msgs if not m["recovered"]),
            "Kurtarılan – silinmiş mesaj (oyma)": count(DELETED),
            "Kurtarılan – önceki yedekte olup cihazdan silinmiş mesaj": count(OLDER_DELETED),
            "Kurtarılan – düzenlenmiş mesajın önceki sürümü": count(PREVIOUS),
            "Kurtarılan – herkesten silinen mesajın asıl içeriği": count(REVOKED),
            "Silinmiş sohbet (oturum)": len(deleted_sessions),
            "Karşılaştırılan önceki yedek": len(older_used),
            "İlk mesaj": fmt_dt(min(dates), tz) if dates else "—",
            "Son mesaj": fmt_dt(max(dates), tz) if dates else "—",
            "Taranan veritabanı sayfası": stats.get("sayfa", "taranmadı"),
            "Taranan WAL çerçevesi": stats.get("wal_cerceve", "—"),
            "Serbest (freelist) sayfa": stats.get("serbest_sayfa", "—"),
            "SQLite bütünlük denetimi": integrity,
        }
        for i, ob in older_used:
            summary[f"Önceki yedek {i}"] = f"{ob.last_backup or 'tarihsiz'} – {ob.path}"
        for ob, why, _pw in older_skipped:
            summary[f"Atlanan önceki yedek ({ob.last_backup or 'tarihsiz'})"] = f"{ob.path} – {why}"
        if terms:
            summary["Anahtar kelime isabeti"] = ", ".join(f"{t}: {c}" for t, c in hit_counts(hits, terms).items())
        summary["Delil bütünlüğü (inceleme sonu)"] = "BAŞARILI – tüm delil hash'leri değişmedi" if integrity_ok else \
            "BAŞARISIZ – en az bir delilin hash'i değişti"
        if args.chat or args.date_from or args.date_to:
            summary["Uygulanan filtre"] = f"sohbet='{args.chat or ''}' {args.date_from or ''}…{args.date_to or ''}"

        method = []
        if args.device:
            method.append("Cihaz USB ile bilgisayara bağlanmış, kullanıcının 'Güven' onayıyla eşleştirilmiş ve Apple'ın "
                          "mobilebackup2 yedekleme servisiyle (iTunes/Finder ile aynı yöntem) mantıksal edinim yapılmıştır. "
                          "Yedek akışından yalnızca WhatsApp veritabanı dosyaları ve yedek dizin dosyaları diske "
                          "yazılmıştır. Yedekleme cihazdaki kullanıcı verisini değiştirmez; cihazın yedekleme durumuna "
                          "ilişkin kayıtlar güncellenebilir.")
        method.append(
            "Delil dosyaları iOS yedeğinden Manifest.db eşlemesiyle (SHA-1 dosya kimliği "
            f"{backup_file_id(WHATSAPP_DOMAINS.get(app_used or 'whatsapp', WHATSAPP_DOMAIN), CHATSTORAGE)}) çıkarılmış "
            "ve çıkarıldıkları anda MD5, SHA-1, SHA-256 değerleri hesaplanmıştır; yedeğin dizin dosyaları da "
            "hash'lenmiştir." if args.backup else
            "Delil dosyaları kaynaktan kopyalanmış; kaynak ve kopya hash değerleri karşılaştırılarak eşleştiği "
            "doğrulanmıştır.")
        method += [
            "Şifreli yedeklerde, yedek sahibinin parolasıyla Apple anahtar zinciri (PBKDF2-SHA256/SHA1, AES Key "
            "Unwrap, AES-256-CBC) çözülmüştür; parola kırma işlemi yapılmamıştır.",
            "Analiz delilin kendisi üzerinde değil çalışma kopyası üzerinde yapılmış; delil dosyası yalnızca "
            "salt-okunur bayt düzeyinde taranmıştır.",
            "Canlı kayıtlar SQLite motoruyla (WAL uygulanmış görünüm) okunmuştur.",
            "Silinmiş kayıt kurtarma (oyma): WAL çerçeveleri (işlenmiş, işlenmemiş ve önceki nesil), ana veritabanının "
            "WAL'da güncellenmiş sayfalarının eski sürümleri, serbest (freelist) sayfalar ve sayfa içi ayrılmamış "
            "alanlar (freeblock/boşluk) taranmıştır. Adaylar tablo şeması, Core Data varlık numarası (Z_ENT) ve "
            "tarih makullük denetimiyle doğrulanmış, canlı kayıtlarla Z_PK / ZSTANZAID üzerinden karşılaştırılarak "
            "sınıflandırılmıştır.",
        ]
        if older_used:
            method.append(
                f"Aynı cihaza (UDID) ait {len(older_used)} önceki yedekteki ChatStorage.sqlite ayrıca çıkarılıp hash'lenmiş; "
                "önceki yedekte bulunup güncel veritabanında bulunmayan mesajlar 'önceki yedekte var – cihazdan silinmiş' "
                "olarak raporlanmıştır. Bu mesajların silinme anı, ilgili önceki yedeğin tarihi ile güncel edinim tarihi "
                "arasındadır. Sohbetler iki veritabanı arasında Z_PK ile değil sohbet kimliği (JID) ile eşleştirilmiştir.")
        method += [
            f"Zaman damgaları Apple Cocoa epoch (2001-01-01 00:00:00 UTC) esasına göre çevrilmiş, {tz_label(tz)} "
            "olarak gösterilmiştir.",
            "İnceleme sonunda delil dosyalarının hash değerleri yeniden hesaplanarak değişmediği doğrulanmıştır.",
        ]

        finished = utc_now()
        case = {
            "meta": {"arac": TOOL_NAME, "surum": __version__,
                     "rapor_tarihi": finished.astimezone(tz).strftime("%d.%m.%Y %H:%M:%S") + f" ({tz_label(tz)})"},
            "case_info": {
                "Dosya / soruşturma no": args.case_no or "",
                "İnceleyen uzman": args.examiner or "",
                "Açıklama": args.notes or "",
                "İnceleme başlangıcı (UTC)": utc_iso(started),
                "İnceleme bitişi (UTC)": utc_iso(finished),
                "İnceleme bilgisayarı": " / ".join(str(v) for v in host_info().values()),
                "Saat dilimi": tz_label(tz),
            },
            "device": device,
            "evidence": evidence,
            "summary": summary,
            "method": method,
            "chat_index": True,
            "chats": chats,
            "log": log.entries,
            "log_chain": {"kayit": len(log.entries), "son_hash": log.last_hash},
            "parameters": parameters,
            "tool": tool,
            "keyword_terms": terms,
            "keyword_hits": hits,
            "limitations": limitations(args, older_used, bool(records)),
            "attestation": ATTESTATION,
            "timezone": tz_label(tz),
            "disclaimer": DISCLAIMER,
        }

        formats = {f.strip().lower() for f in args.formats.split(",")}
        produced = []
        if "pdf" in formats:
            p = os.path.join(rep_dir, "WhatsApp_Rapor.pdf")
            font = write_pdf(case, p, tz, args.font)
            log.log("PDF raporu yazıldı", dosya=p, yazi_tipi=font)
            produced.append(p)
        if "docx" in formats or "doc" in formats:
            p = os.path.join(rep_dir, "WhatsApp_Rapor.docx")
            write_docx(case, p, tz)
            log.log("Word (DOCX) raporu yazıldı", dosya=p)
            produced.append(p)
        if "html" in formats:
            p = os.path.join(rep_dir, "WhatsApp_Rapor.html")
            write_html(case, p, tz)
            produced.append(p)
        if "csv" in formats:
            p = os.path.join(rep_dir, "WhatsApp_Mesajlar.csv")
            write_csv(case, p, tz)
            produced.append(p)
        if "json" in formats:
            p = os.path.join(rep_dir, "WhatsApp_Rapor.json")
            write_json(case, p)
            produced.append(p)
        if "case" in formats:
            p = os.path.join(rep_dir, "WhatsApp_CASE.jsonld")
            write_case(case, p)
            log.log("CASE/UCO JSON-LD dışa aktarımı yazıldı", dosya=p, ontoloji=f"CASE {CASE_VERSION}")
            produced.append(p)

        log.log("Hash listesi oluşturuldu; işlem kaydı kapatıldı", rapor_dosyasi=len(produced))
        with open(os.path.join(out, "HASH_LISTESI.txt"), "w", encoding="utf-8") as fh:
            fh.write(f"{TOOL_NAME} v{__version__} – SHA-256 hash listesi ({utc_iso()})\n")
            fh.write(f"İşlem kaydı zinciri: {len(log.entries)} kayıt, son kayıt hash'i {log.last_hash}\n")
            fh.write(f"Araç kaynak kodu SHA-256: {tool['kaynak_kodu_sha256']}\n")
            fh.write("Doğrulama: 'python -m wa_forensic dogrula <bu klasör>' · Windows 'certutil -hashfile <dosya> "
                     "SHA256' · macOS/Linux 'shasum -a 256 <dosya>'\n\n")
            for root, _dirs, files in os.walk(out):
                for f in sorted(files):
                    full = os.path.join(root, f)
                    if f == "HASH_LISTESI.txt" or full.startswith(work_dir):
                        continue
                    fh.write(f"{hash_file(full, ('sha256',))['sha256']}  {os.path.relpath(full, out)}\n")

        total_rec = count(DELETED) + count(OLDER_DELETED) + count(PREVIOUS) + count(REVOKED)
        print()
        print("=" * 70)
        print(f" Tamamlandı. Rapor klasörü:\n   {out}")
        for p in produced:
            print(f"   - {os.path.relpath(p, out)}")
        print(f" Sohbet: {summary['Raporlanan sohbet sayısı']} | Canlı mesaj: {summary['Canlı (mevcut) mesaj']} | "
              f"Kurtarılan: {total_rec} | Silinmiş sohbet: {len(deleted_sessions)}")
        if older_used:
            print(f" Karşılaştırılan önceki yedek: {len(older_used)}")
        for ob, why, needs_pw in older_skipped:
            print(f" Not: Önceki yedek kullanılamadı ({ob.last_backup or 'tarihsiz'}): {why[:160]}")
            if needs_pw:
                print("      Silinmiş sohbetleri o yedekten de geri getirmek için parolasıyla yeniden çalıştırın.")
        print("=" * 70)
        return out
    except BaseException as exc:
        log.log("İnceleme hata ile sonlandı", hata=f"{type(exc).__name__}: {exc}")
        raise


# --------------------------------------------------------------------------- #
# Arayüz
# --------------------------------------------------------------------------- #

def _choose_backup(paths):
    print("\nBu konumda birden çok iPhone yedeği var:")
    infos = [read_backup_info(p) for p in paths]
    for i, b in enumerate(infos, 1):
        print(f"  [{i}] {b.device_name or '?'} ({b.product_type}, iOS {b.ios_version}) – {b.last_backup}\n      {b.path}")
    sel = input("Hangisi incelensin? Numara [1]: ").strip() or "1"
    return paths[int(sel) - 1] if sel.isdigit() and 1 <= int(sel) <= len(paths) else paths[0]


def _choose_device(devices):
    print("\nBirden fazla iPhone bağlı:")
    for i, d in enumerate(devices, 1):
        print(f"  [{i}] UDID {d.serial}")
    while True:
        sel = input("Hangisi incelensin? Numara: ").strip()
        if sel.isdigit() and 1 <= int(sel) <= len(devices):
            return devices[int(sel) - 1]


def cmd_list(_args):
    backups = list_backups(default_backup_roots() + previous_acquisition_roots(default_out_root()))
    if not backups:
        print("Bu bilgisayarda iOS yedeği bulunamadı. iPhone'u takıp 'python -m wa_forensic cihaz' komutuyla "
              "doğrudan edinim yapabilirsiniz.")
        return
    for i, b in enumerate(backups, 1):
        print(f"[{i}] {b.device_name or '?'} | {b.product_type} | iOS {b.ios_version} | {b.last_backup} | "
              f"{'ŞİFRELİ' if b.encrypted else 'şifresiz'}\n    {b.path}")


def _open_folder(path):
    try:
        if os.name == "nt":
            os.startfile(path)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.run(["open", path], check=False)
    except Exception:
        pass


def run_device(args):
    """Cihaz modunu çalıştırır; --surekli ile her takılan iPhone için tekrarlar."""
    from .device import wait_for_detach
    while True:
        run_args = copy.copy(args)
        try:
            out = analyze(run_args)
        except DeviceError as exc:
            if not args.continuous:
                raise
            print(f"\nHATA: {exc}\nSıradaki iPhone bekleniyor…")
            continue
        _open_folder(os.path.join(out, "3_rapor"))
        if not args.continuous:
            return out
        udid = getattr(run_args, "_last_udid", None)
        if udid:
            wait_for_detach(udid)


def _open_file(path):
    try:
        if os.name == "nt":
            os.startfile(path)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.run(["open", path], check=False)
    except Exception:
        pass


def _problem_report(error: str | None):
    from .tani import write_report
    try:
        path, _f = write_report(default_out_root(), error=error)
    except Exception as exc:  # tanı raporu da yazılamazsa en azından nedeni göster
        print(f"Sorun tespiti raporu yazılamadı: {exc}")
        return
    print(f"\nSorun tespiti raporu hazırlandı ve açılıyor:\n   {path}\nBu dosyayı gönderirseniz sorunu kesin "
          "olarak görebilirim (mesaj içeriği yoktur; IMEI/seri no maskelidir).")
    _open_file(path)


def _scan_and_choose(ns) -> bool:
    from .tani import best_backup, find_everything, print_findings
    print("\nBilgisayar taranıyor (iTunes/Apple Aygıtları yedekleri, Masaüstü, Belgeler, İndirilenler, OneDrive, "
          "önceki raporlar)…")
    _roots, findings, dbs, _zips = find_everything()
    print(f"\nBulunan iPhone yedekleri ({len(findings)}):")
    print_findings(findings)
    if dbs:
        print(f"\nAyrı duran WhatsApp veritabanı dosyaları ({len(dbs)}):")
        for i, p in enumerate(dbs, len(findings) + 1):
            print(f"  [{i}] {p}")
    best = best_backup(findings)
    options = [f["klasor"] for f in findings] + dbs
    default = str(options.index(best["klasor"]) + 1) if best else ("" if not dbs else str(len(findings) + 1))
    if not options:
        print("\nOtomatik konumlarda hiçbir yedek ya da WhatsApp veritabanı yok.")
    prompt = (f"\nNumara seçin{f' [önerilen: {default}]' if default else ''} ya da klasörü/dosyayı bu pencereye "
              "sürükleyip bırakın: ")
    sel = input(prompt).strip() or default
    sel = sel.strip().strip('"').strip("'").strip("&").strip().strip("'")
    if not sel:
        return False
    ns.source = options[int(sel) - 1] if sel.isdigit() and 1 <= int(sel) <= len(options) else sel
    return True


def interactive():
    print("=" * 70)
    print(f" {TOOL_NAME} v{__version__}")
    print(" iPhone'dan WhatsApp sohbetlerini edinir, silinenleri kurtarır, PDF/Word rapor üretir.")
    print("=" * 70)
    print("\nNe yapmak istiyorsunuz?")
    print("  [1] iPhone'u USB ile bağla – otomatik algıla ve WhatsApp verisini çek (önerilen)")
    print("  [2] Bilgisayardaki iPhone yedeklerini otomatik bul ve incele (klasör/dosya da sürükleyebilirsiniz)")
    print("  [3] Sorun tespiti raporu oluştur")
    print("  [4] Telefon Dosya Gezgini – telefonun ve yedeklerin tüm dosyalarına tarayıcıdan eriş")
    try:
        choice = (input("Seçiminiz [1]: ").strip() or "1")
        ns = make_args()
        if choice == "3":
            _problem_report(None)
            return
        if choice == "4":
            from .gezgin import run as run_gezgin
            run_gezgin(default_out_root())
            return
        if choice == "1":
            ns.device = True
        elif not _scan_and_choose(ns):
            print("Kaynak seçilmedi.")
            return
        ns.case_no = input("Dosya / soruşturma no (boş bırakılabilir): ").strip()
        ns.examiner = input("İnceleyen kişi (boş bırakılabilir): ").strip()
        out = run_device(ns) if ns.device else analyze(ns)
        if out and not ns.device:
            _open_folder(os.path.join(out, "3_rapor"))
    except KeyboardInterrupt:
        print("\nİşlem kullanıcı tarafından durduruldu.")
    except WrongPassword as exc:
        print(f"\nHATA: {exc} Parolayı unuttuysanız README'deki 'Yedek parolasını unuttum' bölümüne bakın.")
    except BaseException as exc:  # pencere kapanıp hata kaybolmasın
        msg = str(exc) if isinstance(exc, (BackupError, DeviceError, ValueError, SystemExit)) else \
            f"{type(exc).__name__}: {exc}"
        print(f"\nHATA: {msg}")
        if not isinstance(exc, (BackupError, DeviceError, ValueError, SystemExit)):
            import traceback
            traceback.print_exc()
        _problem_report(msg)
    finally:
        if os.name == "nt":
            try:
                input("\nKapatmak için Enter'a basın...")
            except Exception:
                pass


def _common(p):
    p.add_argument("--password", help="Şifreli yedek parolası (verilmezse güvenli şekilde sorulur)")
    p.add_argument("--out", help="Çıktı kök klasörü (varsayılan: <kullanıcı klasörü>/WhatsApp_Adli_Raporlar)")
    p.add_argument("--case-no", default="", help="Dosya / soruşturma numarası")
    p.add_argument("--examiner", default="", help="İnceleyen uzman")
    p.add_argument("--notes", default="", help="Açıklama")
    p.add_argument("--formats", default="pdf,docx,html,csv,json,case",
                   help="Çıktı biçimleri (pdf, docx, html, csv, json, case = CASE/UCO JSON-LD)")
    p.add_argument("--saat-dilimi", dest="tz_name", default="Europe/Istanbul",
                   help="IANA saat dilimi (varsayılan Europe/Istanbul; tarihsel yaz saati kuralları uygulanır)")
    p.add_argument("--utc-offset", default=None, help="Sabit saat farkı (ör. +03:00); verilirse --saat-dilimi yerine")
    p.add_argument("--anahtar", dest="keywords", help="Virgülle ayrılmış anahtar kelimeler (isabet listesi üretir)")
    p.add_argument("--font", help="PDF için TTF yazı tipi yolu")
    p.add_argument("--no-carve", action="store_true", help="Silinmiş kayıt oymayı atla")
    p.add_argument("--chat", help="Yalnızca adı/JID'i bu ifadeyi içeren sohbetler")
    p.add_argument("--date-from", help="Başlangıç tarihi (YYYY-AA-GG)")
    p.add_argument("--date-to", help="Bitiş tarihi (YYYY-AA-GG)")
    p.add_argument("--uygulama", dest="app", choices=["whatsapp", "business"],
                   help="İncelenecek uygulama (varsayılan: WhatsApp, yoksa WhatsApp Business)")
    p.add_argument("--onceki-yedek", dest="older", action="append",
                   help="Karşılaştırılacak önceki yedek klasörü ya da ChatStorage.sqlite (birden çok verilebilir)")
    p.add_argument("--onceki-yedek-yok", dest="no_older", action="store_true",
                   help="Aynı cihazın önceki yedekleriyle karşılaştırma yapma")


def main(argv=None):
    if argv is None and len(sys.argv) == 1:
        return interactive()
    ap = argparse.ArgumentParser(prog="wa_forensic", description=f"{TOOL_NAME} v{__version__}")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list", help="Bilgisayardaki iOS yedeklerini listele")
    sub.add_parser("tani", help="Bilgisayardaki tüm iPhone yedeklerini tara, sorun tespiti raporu yaz")
    gz = sub.add_parser("gezgin", help="Telefon Dosya Gezgini: telefonun ve yedeklerin dosyalarına tarayıcıdan eriş")
    gz.add_argument("--out", help="Oturum klasörünün oluşturulacağı yer (varsayılan: WhatsApp_Adli_Raporlar)")
    gz.add_argument("--tarayici-acma", dest="no_browser", action="store_true", help="Tarayıcıyı otomatik açma")
    vf = sub.add_parser("dogrula", help="Bir rapor klasörünün bütünlüğünü (hash listesi, işlem kaydı zinciri) doğrula")
    vf.add_argument("klasor", help="WhatsApp_Adli_Rapor_… klasörü")
    vl = sub.add_parser("dogrulama", help="Yöntem doğrulaması: başvuru veri setiyle aracı sına, doğrulama raporu üret")
    vl.add_argument("--out", help="Raporun yazılacağı klasör (varsayılan: WhatsApp_Adli_Raporlar)")
    dv = sub.add_parser("cihaz", help="iPhone takılınca algıla, WhatsApp verisini USB ile edin ve raporla")
    dv.add_argument("--udid", help="Birden fazla iPhone bağlıysa incelenecek cihazın UDID'i")
    dv.add_argument("--tam-yedek", dest="full_backup", action="store_true",
                    help="Yalnızca WhatsApp değil, yedeğin tamamını diske yaz (daha geniş edinim)")
    dv.add_argument("--bekleme", dest="wait", type=float, help="iPhone takılması için en fazla bekleme (sn)")
    dv.add_argument("--surekli", dest="continuous", action="store_true",
                    help="Her işlem bitince sıradaki takılan iPhone'u bekle")
    _common(dv)
    an = sub.add_parser("analyze", help="Mevcut yedek ya da ChatStorage.sqlite üzerinde inceleme yap")
    src = an.add_mutually_exclusive_group(required=True)
    src.add_argument("--kaynak", dest="source",
                     help="Yedek klasörü, üst klasörü, .zip, Manifest.db ya da ChatStorage.sqlite (otomatik tanınır)")
    src.add_argument("--backup", help="iOS yedek klasörü (UDID klasörü)")
    src.add_argument("--db", help="Doğrudan ChatStorage.sqlite yolu (-wal yanındaysa otomatik alınır)")
    _common(an)
    parsed = ap.parse_args(argv)
    if parsed.cmd == "list":
        return cmd_list(parsed)
    if parsed.cmd == "gezgin":
        from .gezgin import run as run_gezgin
        return run_gezgin(parsed.out or default_out_root(), open_browser=not parsed.no_browser)
    if parsed.cmd == "dogrula":
        from .dogrulama import print_verification, verify_case_folder
        r = verify_case_folder(parsed.klasor)
        print_verification(parsed.klasor, r)
        if not r["sonuc"]:
            raise SystemExit(1)
        return r
    if parsed.cmd == "dogrulama":
        from .dogrulama import run_validation
        print("Yöntem doğrulaması çalışıyor (başvuru veri seti üretiliyor ve araç sınanıyor)…")
        dest, rep = run_validation(parsed.out or default_out_root())
        for t in rep["testler"]:
            print(f"  {t['kimlik']} {t['sonuc']:5}  {t['ad']}: {t['gerceklesen'][:110]}")
        print(f"\nSONUÇ: {rep['sonuc']} ({rep['gecen']}/{rep['toplam']}) · Rapor: {dest}")
        _open_folder(dest)
        if rep["sonuc"] != "BAŞARILI":
            raise SystemExit(1)
        return dest
    if parsed.cmd == "tani":
        from .tani import print_findings, write_report
        path, findings = write_report(default_out_root())
        print_findings(findings)
        print(f"\nSorun tespiti raporu: {path}")
        _open_file(path)
        return path
    args = make_args(**vars(parsed))
    args.device = parsed.cmd == "cihaz"
    try:
        return run_device(args) if args.device else analyze(args)
    except KeyboardInterrupt:
        raise SystemExit("\nİşlem kullanıcı tarafından durduruldu.")
    except SystemExit:
        raise
    except BaseException as exc:
        known = isinstance(exc, (PasswordRequired, WrongPassword, BackupError, DeviceError))
        msg = str(exc) if known else f"{type(exc).__name__}: {exc}"
        if not known:
            import traceback
            traceback.print_exc()
        if args.device:
            _problem_report(msg)
        extra = " Parolayı unuttuysanız README'deki ilgili bölüme bakın." if isinstance(exc, WrongPassword) else ""
        raise SystemExit(f"HATA: {msg}{extra}")
