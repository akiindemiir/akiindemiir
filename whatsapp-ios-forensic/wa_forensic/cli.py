"""Komut satırı ve etkileşimli arayüz."""

from __future__ import annotations

import argparse
import datetime as _dt
import getpass
import os
import re
import shutil
import subprocess
import sys

from . import TOOL_NAME, __version__
from .backup import (CHATSTORAGE, CHATSTORAGE_SET, WHATSAPP_DOMAIN, BackupError, IOSBackup, PasswordRequired,
                     WrongPassword, backup_file_id, list_backups, read_backup_info)
from .chatstorage import DELETED, PREVIOUS, REVOKED, ChatStorage, build_chats, classify_recovered
from .evidence import CustodyLog, copy_evidence, evidence_record, hash_file, host_info, utc_iso, utc_now
from .report import fmt_dt, tz_label, write_csv, write_docx, write_html, write_json, write_pdf
from .sqlite_carver import Carver

ROLES = {
    CHATSTORAGE: "Ana veritabanı (ChatStorage.sqlite)",
    CHATSTORAGE + "-wal": "Önceden yazma günlüğü (WAL)",
    CHATSTORAGE + "-shm": "Paylaşımlı bellek dizini (SHM)",
}

DISCLAIMER = (
    "Bu rapor otomatik bir adli analiz aracıyla üretilmiştir. 'Kurtarılan' olarak işaretli kayıtlar, SQLite "
    "veritabanının WAL dosyası, serbest sayfaları ve ayrılmamış alanlarında kalan kalıntılardan yeniden "
    "kurulmuştur; kısmi, eski sürüm veya bağlamından kopuk olabilir. Delil değeri bakımından her kurtarılan kayıt, "
    "raporda belirtilen konum ve ham kayıt SHA-256 değeri üzerinden bir uzman tarafından doğrulanmalıdır. "
    "Kişisel verilerin işlenmesi ve delil olarak kullanılması 6698 sayılı KVKK, 5237 sayılı TCK (m.132-136, "
    "243-245), 5271 sayılı CMK (m.134, 206, 217) ve 6100 sayılı HMK (m.189) çerçevesinde hukuka uygun olmalıdır."
)


def parse_offset(s: str) -> _dt.timezone:
    m = re.fullmatch(r"([+-])(\d{1,2}):?(\d{2})?", (s or "+03:00").strip())
    if not m:
        raise SystemExit(f"Geçersiz UTC farkı: {s} (örnek: +03:00)")
    sign = 1 if m.group(1) == "+" else -1
    return _dt.timezone(sign * _dt.timedelta(hours=int(m.group(2)), minutes=int(m.group(3) or 0)))


def default_out_root() -> str:
    desk = os.path.join(os.path.expanduser("~"), "Desktop")
    return desk if os.path.isdir(desk) else os.getcwd()


def _parse_date(s, tz, end=False):
    if not s:
        return None
    d = _dt.datetime.strptime(s, "%Y-%m-%d")
    if end:
        d = d + _dt.timedelta(days=1) - _dt.timedelta(seconds=1)
    return d.replace(tzinfo=tz)


def analyze(args) -> str:
    tz = parse_offset(args.utc_offset)
    started = utc_now()
    out = os.path.join(args.out or default_out_root(),
                       "WhatsApp_Adli_Rapor_" + _dt.datetime.now().strftime("%Y%m%d_%H%M%S"))
    ev_dir, work_dir, rep_dir = (os.path.join(out, x) for x in ("1_delil", "2_calisma", "3_rapor"))
    for d in (ev_dir, work_dir, rep_dir):
        os.makedirs(d, exist_ok=True)
    log = CustodyLog(os.path.join(out, "islem_kaydi.jsonl"))
    log.log("İnceleme başlatıldı", arac=TOOL_NAME, surum=__version__, **host_info())

    evidence, device = [], None
    if args.backup:
        password = args.password or os.environ.get("WA_YEDEK_PAROLA")
        info = read_backup_info(args.backup)
        if info.encrypted and not password:
            password = getpass.getpass("Yedek şifreli. iTunes/Finder yedek parolası: ")
        bk = IOSBackup(args.backup, password, workdir=work_dir, log=log)
        device = bk.info.as_dict()
        log.log("iOS yedeği açıldı", klasor=args.backup, cihaz=bk.info.device_name, model=bk.info.product_type,
                ios=bk.info.ios_version, sifreli=bk.info.encrypted)
        for name in CHATSTORAGE_SET:
            entry = bk.find(WHATSAPP_DOMAIN, name)
            if not entry:
                if name == CHATSTORAGE:
                    hits = bk.search("%ChatStorage.sqlite")
                    raise BackupError("WhatsApp ChatStorage.sqlite bu yedekte bulunamadı. Beklenen yedek dosya "
                                      f"kimliği: {backup_file_id(WHATSAPP_DOMAIN, CHATSTORAGE)}. "
                                      f"Benzer kayıtlar: {hits[:5]}")
                log.log("Yedekte bulunmadı", dosya=name)
                continue
            dest = os.path.join(ev_dir, name)
            meta = bk.extract(entry, dest)
            h = hash_file(dest)
            src_hash = hash_file(meta.pop("yedek_kaynak_dosya"))["sha256"]
            log.log("Delil yedekten çıkarıldı", dosya=name, yedek_dosya_kimligi=entry["fileID"], sha256=h["sha256"],
                    yedekteki_ham_sha256=src_hash)
            evidence.append(evidence_record(
                dest, ROLES[name], h, yedek_dosya_kimligi=entry["fileID"], alan=entry["domain"],
                goreli_yol=entry["relativePath"], yedekteki_ham_dosya_sha256=src_hash,
                **{k: v for k, v in meta.items() if k in ("LastModified", "Birth", "Size", "ProtectionClass")}))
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

    cs = ChatStorage(work_db)
    integrity = cs.integrity()
    data = cs.load()
    schemas = cs.schemas()
    log.log("Canlı veri okundu", sohbet=len(data["sessions"]), mesaj=len(data["messages"]), butunluk=integrity)

    records, stats = [], {}
    if not args.no_carve:
        log.log("Silinmiş kayıt taraması başladı (WAL, serbest sayfa, ayrılmamış alan)")
        carver = Carver(db_ev, wal_ev if os.path.exists(wal_ev) else None, schemas, log)
        records = carver.run()
        stats = carver.stats
        carver.close()
        log.log("Silinmiş kayıt taraması bitti", ham_aday=len(records), **stats)
    classified, deleted_sessions = classify_recovered(records, data)
    chats = build_chats(data, classified, deleted_sessions, args.chat,
                        _parse_date(args.date_from, tz), _parse_date(args.date_to, tz, end=True))
    cs.close()

    for ev in evidence:
        again = hash_file(ev["yol"])
        ok = again["sha256"] == ev["sha256"] and again["md5"] == ev["md5"]
        ev["dogrulama"] = f"{'BAŞARILI' if ok else 'BAŞARISIZ'} – {utc_iso()}"
        log.log("Delil bütünlüğü yeniden doğrulandı", dosya=ev["ad"], sonuc="BAŞARILI" if ok else "BAŞARISIZ")
        ev["yol"] = os.path.relpath(ev["yol"], out)

    all_msgs = [m for c in chats for m in c["messages"]]
    dates = [m["date"] for m in all_msgs if m["date"]]
    count = lambda lbl: sum(1 for m in all_msgs if m["recovery_label"] == lbl)  # noqa: E731
    summary = {
        "Raporlanan sohbet sayısı": len(chats),
        "Canlı (mevcut) mesaj": sum(1 for m in all_msgs if not m["recovered"]),
        "Kurtarılan kayıt – silinmiş mesaj": count(DELETED),
        "Kurtarılan kayıt – düzenlenmiş mesajın önceki sürümü": count(PREVIOUS),
        "Kurtarılan kayıt – herkesten silinen mesajın asıl içeriği": count(REVOKED),
        "Silinmiş sohbet (oturum) kaydı": len(deleted_sessions),
        "İlk mesaj": fmt_dt(min(dates), tz) if dates else "—",
        "Son mesaj": fmt_dt(max(dates), tz) if dates else "—",
        "Taranan veritabanı sayfası": stats.get("sayfa", "taranmadı"),
        "Taranan WAL çerçevesi": stats.get("wal_cerceve", "—"),
        "Serbest (freelist) sayfa": stats.get("serbest_sayfa", "—"),
        "SQLite bütünlük denetimi": integrity,
    }
    if args.chat or args.date_from or args.date_to:
        summary["Uygulanan filtre"] = f"sohbet='{args.chat or ''}' {args.date_from or ''}…{args.date_to or ''}"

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
        "method": [
            "Delil dosyaları iOS yedeğinden Manifest.db eşlemesiyle (SHA-1 dosya kimliği "
            f"{backup_file_id(WHATSAPP_DOMAIN, CHATSTORAGE)}) çıkarılmış ve çıkarıldıkları anda MD5, SHA-1, "
            "SHA-256 değerleri hesaplanmıştır." if args.backup else
            "Delil dosyaları kaynaktan kopyalanmış; kaynak ve kopya hash değerleri karşılaştırılarak eşleştiği "
            "doğrulanmıştır.",
            "Şifreli yedeklerde, yedek sahibinin parolasıyla Apple anahtar zinciri (PBKDF2-SHA256/SHA1, AES Key "
            "Unwrap, AES-256-CBC) çözülmüştür; parola kırma işlemi yapılmamıştır.",
            "Analiz delilin kendisi üzerinde değil çalışma kopyası üzerinde yapılmış; delil dosyası yalnızca "
            "salt-okunur bayt düzeyinde taranmıştır.",
            "Canlı kayıtlar SQLite motoruyla (WAL uygulanmış görünüm) okunmuştur.",
            "Silinmiş kayıt kurtarma: WAL çerçeveleri (işlenmiş, işlenmemiş ve önceki nesil), ana veritabanının "
            "WAL'da güncellenmiş sayfalarının eski sürümleri, serbest (freelist) sayfalar ve sayfa içi ayrılmamış "
            "alanlar (freeblock/boşluk) taranmıştır. Adaylar tablo şeması, Core Data varlık numarası (Z_ENT) ve "
            "tarih makullük denetimiyle doğrulanmış, canlı kayıtlarla Z_PK / ZSTANZAID üzerinden karşılaştırılarak "
            "sınıflandırılmıştır.",
            f"Zaman damgaları Apple Cocoa epoch (2001-01-01 00:00:00 UTC) esasına göre çevrilmiş, {tz_label(tz)} "
            "olarak gösterilmiştir.",
            "İnceleme sonunda delil dosyalarının hash değerleri yeniden hesaplanarak değişmediği doğrulanmıştır.",
        ],
        "chat_index": True,
        "chats": chats,
        "log": log.entries,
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

    with open(os.path.join(out, "HASH_LISTESI.txt"), "w", encoding="utf-8") as fh:
        fh.write(f"{TOOL_NAME} v{__version__} – SHA-256 hash listesi ({utc_iso()})\n")
        fh.write("Doğrulama: Windows 'certutil -hashfile <dosya> SHA256' · macOS/Linux 'shasum -a 256 <dosya>'\n\n")
        for root, _dirs, files in os.walk(out):
            for f in sorted(files):
                full = os.path.join(root, f)
                if f == "HASH_LISTESI.txt" or full.startswith(work_dir):
                    continue
                fh.write(f"{hash_file(full, ('sha256',))['sha256']}  {os.path.relpath(full, out)}\n")

    print()
    print("=" * 70)
    print(f" Tamamlandı. Rapor klasörü:\n   {out}")
    for p in produced:
        print(f"   - {os.path.relpath(p, out)}")
    print(f" Sohbet: {summary['Raporlanan sohbet sayısı']} | Canlı mesaj: {summary['Canlı (mevcut) mesaj']} | "
          f"Kurtarılan: {count(DELETED) + count(PREVIOUS) + count(REVOKED)}")
    print("=" * 70)
    return out


def cmd_list(_args):
    backups = list_backups()
    if not backups:
        print("Bu bilgisayarda iOS yedeği bulunamadı. Önce iPhone'u bilgisayara bağlayıp Finder / iTunes / "
              "Apple Cihazlar ile 'Bu bilgisayara yedekle' yapın.")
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


def interactive():
    print("=" * 70)
    print(f" {TOOL_NAME} v{__version__}")
    print(" iPhone yedeğinden WhatsApp sohbetlerini kurtarır ve PDF/Word rapor üretir.")
    print("=" * 70)
    backups = list_backups()
    ns = argparse.Namespace(backup=None, db=None, password=None, out=None, case_no="", examiner="", notes="",
                            formats="pdf,docx,html,csv,json", utc_offset="+03:00", font=None, no_carve=False,
                            chat=None, date_from=None, date_to=None)
    if backups:
        print("\nBulunan iPhone yedekleri:")
        for i, b in enumerate(backups, 1):
            print(f"  [{i}] {b.device_name or '?'} ({b.product_type}, iOS {b.ios_version}) – {b.last_backup} – "
                  f"{'ŞİFRELİ' if b.encrypted else 'şifresiz'}")
        sel = input("\nYedek numarası (ya da bir klasör / ChatStorage.sqlite yolu): ").strip().strip('"')
        if sel.isdigit() and 1 <= int(sel) <= len(backups):
            ns.backup = backups[int(sel) - 1].path
    else:
        print("\nOtomatik konumlarda yedek bulunamadı.")
        sel = input("Yedek klasörü ya da ChatStorage.sqlite dosyasının yolunu sürükleyip bırakın: ").strip().strip('"')
    if not ns.backup:
        if os.path.isdir(sel):
            ns.backup = sel
        else:
            ns.db = sel
    if ns.backup and read_backup_info(ns.backup).encrypted:
        ns.password = getpass.getpass("Yedek şifreli. Yedek parolasını girin (ekranda görünmez): ")
    ns.case_no = input("Dosya / soruşturma no (boş bırakılabilir): ").strip()
    ns.examiner = input("İnceleyen kişi (boş bırakılabilir): ").strip()
    try:
        out = analyze(ns)
        _open_folder(os.path.join(out, "3_rapor"))
    except WrongPassword as exc:
        print(f"\nHATA: {exc} Parolayı unuttuysanız README'deki 'Yedek parolasını unuttum' bölümüne bakın.")
    except (BackupError, ValueError) as exc:
        print(f"\nHATA: {exc}")
    if os.name == "nt":
        input("\nKapatmak için Enter'a basın...")


def main(argv=None):
    if argv is None and len(sys.argv) == 1:
        return interactive()
    ap = argparse.ArgumentParser(prog="wa_forensic", description=f"{TOOL_NAME} v{__version__}")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list", help="Bilgisayardaki iOS yedeklerini listele")
    an = sub.add_parser("analyze", help="Yedek ya da ChatStorage.sqlite üzerinde inceleme yap")
    src = an.add_mutually_exclusive_group(required=True)
    src.add_argument("--backup", help="iOS yedek klasörü (UDID klasörü)")
    src.add_argument("--db", help="Doğrudan ChatStorage.sqlite yolu (-wal yanındaysa otomatik alınır)")
    an.add_argument("--password", help="Şifreli yedek parolası (verilmezse güvenli şekilde sorulur)")
    an.add_argument("--out", help="Çıktı kök klasörü (varsayılan: Masaüstü)")
    an.add_argument("--case-no", default="", help="Dosya / soruşturma numarası")
    an.add_argument("--examiner", default="", help="İnceleyen uzman")
    an.add_argument("--notes", default="", help="Açıklama")
    an.add_argument("--formats", default="pdf,docx,html,csv,json", help="Çıktı biçimleri")
    an.add_argument("--utc-offset", default="+03:00", help="Raporda kullanılacak saat farkı (Türkiye: +03:00)")
    an.add_argument("--font", help="PDF için TTF yazı tipi yolu")
    an.add_argument("--no-carve", action="store_true", help="Silinmiş kayıt kurtarmayı atla")
    an.add_argument("--chat", help="Yalnızca adı/JID'i bu ifadeyi içeren sohbetler")
    an.add_argument("--date-from", help="Başlangıç tarihi (YYYY-AA-GG)")
    an.add_argument("--date-to", help="Bitiş tarihi (YYYY-AA-GG)")
    args = ap.parse_args(argv)
    if args.cmd == "list":
        return cmd_list(args)
    try:
        return analyze(args)
    except PasswordRequired as exc:
        raise SystemExit(f"HATA: {exc}")
    except WrongPassword as exc:
        raise SystemExit(f"HATA: {exc} Parolayı unuttuysanız README'deki ilgili bölüme bakın.")
    except BackupError as exc:
        raise SystemExit(f"HATA: {exc}")
