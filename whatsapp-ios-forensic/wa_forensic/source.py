"""Kullanıcının verdiği her türlü kaynaktan iPhone yedeğini ya da ChatStorage.sqlite'ı bulma.

Kabul edilenler:
  * iPhone yedek klasörü (UDID klasörü) ya da onu içeren herhangi bir üst klasör
    (ör. MobileSync\\Backup, 0_cihaz_yedegi, WhatsApp_Adli_Rapor_… klasörü)
  * Yedeğin içinden bir dosya: Manifest.db, Manifest.plist, Info.plist, Status.plist ya da 40 karakterlik dosya
  * Yedeğin ya da raporun .zip arşivi
  * ChatStorage.sqlite (adı ne olursa olsun, içinde ZWAMESSAGE tablosu olan SQLite dosyası)
"""

from __future__ import annotations

import os
import re
import sqlite3
import zipfile

from .backup import BackupError, _file_uri

_HEX40 = re.compile(r"^[0-9a-f]{40}$")
_BACKUP_MARKERS = ("Manifest.db", "Manifest.plist")
_MAX_DIRS = 20000


def _sqlite_tables(path: str) -> set[str]:
    try:
        with open(path, "rb") as fh:
            if fh.read(16) != b"SQLite format 3\x00":
                return set()
        con = sqlite3.connect(_file_uri(path, "mode=ro&immutable=1"), uri=True)
        try:
            return {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        finally:
            con.close()
    except (OSError, sqlite3.DatabaseError):
        return set()


def is_backup_dir(path: str) -> bool:
    return os.path.isdir(path) and any(os.path.isfile(os.path.join(path, m)) or
                                       os.path.isfile(os.path.join(path, "Snapshot", m)) for m in _BACKUP_MARKERS)


def _backup_date(path: str) -> float:
    for name in ("Status.plist", "Manifest.db", "Manifest.plist", "Info.plist"):
        p = os.path.join(path, name)
        if os.path.exists(p):
            return os.path.getmtime(p)
    return 0.0


def _search_dir(root: str) -> tuple[list[str], list[str]]:
    """Klasör ağacında yedek klasörlerini ve ChatStorage veritabanlarını arar (yedeklerin içine girmez)."""
    backups, dbs, visited = [], [], 0
    for cur, dirs, files in os.walk(root):
        visited += 1
        if visited > _MAX_DIRS:
            break
        if os.path.basename(cur) == "Snapshot" and is_backup_dir(os.path.dirname(cur)):
            dirs[:] = []
            continue
        if any(m in files for m in _BACKUP_MARKERS) or is_backup_dir(cur):
            backups.append(cur)
            dirs[:] = []
            continue
        dirs[:] = [d for d in dirs if not d.startswith(".") and d.lower() not in ("2_calisma", "node_modules")]
        for f in files:
            if f.lower().startswith("chatstorage") and f.lower().endswith(".sqlite"):
                dbs.append(os.path.join(cur, f))
    return backups, dbs


def resolve_source(path: str, scratch_dir: str, choose=None, log=None) -> tuple[str, str, str]:
    """Kaynağı çözümler. Dönüş: (tür, yol, açıklama); tür 'backup' ya da 'db'."""
    raw = path
    path = os.path.expanduser(str(path or "").strip().strip('"').strip("'"))
    if not path:
        raise BackupError("Kaynak verilmedi.")
    if not os.path.exists(path):
        raise BackupError(f"Bu yol bulunamadı: {raw}")
    path = os.path.abspath(path)

    if os.path.isfile(path):
        name = os.path.basename(path)
        if zipfile.is_zipfile(path):
            dest = os.path.join(scratch_dir, "zip_icerigi")
            os.makedirs(dest, exist_ok=True)
            with zipfile.ZipFile(path) as zf:
                zf.extractall(dest)  # ZipFile mutlak yolları ve '..' bileşenlerini temizler
            kind, p, why = resolve_source(dest, scratch_dir, choose, log)
            return kind, p, f"{name} arşivinden açıldı; {why}"
        tables = _sqlite_tables(path)
        if "ZWAMESSAGE" in tables:
            up = os.path.dirname(path)
            for _ in range(4):
                if _HEX40.match(name) and is_backup_dir(up):
                    return "backup", up, f"{name} bir yedek içerik dosyası; yedeğin tamamı kullanıldı"
                up = os.path.dirname(up)
            return "db", path, "WhatsApp veritabanı (ZWAMESSAGE tablosu) doğrudan verildi"
        if "Files" in tables or name in ("Manifest.plist", "Info.plist", "Status.plist"):
            folder = os.path.dirname(path)
            if os.path.basename(folder) == "Snapshot" and is_backup_dir(os.path.dirname(folder)):
                folder = os.path.dirname(folder)
            return "backup", folder, f"{name} yedeğin dizin dosyası; bulunduğu yedek klasörü kullanıldı"
        if _HEX40.match(name):
            up = os.path.dirname(path)
            for _ in range(4):  # <yedek>/xx/<dosya> ya da <yedek>/Snapshot/xx/<dosya>
                if is_backup_dir(up):
                    return "backup", up, f"{name} yedeğin içinden bir dosya; yedeğin tamamı kullanıldı"
                up = os.path.dirname(up)
        if tables:
            raise BackupError(f"'{name}' bir SQLite veritabanı ama WhatsApp mesaj veritabanı değil "
                              f"(tablolar: {', '.join(sorted(tables)[:8])}).")
        raise BackupError(f"'{name}' tanınmadı. iPhone yedek klasörünü, onun .zip arşivini, yedeğin içindeki "
                          "Manifest.db dosyasını ya da ChatStorage.sqlite dosyasını verin.")

    if is_backup_dir(path):
        return "backup", path, "iPhone yedek klasörü"
    backups, dbs = _search_dir(path)
    if backups:
        if len(backups) > 1:
            backups.sort(key=_backup_date, reverse=True)
            if choose:
                picked = choose(backups)
            else:
                picked = backups[0]
            if log:
                log.log("Klasörde birden çok yedek bulundu", secilen=picked, diger=[b for b in backups if b != picked])
            return "backup", picked, f"klasörde {len(backups)} yedek bulundu; seçilen: {picked}"
        return "backup", backups[0], f"yedek klasörü alt klasörde bulundu: {backups[0]}"
    for db in dbs:
        if "ZWAMESSAGE" in _sqlite_tables(db):
            return "db", db, f"ChatStorage.sqlite bulundu: {db}"
    raise BackupError(f"Bu klasörde iPhone yedeği (Manifest.db) ya da WhatsApp veritabanı (ChatStorage.sqlite) "
                      f"bulunamadı: {path}")
