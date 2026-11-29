"""iTunes / Finder / Apple Cihazlar (iOS) yedeklerini okuma ve şifre çözme.

iOS yedeklerinde dosyalar kendi adlarıyla değil, ``SHA1("<alan>-<göreli yol>")``
değeriyle saklanır. WhatsApp sohbet veritabanının yedekteki adı bu nedenle:

    SHA1("AppDomainGroup-group.net.whatsapp.WhatsApp.shared-ChatStorage.sqlite")
    = 7c7fba66680ef796b916b067077cc246adacf01d

Bu bir şifreleme değildir, yalnızca dosya adlandırmasıdır; araç bu eşlemeyi
Manifest.db üzerinden otomatik yapar.

Şifreli yedeklerde ise anahtar zinciri şöyledir (iOS 10.2+):
    parola --PBKDF2-SHA256(DPSL, DPIC)--> --PBKDF2-SHA1(SALT, ITER)--> parola anahtarı
    parola anahtarı --AES Key Unwrap--> sınıf anahtarları
    sınıf anahtarı --AES Key Unwrap--> Manifest.db anahtarı / dosya anahtarları
    dosya --AES-256-CBC (IV=0)--> açık metin
Çözme işlemi, yedeğin sahibi tarafından bilinen yedek parolasıyla yapılır.
"""

from __future__ import annotations

import datetime as _dt
import glob
import hashlib
import os
import pathlib
import plistlib
import shutil
import sqlite3
import struct
import sys
from dataclasses import dataclass, field

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.keywrap import InvalidUnwrap, aes_key_unwrap

WHATSAPP_DOMAIN = "AppDomainGroup-group.net.whatsapp.WhatsApp.shared"
WHATSAPP_BUSINESS_DOMAIN = "AppDomainGroup-group.net.whatsapp.WhatsAppSMB.shared"
WHATSAPP_DOMAINS = {"whatsapp": WHATSAPP_DOMAIN, "business": WHATSAPP_BUSINESS_DOMAIN}
APP_LABELS = {"whatsapp": "WhatsApp", "business": "WhatsApp Business"}
CHATSTORAGE = "ChatStorage.sqlite"
CHATSTORAGE_SET = (CHATSTORAGE, CHATSTORAGE + "-wal", CHATSTORAGE + "-shm")

WRAP_PASSCODE = 2


class BackupError(Exception):
    pass


class PasswordRequired(BackupError):
    pass


class WrongPassword(BackupError):
    pass


def backup_file_id(domain: str, relative_path: str) -> str:
    return hashlib.sha1(f"{domain}-{relative_path}".encode("utf-8")).hexdigest()


def default_backup_roots() -> list[str]:
    home = os.path.expanduser("~")
    roots = []
    if sys.platform == "darwin":
        roots.append(os.path.join(home, "Library", "Application Support", "MobileSync", "Backup"))
    elif os.name == "nt":
        appdata = os.environ.get("APPDATA")
        profile = os.environ.get("USERPROFILE", home)
        if appdata:
            roots.append(os.path.join(appdata, "Apple Computer", "MobileSync", "Backup"))
        roots.append(os.path.join(profile, "Apple", "MobileSync", "Backup"))
    else:
        roots.append(os.path.join(home, ".local", "share", "MobileSync", "Backup"))
        roots.append(os.path.join(home, "iPhoneYedek"))
    return roots


def meta_file(backup_dir: str, name: str) -> str:
    """Yedeğin dizin dosyasını bulur: kökte boş değilse kökteki, yoksa Snapshot/ altındaki.

    Yedekleme yazılımları başlangıçta kökte boş bir Manifest.plist oluşturabilir; aygıtın gönderdiği asıl
    dosyalar Snapshot/ klasöründe kalabilir."""
    for cand in (os.path.join(backup_dir, name), os.path.join(backup_dir, "Snapshot", name)):
        if os.path.isfile(cand) and os.path.getsize(cand) > 0:
            return cand
    return os.path.join(backup_dir, name)


def _plist(path: str):
    with open(path, "rb") as fh:
        return plistlib.load(fh)


@dataclass
class BackupInfo:
    path: str
    udid: str = ""
    device_name: str = ""
    product_type: str = ""
    ios_version: str = ""
    build_version: str = ""
    serial: str = ""
    imei: str = ""
    phone: str = ""
    last_backup: str = ""
    encrypted: bool = False
    extra: dict = field(default_factory=dict)

    def as_dict(self) -> dict:
        return {
            "Yedek klasörü": self.path,
            "Cihaz adı": self.device_name,
            "Model kodu (Product Type)": self.product_type,
            "iOS sürümü": (f"{self.ios_version} ({self.build_version})" if self.ios_version and self.build_version
                           else self.ios_version or self.build_version),
            "Seri no": self.serial,
            "IMEI": self.imei,
            "Telefon no": self.phone,
            "UDID": self.udid,
            "Son yedek tarihi": self.last_backup,
            "Yedek şifreli mi": "Evet" if self.encrypted else "Hayır",
        }


def read_backup_info(path: str) -> BackupInfo:
    info = BackupInfo(path=path, udid=os.path.basename(os.path.normpath(path)))
    info_plist = meta_file(path, "Info.plist")
    manifest_plist = meta_file(path, "Manifest.plist")
    if os.path.exists(info_plist):
        try:
            p = _plist(info_plist)
            info.device_name = str(p.get("Device Name", p.get("Display Name", "")))
            info.product_type = str(p.get("Product Type", ""))
            info.ios_version = str(p.get("Product Version", ""))
            info.build_version = str(p.get("Build Version", ""))
            info.serial = str(p.get("Serial Number", ""))
            info.imei = str(p.get("IMEI", ""))
            info.phone = str(p.get("Phone Number", ""))
            info.udid = str(p.get("Unique Identifier", info.udid))
            lb = p.get("Last Backup Date")
            if isinstance(lb, _dt.datetime):
                info.last_backup = lb.strftime("%Y-%m-%d %H:%M:%S") + " UTC"
            elif lb:
                info.last_backup = str(lb)
        except Exception as exc:  # bozuk Info.plist analiz engellememeli
            info.extra["info_plist_hata"] = str(exc)
    if not info.last_backup:
        for name in ("Status.plist", "Manifest.plist"):
            sp = meta_file(path, name)
            if os.path.exists(sp):
                try:
                    d = _plist(sp).get("Date")
                    if isinstance(d, _dt.datetime):
                        info.last_backup = d.strftime("%Y-%m-%d %H:%M:%S") + " UTC"
                        break
                except Exception:
                    pass
    if os.path.exists(manifest_plist):
        try:
            m = _plist(manifest_plist)
            info.encrypted = bool(m.get("IsEncrypted", False))
            lock = m.get("Lockdown", {}) or {}
            info.device_name = info.device_name or str(lock.get("DeviceName", ""))
            info.product_type = info.product_type or str(lock.get("ProductType", ""))
            info.ios_version = info.ios_version or str(lock.get("ProductVersion", ""))
            info.serial = info.serial or str(lock.get("SerialNumber", ""))
        except Exception as exc:
            info.extra["manifest_plist_hata"] = str(exc)
    return info


def list_backups(roots: list[str] | None = None) -> list[BackupInfo]:
    found = []
    for root in roots or default_backup_roots():
        if not os.path.isdir(root):
            continue
        candidates = [root] + sorted(glob.glob(os.path.join(root, "*")))
        for cand in candidates:
            if os.path.isdir(cand) and any(
                os.path.exists(os.path.join(cand, *parts))
                for parts in (("Manifest.db",), ("Manifest.plist",), ("Snapshot", "Manifest.db"))
            ):
                found.append(read_backup_info(cand))
    return found


# --------------------------------------------------------------------------- #
# Anahtar torbası (BackupKeyBag)
# --------------------------------------------------------------------------- #

_CLASSKEY_TAGS = {b"CLAS", b"WRAP", b"WPKY", b"KTYP", b"PBKY"}


class Keybag:
    def __init__(self, blob: bytes):
        self.attrs: dict[bytes, object] = {}
        self.class_keys: dict[int, dict] = {}
        self.uuid = None
        self.wrap = None
        self.type = None
        current = None
        pos = 0
        while pos + 8 <= len(blob):
            tag = blob[pos:pos + 4]
            length = struct.unpack(">I", blob[pos + 4:pos + 8])[0]
            value = blob[pos + 8:pos + 8 + length]
            pos += 8 + length
            if length == 4:
                value = struct.unpack(">I", value)[0]
            if tag == b"TYPE":
                self.type = value
            elif tag == b"UUID" and self.uuid is None:
                self.uuid = value
            elif tag == b"WRAP" and self.wrap is None:
                self.wrap = value
            elif tag == b"UUID":
                if current is not None and b"CLAS" in current:
                    self.class_keys[current[b"CLAS"]] = current
                current = {b"UUID": value}
            elif tag in _CLASSKEY_TAGS and current is not None:
                current[tag] = value
            else:
                self.attrs[tag] = value
        if current is not None and b"CLAS" in current:
            self.class_keys[current[b"CLAS"]] = current

    def unlock(self, password: str) -> None:
        pw = password.encode("utf-8")
        if b"DPSL" in self.attrs and b"DPIC" in self.attrs:
            pw = hashlib.pbkdf2_hmac("sha256", pw, self.attrs[b"DPSL"], self.attrs[b"DPIC"], 32)
        key = hashlib.pbkdf2_hmac("sha1", pw, self.attrs[b"SALT"], self.attrs[b"ITER"], 32)
        unlocked = 0
        for ck in self.class_keys.values():
            if b"WPKY" not in ck:
                continue
            if ck.get(b"WRAP", 0) & WRAP_PASSCODE:
                try:
                    ck[b"KEY"] = aes_key_unwrap(key, ck[b"WPKY"])
                except InvalidUnwrap:
                    raise WrongPassword("Yedek parolası hatalı.") from None
                unlocked += 1
        if not unlocked:
            raise WrongPassword("Anahtar torbasında açılabilen sınıf anahtarı yok.")

    def unwrap(self, protection_class: int, wrapped: bytes) -> bytes:
        ck = self.class_keys.get(protection_class)
        if not ck or b"KEY" not in ck:
            raise BackupError(f"Koruma sınıfı {protection_class} için anahtar yok.")
        return aes_key_unwrap(ck[b"KEY"], wrapped)


def _aes_cbc_decrypt_file(src: str, dest: str, key: bytes, size: int | None) -> None:
    dec = Cipher(algorithms.AES(key), modes.CBC(b"\x00" * 16)).decryptor()
    with open(src, "rb") as fi, open(dest, "wb") as fo:
        while True:
            block = fi.read(1 << 20)
            if not block:
                break
            fo.write(dec.update(block))
        fo.write(dec.finalize())
    real = os.path.getsize(dest)
    if size is not None and 0 <= size <= real:
        target = size
    else:  # PKCS#7 dolgusunu kaldır
        with open(dest, "rb") as fh:
            fh.seek(max(real - 1, 0))
            pad = fh.read(1)
        target = real - pad[0] if pad and 1 <= pad[0] <= 16 else real
    with open(dest, "r+b") as fh:
        fh.truncate(target)


def parse_mbfile(blob: bytes) -> dict:
    """Manifest.db 'file' sütunundaki NSKeyedArchiver (MBFile) nesnesini çözer."""
    if not blob:
        return {}
    pl = plistlib.loads(blob)
    objs = pl.get("$objects", [])
    top = pl.get("$top", {}).get("root")
    root = objs[top.data] if isinstance(top, plistlib.UID) else {}
    out = {}
    for k, v in root.items():
        if k == "$class":
            continue
        if isinstance(v, plistlib.UID):
            v = objs[v.data]
        if isinstance(v, dict) and "NS.data" in v:
            v = v["NS.data"]
        out[k] = v
    return out


def _file_uri(path: str, extra: str) -> str:
    return pathlib.Path(os.path.abspath(path)).as_uri() + "?" + extra


class IOSBackup:
    def __init__(self, path: str, password: str | None = None, workdir: str | None = None, log=None):
        self.path = path
        self.info = read_backup_info(path)
        self.log = log
        self.keybag: Keybag | None = None
        self._index = None
        manifest_db = meta_file(path, "Manifest.db")
        if not os.path.exists(manifest_db):
            raise BackupError(f"Bu klasörde Manifest.db yok, tamamlanmış bir iPhone yedeği değil: {path}")
        if self.info.encrypted:
            if not password:
                raise PasswordRequired("Bu yedek şifreli; yedek parolası gerekli.")
            manifest = _plist(meta_file(path, "Manifest.plist"))
            self.keybag = Keybag(manifest["BackupKeyBag"])
            if self.log:
                self.log.log("Şifreli yedek: anahtar türetiliyor",
                             dpic=self.keybag.attrs.get(b"DPIC"), iter=self.keybag.attrs.get(b"ITER"))
            self.keybag.unlock(password)
            mkey = manifest["ManifestKey"]
            pclass = struct.unpack("<I", mkey[:4])[0]
            key = self.keybag.unwrap(pclass, mkey[4:])
            os.makedirs(workdir or ".", exist_ok=True)
            plain = os.path.join(workdir or ".", "Manifest.decrypted.db")
            _aes_cbc_decrypt_file(manifest_db, plain, key, None)
            with open(plain, "rb") as fh:
                if fh.read(16) != b"SQLite format 3\x00":
                    raise WrongPassword("Manifest.db çözülemedi (parola hatalı olabilir).")
            if self.log:
                self.log.log("Manifest.db şifresi çözüldü", hedef=plain)
            self.manifest_path = plain
            self.conn = sqlite3.connect(plain)
        else:
            self.manifest_path = manifest_db
            self.conn = sqlite3.connect(_file_uri(manifest_db, "mode=ro&immutable=1"), uri=True)

    def open_manifest(self):
        """İş parçacığına özel, salt-okunur yeni bir Manifest.db bağlantısı."""
        return sqlite3.connect(_file_uri(self.manifest_path, "mode=ro&immutable=1"), uri=True,
                               check_same_thread=False)

    def close(self):
        try:
            self.conn.close()
        except Exception:
            pass

    def _file_index(self) -> dict:
        """Yedek klasöründeki (Snapshot/ dahil, her derinlikte) 40 karakterlik içerik dosyalarının dizini."""
        if self._index is None:
            idx = {}
            for root, _dirs, files in os.walk(self.path):
                for f in files:
                    if len(f) == 40 and f not in idx and os.path.getsize(os.path.join(root, f)) > 0:
                        idx[f] = os.path.join(root, f)
            self._index = idx
        return self._index

    def blob_path(self, file_id: str) -> str | None:
        for cand in (os.path.join(self.path, file_id[:2], file_id), os.path.join(self.path, file_id),
                     os.path.join(self.path, "Snapshot", file_id[:2], file_id)):
            if os.path.isfile(cand) and os.path.getsize(cand) > 0:
                return cand
        return self._file_index().get(file_id)

    def find(self, domain: str, relative_path: str):
        cur = self.conn.execute(
            "SELECT fileID, domain, relativePath, flags, file FROM Files WHERE domain=? AND relativePath=?",
            (domain, relative_path),
        )
        row = cur.fetchone()
        if row:
            return {"fileID": row[0], "domain": row[1], "relativePath": row[2], "flags": row[3], "file": row[4]}
        fid = backup_file_id(domain, relative_path)
        if self.blob_path(fid) and not self.info.encrypted:
            return {"fileID": fid, "domain": domain, "relativePath": relative_path, "flags": 1, "file": None}
        return None

    def chatstorage_candidates(self) -> list[dict]:
        """Manifest.db'de WhatsApp alanlarındaki tüm ChatStorage.sqlite kayıtları (konumdan bağımsız)."""
        cur = self.conn.execute(
            "SELECT fileID, domain, relativePath, flags, file FROM Files "
            "WHERE relativePath LIKE '%ChatStorage.sqlite' AND lower(domain) LIKE '%whatsapp%'")
        out = []
        for r in cur:
            out.append({"fileID": r[0], "domain": r[1], "relativePath": r[2], "flags": r[3], "file": r[4],
                        "icerik_var": bool(self.blob_path(r[0]))})
        return out

    def blob_files(self) -> list[str]:
        return sorted(self._file_index().values())

    def scan_blobs_for_chatstorage(self) -> tuple[str | None, str | None]:
        """Şifresiz yedekte içerik taramasıyla ChatStorage (ZWAMESSAGE tablolu SQLite) ve WAL dosyasını bulur.

        Manifest.db kaydı eksik ya da beklenmedik bir konumdaysa son çaredir."""
        if self.info.encrypted:
            return None, None
        db, wals = None, []
        for p in self.blob_files():
            try:
                with open(p, "rb") as fh:
                    head = fh.read(16)
            except OSError:
                continue
            if head == b"SQLite format 3\x00" and db is None:
                try:
                    con = sqlite3.connect(_file_uri(p, "mode=ro&immutable=1"), uri=True)
                    names = {r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}
                    con.close()
                except sqlite3.DatabaseError:
                    continue
                if "ZWAMESSAGE" in names:
                    db = p
            elif head[:4] in (b"\x37\x7f\x06\x82", b"\x37\x7f\x06\x83"):
                wals.append(p)
        return db, (wals[0] if db and len(wals) == 1 else None)

    def diagnostics(self) -> dict:
        """ChatStorage bulunamadığında ne olduğunu gösteren özet (işlem kaydına yazılır)."""
        d = {}
        try:
            d["manifest_dosya_kaydi"] = self.conn.execute("SELECT COUNT(*) FROM Files").fetchone()[0]
            d["whatsapp_alanlari"] = {r[0]: r[1] for r in self.conn.execute(
                "SELECT domain, COUNT(*) FROM Files WHERE lower(domain) LIKE '%whatsapp%' GROUP BY domain")}
            d["chatstorage_kayitlari"] = [
                f"{r[1]}/{r[2]} ({r[0]}, içerik {'var' if self.blob_path(r[0]) else 'YOK'})"
                for r in self.conn.execute(
                    "SELECT fileID, domain, relativePath FROM Files WHERE relativePath LIKE '%ChatStorage%'")][:10]
        except sqlite3.DatabaseError as exc:
            d["manifest_hata"] = str(exc)
        d["diskteki_icerik_dosyasi"] = len(self.blob_files())
        try:
            apps = _plist(meta_file(self.path, "Info.plist")).get("Installed Applications")
            if apps is None:
                d["whatsapp_kurulu"] = "bilinmiyor (yedekte uygulama listesi yok)"
            else:
                d["whatsapp_kurulu"] = [a for a in apps if "whatsapp" in str(a).lower()] or "listede yok"
        except Exception:
            d["whatsapp_kurulu"] = "bilinmiyor"
        return d

    def search(self, pattern: str) -> list[dict]:
        cur = self.conn.execute(
            "SELECT fileID, domain, relativePath FROM Files WHERE relativePath LIKE ? ORDER BY domain, relativePath",
            (pattern,),
        )
        return [{"fileID": r[0], "domain": r[1], "relativePath": r[2]} for r in cur]

    def extract(self, entry: dict, dest: str) -> dict:
        src = self.blob_path(entry["fileID"])
        if not src:
            raise BackupError(f"Yedekte dosya içeriği yok: {entry['fileID']}")
        meta = parse_mbfile(entry.get("file")) if entry.get("file") else {}
        if self.info.encrypted:
            ekey = meta.get("EncryptionKey")
            if not ekey:
                raise BackupError("Dosya için şifreleme anahtarı bulunamadı.")
            pclass = int(meta.get("ProtectionClass", struct.unpack("<I", ekey[:4])[0]))
            key = self.keybag.unwrap(pclass, ekey[4:])
            size = meta.get("Size")
            _aes_cbc_decrypt_file(src, dest, key, int(size) if size is not None else None)
        else:
            shutil.copy2(src, dest)
        clean = {}
        for k in ("Size", "ProtectionClass", "LastModified", "Birth", "LastStatusChange", "Mode", "InodeNumber"):
            if k in meta:
                v = meta[k]
                if k in ("LastModified", "Birth", "LastStatusChange") and isinstance(v, (int, float)) and v > 0:
                    v = _dt.datetime.fromtimestamp(v, tz=_dt.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
                clean[k] = v
        clean["yedek_kaynak_dosya"] = src
        return clean
