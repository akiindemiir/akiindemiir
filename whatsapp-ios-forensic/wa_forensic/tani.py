"""Bilgisayardaki iPhone yedeklerini ve WhatsApp veritabanlarını bulma; sorun tespiti raporu.

Rapor mesaj içeriği içermez. IMEI, seri no, telefon numarası ve MAC adresleri maskelenir.
"""

from __future__ import annotations

import asyncio
import datetime as _dt
import glob
import json
import os
import platform
import re
import sqlite3
import sys

from . import TOOL_NAME, __version__
from .backup import CHATSTORAGE, _file_uri, _plist, backup_file_id, default_backup_roots, meta_file, read_backup_info
from .source import is_backup_dir

WA_DB_IDS = {
    backup_file_id("AppDomainGroup-group.net.whatsapp.WhatsApp.shared", CHATSTORAGE): "WhatsApp",
    backup_file_id("AppDomainGroup-group.net.whatsapp.WhatsAppSMB.shared", CHATSTORAGE): "WhatsApp Business",
    backup_file_id("AppDomain-net.whatsapp.WhatsApp", "Documents/" + CHATSTORAGE): "WhatsApp (eski konum)",
    backup_file_id("AppDomain-net.whatsapp.WhatsAppSMB", "Documents/" + CHATSTORAGE): "WhatsApp Business (eski konum)",
}
_SKIP_DIRS = {"node_modules", "2_calisma", "appdata", "$recycle.bin", "windows", "program files",
              "program files (x86)", "library", "system volume information"}
_SENSITIVE = {"IMEI", "IMEI 2", "Seri no", "Telefon no", "Wi-Fi MAC", "Bluetooth MAC", "Serial Number",
              "Phone Number"}


def candidate_roots(extra=()) -> list[str]:
    home = os.path.expanduser("~")
    program_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    names = ["Desktop", "Masaüstü", "Documents", "Belgeler", "Downloads", "İndirilenler", "Indirilenler"]
    bases = [home] + sorted(glob.glob(os.path.join(home, "OneDrive*")))
    roots = list(default_backup_roots()) + [os.path.join(home, "WhatsApp_Adli_Raporlar")]
    roots += [os.path.join(b, n) for b in bases for n in names]
    roots += [os.getcwd(), program_dir] + list(extra)
    out, seen = [], set()
    for r in roots:
        if r and os.path.isdir(r) and os.path.dirname(os.path.abspath(r)) != os.path.abspath(r):
            rp = os.path.realpath(r)
            if rp not in seen:
                seen.add(rp)
                out.append(r)
    return out


def scan(roots, max_depth: int = 7, max_dirs: int = 80000):
    """Yedek klasörlerini, ChatStorage*.sqlite dosyalarını ve .zip arşivlerini bulur."""
    backups, dbs, zips, seen = [], [], [], set()
    visited = 0
    for root in roots:
        base_depth = os.path.abspath(root).count(os.sep)
        for cur, dirs, files in os.walk(root):
            visited += 1
            if visited > max_dirs:
                break
            if is_backup_dir(cur):
                rp = os.path.realpath(cur)
                if rp not in seen:
                    seen.add(rp)
                    backups.append(cur)
                dirs[:] = []
                continue
            if os.path.abspath(cur).count(os.sep) - base_depth >= max_depth:
                dirs[:] = []
            dirs[:] = [d for d in dirs if not d.startswith(".") and d.lower() not in _SKIP_DIRS]
            for f in files:
                full = os.path.join(cur, f)
                low = f.lower()
                if low.startswith("chatstorage") and low.endswith(".sqlite"):
                    if os.path.realpath(full) not in seen:
                        seen.add(os.path.realpath(full))
                        dbs.append(full)
                elif low.endswith(".zip") and any(k in low for k in ("yedek", "backup", "whatsapp", "iphone",
                                                                     "rapor", "00008")):
                    zips.append(full)
    return backups, dbs, zips


def _dir_stats(path: str):
    count, size, names, snapshot = 0, 0, set(), False
    for cur, dirs, files in os.walk(path):
        if os.path.basename(cur) == "Snapshot":
            snapshot = True
        for f in files:
            count += 1
            try:
                size += os.path.getsize(os.path.join(cur, f))
            except OSError:
                pass
            if len(f) == 40:
                names.add(f)
    return count, size, names, snapshot


def inspect_backup(path: str) -> dict:
    info = read_backup_info(path)
    count, size, names, snapshot = _dir_stats(path)
    root_manifest = os.path.join(path, "Manifest.plist")
    d = {
        "klasor": path,
        "cihaz": info.device_name or "?",
        "model": info.product_type or "?",
        "ios": info.ios_version or "?",
        "tarih": info.last_backup or "?",
        "sifreli": info.encrypted,
        "dosya_sayisi": count,
        "boyut_mb": round(size / 1048576, 1),
        "snapshot_klasoru": snapshot,
        "kok_manifest_plist_bayt": os.path.getsize(root_manifest) if os.path.exists(root_manifest) else None,
        "whatsapp_veritabani_dosyasi": [lbl for fid, lbl in WA_DB_IDS.items() if fid in names],
    }
    manifest_db = meta_file(path, "Manifest.db")
    if not os.path.exists(manifest_db):
        d["manifest_db"] = "YOK (yedek tamamlanmamış)"
    elif info.encrypted:
        d["manifest_db"] = "şifreli (içeriği parolayla okunur)"
    else:
        try:
            con = sqlite3.connect(_file_uri(manifest_db, "mode=ro&immutable=1"), uri=True)
            d["manifest_kayit"] = con.execute("SELECT COUNT(*) FROM Files").fetchone()[0]
            d["manifest_whatsapp_alanlari"] = {r[0]: r[1] for r in con.execute(
                "SELECT domain, COUNT(*) FROM Files WHERE lower(domain) LIKE '%whatsapp%' GROUP BY domain")}
            d["manifest_chatstorage"] = [f"{r[0]}/{r[1]}" for r in con.execute(
                "SELECT domain, relativePath FROM Files WHERE relativePath LIKE '%ChatStorage%'")][:8]
            con.close()
        except sqlite3.DatabaseError as exc:
            d["manifest_db"] = f"okunamadı: {exc}"
    try:
        apps = _plist(meta_file(path, "Info.plist")).get("Installed Applications")
        d["whatsapp_uygulama_listesinde"] = ("bilinmiyor" if apps is None else
                                             [a for a in apps if "whatsapp" in str(a).lower()] or "yok")
    except Exception:
        d["whatsapp_uygulama_listesinde"] = "bilinmiyor"
    if d["whatsapp_veritabani_dosyasi"]:
        d["durum"] = "WhatsApp veritabanı VAR" + (" (şifreli; parola gerekir)" if info.encrypted else "")
    elif d.get("manifest_chatstorage"):
        d["durum"] = "WhatsApp kayıtlı ama dosya içeriği bu klasörde YOK"
    else:
        d["durum"] = "WhatsApp veritabanı YOK"
    return d


def usb_status() -> str:
    try:
        from pymobiledevice3 import usbmux
    except ImportError:
        return "USB kütüphanesi (pymobiledevice3) kurulu değil"
    try:
        devs = asyncio.run(asyncio.wait_for(usbmux.list_devices(), 5))
        return f"usbmuxd çalışıyor; bağlı cihaz: {len(devs)}" + (f" ({', '.join(d.connection_type for d in devs)})"
                                                               if devs else "")
    except Exception as exc:
        return f"usbmuxd'ye bağlanılamadı: {type(exc).__name__}: {exc}"


def _mask(v) -> str:
    s = str(v)
    return s if len(s) <= 4 else "*" * (len(s) - 4) + s[-4:]


def _masked_log_lines(path: str, limit: int = 60) -> list[str]:
    out = []
    try:
        with open(path, encoding="utf-8") as fh:
            lines = fh.readlines()[-limit:]
    except OSError:
        return out
    for line in lines:
        try:
            e = json.loads(line)
        except ValueError:
            continue
        for k in list(e):
            if k in _SENSITIVE:
                e[k] = _mask(e[k])
        out.append(re.sub(r"\b(\d{11})(\d{4})\b", lambda m: "*" * 11 + m.group(2), json.dumps(e, ensure_ascii=False)))
    return out


def recent_logs(roots, n: int = 3) -> list[str]:
    logs = []
    for r in roots:
        logs += glob.glob(os.path.join(r, "WhatsApp_Adli_Rapor_*", "islem_kaydi.jsonl"))
    logs = sorted(set(logs), key=os.path.getmtime, reverse=True)
    return logs[:n]


def best_backup(findings: list[dict]) -> dict | None:
    with_wa = [f for f in findings if f["whatsapp_veritabani_dosyasi"]]
    if not with_wa:
        return None
    return sorted(with_wa, key=lambda f: (f["tarih"], f["boyut_mb"]), reverse=True)[0]


def find_everything(extra=()):
    roots = candidate_roots(extra)
    backups, dbs, zips = scan(roots)
    findings = []
    for b in backups:
        try:
            findings.append(inspect_backup(b))
        except Exception as exc:
            findings.append({"klasor": b, "durum": f"incelenemedi: {exc}", "whatsapp_veritabani_dosyasi": [],
                             "tarih": "", "boyut_mb": 0})
    return roots, findings, dbs, zips


def write_report(out_dir: str, extra=(), error: str | None = None) -> tuple[str, list[dict]]:
    roots, findings, dbs, zips = find_everything(extra)
    try:
        import importlib.metadata as md
        pmd3 = md.version("pymobiledevice3")
    except Exception:
        pmd3 = "kurulu değil"
    lines = [
        f"{TOOL_NAME} v{__version__} – SORUN TESPİTİ RAPORU",
        f"Tarih: {_dt.datetime.now().strftime('%d.%m.%Y %H:%M:%S')}",
        f"Sistem: {platform.system()} {platform.release()} · Python {platform.python_version()} · "
        f"pymobiledevice3 {pmd3}",
        f"USB: {usb_status()}",
        "Bu rapor mesaj içeriği içermez; IMEI, seri no, telefon no ve MAC adresleri maskelenmiştir.",
        "",
    ]
    if error:
        lines += ["SON HATA:", f"  {error}", ""]
    lines.append(f"TARANAN KONUMLAR ({len(roots)}):")
    lines += [f"  {r}" for r in roots]
    lines += ["", f"BULUNAN iPHONE YEDEKLERİ ({len(findings)}):"]
    if not findings:
        lines.append("  Hiç iPhone yedeği bulunamadı.")
    for i, f in enumerate(findings, 1):
        lines.append(f"  [{i}] {f['durum']}")
        for k, v in f.items():
            if k != "durum":
                lines.append(f"      {k}: {v}")
    lines += ["", f"AYRI DURAN ChatStorage*.sqlite DOSYALARI ({len(dbs)}):"]
    lines += [f"  {p} ({os.path.getsize(p):,} bayt)" for p in dbs] or ["  yok"]
    lines += ["", f"İLGİLİ OLABİLECEK .zip DOSYALARI ({len(zips)}):"]
    lines += [f"  {p}" for p in zips[:20]] or ["  yok"]
    for lg in recent_logs(roots):
        lines += ["", f"İŞLEM KAYDI (son satırlar): {lg}"]
        lines += [f"  {x}" for x in _masked_log_lines(lg)]
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "TANI_RAPORU.txt")
    with open(path, "w", encoding="utf-8-sig") as fh:
        fh.write("\n".join(lines) + "\n")
    return path, findings


def print_findings(findings: list[dict]) -> None:
    if not findings:
        print("  Bu bilgisayarda iPhone yedeği bulunamadı.")
        return
    for i, f in enumerate(findings, 1):
        enc = "ŞİFRELİ" if f.get("sifreli") else "şifresiz"
        print(f"  [{i}] {f.get('cihaz', '?')} ({f.get('model', '?')}, iOS {f.get('ios', '?')}) – {f.get('tarih', '?')} "
              f"– {enc} – {f.get('boyut_mb', 0)} MB\n      {f['durum']}\n      {f['klasor']}")


if __name__ == "__main__":  # pragma: no cover
    p, _f = write_report(sys.argv[1] if len(sys.argv) > 1 else ".")
    print(p)
