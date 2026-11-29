"""Telefon Dosya Gezgini.

Bilgisayarda tarayıcıda açılan bir arayüzle iPhone dosyalarına erişim:

* Bağlı iPhone'un medya alanı (Apple AFC servisi, USB): fotoğraf, video, indirilenler.
* Telefonun tam yedeği (Apple mobilebackup2): mesajlar, kişiler, arama geçmişi, notlar, uygulama verileri.
* Bilgisayardaki mevcut iTunes / Finder / Apple Aygıtları yedekleri (şifreliler parolayla).

Güvenlik: sunucu yalnızca 127.0.0.1'i dinler; her istek oturuma özel rastgele erişim anahtarı ister ve Host başlığı
denetlenir. Telefondan gelen dosyalar hiçbir zaman etkin içerik (HTML/JS) olarak sunulmaz.

Delil zinciri: oturumdaki her işlem hash zincirli işlem kaydına yazılır; dışa aktarılan her dosya delil numarası ve
MD5/SHA-1/SHA-256 değeriyle kaydedilir; oturum klasörü `python -m wa_forensic dogrula` ile denetlenebilir.
"""

from __future__ import annotations

import asyncio
import csv
import datetime as _dt
import hashlib
import json
import os
import plistlib
import posixpath
import re
import secrets
import shutil
import sqlite3
import threading
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from . import TOOL_NAME, __version__
from .backup import (BackupError, IOSBackup, PasswordRequired, WrongPassword, _file_uri, parse_mbfile,
                     read_backup_info)
from .evidence import CustodyLog, hash_file, host_info, tool_fingerprint, utc_iso

UI_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gezgin_ui.html")

DOMAIN_LABELS = {
    "HomeDomain": "Kişisel veriler (mesajlar, kişiler, arama geçmişi, takvim, ayarlar)",
    "CameraRollDomain": "Fotoğraflar ve videolar (Kamera Rulosu)",
    "MediaDomain": "Medya (mesaj ekleri, ses kayıtları)",
    "KeychainDomain": "Anahtar zinciri (yalnızca şifreli yedekte, korumalı)",
    "HealthDomain": "Sağlık verileri",
    "WirelessDomain": "Hücresel ve kablosuz ağ kayıtları",
    "SystemPreferencesDomain": "Sistem tercihleri",
    "ManagedPreferencesDomain": "Yönetilen tercihler (MDM)",
    "RootDomain": "Kök alan",
    "MobileDeviceDomain": "Cihaz yönetimi",
    "KeyboardDomain": "Klavye sözlüğü",
    "DatabaseDomain": "Sistem veritabanları",
    "TonesDomain": "Zil sesleri",
    "BooksDomain": "Kitaplar",
    "InstallDomain": "Kurulum kayıtları",
    "ProtectedDomain": "Korumalı alan",
}
APP_NAMES = {
    "net.whatsapp.WhatsApp": "WhatsApp", "net.whatsapp.WhatsAppSMB": "WhatsApp Business",
    "ph.telegra.Telegraph": "Telegram", "org.whispersystems.signal": "Signal", "com.burbn.instagram": "Instagram",
    "com.facebook.Facebook": "Facebook", "com.facebook.Messenger": "Messenger", "com.atebits.Tweetie2": "X (Twitter)",
    "com.zhiliaoapp.musically": "TikTok", "com.toyopagroup.picaboo": "Snapchat", "com.google.Gmail": "Gmail",
    "com.apple.mobilenotes": "Notlar", "com.apple.notes": "Notlar", "com.apple.mobilesafari": "Safari",
    "com.apple.VoiceMemos": "Sesli Notlar", "com.apple.Maps": "Haritalar", "com.viber": "Viber",
    "com.skype.skype": "Skype", "com.microsoft.skype.teams": "Teams", "com.linkedin.LinkedIn": "LinkedIn",
    "com.google.chrome.ios": "Chrome", "com.tinyspeck.chatlyio": "Slack", "com.bip.bip": "BiP",
}
SHORTCUTS = [
    ("Mesajlar (SMS / iMessage)", "Mesajlar uygulamasının veritabanı", "HomeDomain", "Library/SMS/sms.db"),
    ("Mesaj ekleri", "SMS/iMessage ile gelen fotoğraf, video ve dosyalar", "MediaDomain", "Library/SMS/Attachments"),
    ("Kişiler", "Rehber veritabanı", "HomeDomain", "Library/AddressBook/AddressBook.sqlitedb"),
    ("Arama geçmişi", "Gelen, giden ve cevapsız aramalar", "HomeDomain", "Library/CallHistoryDB/CallHistory.storedata"),
    ("Notlar", "Notlar uygulaması", "AppDomainGroup-group.com.apple.notes", "NoteStore.sqlite"),
    ("Takvim", "Takvim etkinlikleri", "HomeDomain", "Library/Calendar/Calendar.sqlitedb"),
    ("Safari geçmişi", "Ziyaret edilen sayfalar", "HomeDomain", "Library/Safari/History.db"),
    ("Safari geçmişi", "Ziyaret edilen sayfalar", "AppDomain-com.apple.mobilesafari", "Library/Safari/History.db"),
    ("Fotoğraflar ve videolar", "Kamera Rulosu (DCIM)", "CameraRollDomain", "Media/DCIM"),
    ("Fotoğraf arşivi veritabanı", "Fotoğrafların tarih, konum ve albüm bilgileri", "CameraRollDomain",
     "Media/PhotoData/Photos.sqlite"),
    ("WhatsApp mesajları", "ChatStorage.sqlite (adli analiz için menüde [2])",
     "AppDomainGroup-group.net.whatsapp.WhatsApp.shared", "ChatStorage.sqlite"),
    ("WhatsApp medyası", "WhatsApp ile gelen/giden fotoğraf, video, ses", "AppDomainGroup-group.net.whatsapp.WhatsApp.shared",
     "Message/Media"),
    ("WhatsApp Business mesajları", "ChatStorage.sqlite", "AppDomainGroup-group.net.whatsapp.WhatsAppSMB.shared",
     "ChatStorage.sqlite"),
    ("Sesli notlar", "Ses kayıtları", "MediaDomain", "Media/Recordings"),
    ("Telegram", "Telegram verileri", "AppDomainGroup-group.ph.telegra.Telegraph", ""),
]
IMAGE_MIME = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif",
              ".webp": "image/webp", ".bmp": "image/bmp", ".heic": "image/heic", ".heif": "image/heif",
              ".tif": "image/tiff", ".tiff": "image/tiff"}
VIDEO_MIME = {".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".3gp": "video/3gpp"}
AUDIO_MIME = {".m4a": "audio/mp4", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".aac": "audio/aac",
              ".caf": "audio/x-caf", ".opus": "audio/ogg"}
_BAD_NAME = re.compile(r'[<>:"|?*\x00-\x1f]')
_RESERVED = {"con", "prn", "aux", "nul", *(f"com{i}" for i in range(1, 10)), *(f"lpt{i}" for i in range(1, 10))}


class GezginError(Exception):
    def __init__(self, message, status=400, **extra):
        super().__init__(message)
        self.status = status
        self.extra = extra


def domain_info(domain: str) -> tuple[str, str]:
    """(grup, okunur ad)"""
    if domain in DOMAIN_LABELS:
        return "Sistem ve kişisel veriler", DOMAIN_LABELS[domain]
    for prefix, group in (("AppDomainGroup-group.", "Uygulama paylaşılan verileri"),
                          ("AppDomainPlugin-", "Uygulama eklentileri"), ("AppDomain-", "Uygulamalar")):
        if domain.startswith(prefix):
            bundle = domain[len(prefix):]
            base = bundle.rsplit(".", 1)[0] if prefix == "AppDomainPlugin-" else bundle
            name = APP_NAMES.get(bundle) or APP_NAMES.get(base) or APP_NAMES.get(bundle.replace(".shared", ""))
            return group, f"{name} ({bundle})" if name else bundle
    return "Diğer", domain


def _safe_part(p: str) -> str:
    p = _BAD_NAME.sub("_", p).strip().rstrip(". ") or "_"
    if p in (".", ".."):
        p = "_"
    if p.split(".")[0].lower() in _RESERVED:
        p = "_" + p
    return p[:150]


def _jsonable(v, limit=20000):
    if isinstance(v, bytes):
        return f"<ikili veri, {len(v)} bayt: {v[:24].hex()}{'…' if len(v) > 24 else ''}>"
    if isinstance(v, (_dt.datetime, _dt.date)):
        return v.isoformat()
    if isinstance(v, dict):
        return {str(k): _jsonable(x, limit) for k, x in list(v.items())[:limit]}
    if isinstance(v, (list, tuple)):
        return [_jsonable(x, limit) for x in v[:limit]]
    if isinstance(v, plistlib.UID):
        return f"UID({v.data})"
    return v


def preview_file(path: str, name: str, table: str | None = None) -> dict:
    size = os.path.getsize(path)
    with open(path, "rb") as fh:
        head = fh.read(8192)
    ext = os.path.splitext(name)[1].lower()
    if head.startswith(b"SQLite format 3\x00"):
        con = sqlite3.connect(_file_uri(path, "mode=ro&immutable=1"), uri=True)
        try:
            names = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
            tables = []
            for n in names:
                try:
                    cnt = con.execute(f'SELECT COUNT(*) FROM "{n}"').fetchone()[0]
                except sqlite3.DatabaseError:
                    cnt = None
                tables.append({"ad": n, "satir": cnt})
            out = {"tur": "sqlite", "tablolar": tables, "not": "Önizleme ana veritabanı dosyasından yapılır; "
                   "-wal dosyasındaki son değişiklikler görünmeyebilir."}
            if table and table in names:
                cur = con.execute(f'SELECT * FROM "{table}" LIMIT 300')
                out.update({"tablo": table, "sutunlar": [d[0] for d in cur.description],
                            "satirlar": [[_jsonable(v) for v in r] for r in cur.fetchall()]})
            return out
        finally:
            con.close()
    if head.startswith(b"bplist00") or (b"<plist" in head[:600] and head.lstrip()[:5] in (b"<?xml", b"<!DOC", b"<plis")):
        try:
            with open(path, "rb") as fh:
                obj = plistlib.load(fh)
            text = json.dumps(_jsonable(obj), ensure_ascii=False, indent=1)
            return {"tur": "plist", "icerik": text[:300000], "kesildi": len(text) > 300000}
        except Exception:
            pass
    if head[4:12] in (b"ftypheic", b"ftypheix", b"ftypmif1", b"ftyphevc"):
        return {"tur": "resim-heic", "mime": "image/heic"}
    if (ext in IMAGE_MIME and ext not in (".heic", ".heif")) or head.startswith((b"\x89PNG", b"\xff\xd8\xff", b"GIF8")):
        mime = IMAGE_MIME.get(ext) or ("image/png" if head.startswith(b"\x89PNG") else
                                       "image/gif" if head.startswith(b"GIF8") else "image/jpeg")
        return {"tur": "resim", "mime": mime}
    if ext in VIDEO_MIME:
        return {"tur": "video", "mime": VIDEO_MIME[ext]}
    if ext in AUDIO_MIME:
        return {"tur": "ses", "mime": AUDIO_MIME[ext]}
    if b"\x00" not in head:
        with open(path, "rb") as fh:
            raw = fh.read(300000)
        for enc in ("utf-8", "utf-16"):
            try:
                return {"tur": "metin", "icerik": raw.decode(enc), "kesildi": size > len(raw)}
            except UnicodeDecodeError:
                continue
    lines = []
    for off in range(0, min(len(head), 2048), 16):
        chunk = head[off:off + 16]
        lines.append(f"{off:08x}  {chunk.hex(' '):<47}  " + "".join(chr(b) if 32 <= b < 127 else "." for b in chunk))
    return {"tur": "ikili", "onaltilik": "\n".join(lines)}


# --------------------------------------------------------------------------- #
# Kaynaklar
# --------------------------------------------------------------------------- #

class BackupView:
    def __init__(self, session: "Session", path: str, password: str | None):
        self.session = session
        self.path = os.path.abspath(path)
        self.id = "y" + hashlib.sha1(os.path.realpath(path).encode()).hexdigest()[:11]
        self.bk = IOSBackup(path, password, workdir=os.path.join(session.work, f"yedek_{self.id}"))
        self.info = self.bk.info
        self.cache = os.path.join(session.work, f"icerik_{self.id}")
        self._extract_lock = threading.Lock()

    def q(self, sql: str, params=()) -> list:
        """Her sorgu kendi salt-okunur bağlantısını açıp kapatır (istekler ayrı iş parçacıklarında çalışır)."""
        con = self.bk.open_manifest()
        try:
            return con.execute(sql, params).fetchall()
        finally:
            con.close()

    def summary(self) -> dict:
        n = self.q("SELECT COUNT(*) FROM Files WHERE flags=1")[0][0]
        return {"id": self.id, "tur": "yedek", "yol": self.path, "cihaz": self.info.device_name,
                "model": self.info.product_type, "ios": self.info.ios_version, "tarih": self.info.last_backup,
                "sifreli": self.info.encrypted, "dosya": n}

    def domains(self) -> list[dict]:
        rows = self.q("SELECT domain, SUM(flags=1), COUNT(*) FROM Files GROUP BY domain")
        order = ["Sistem ve kişisel veriler", "Uygulamalar", "Uygulama paylaşılan verileri", "Uygulama eklentileri",
                 "Diğer"]
        out = []
        for domain, files, _total in rows:
            group, label = domain_info(domain)
            out.append({"alan": domain, "grup": group, "ad": label, "dosya": files or 0})
        out.sort(key=lambda d: (order.index(d["grup"]), d["ad"].lower()))
        return out

    def _meta(self, blob) -> dict:
        try:
            m = parse_mbfile(blob) if blob else {}
        except Exception:
            m = {}
        mt = m.get("LastModified")
        return {"boyut": m.get("Size"),
                "degistirilme": _dt.datetime.fromtimestamp(mt, tz=_dt.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
                if isinstance(mt, (int, float)) and mt > 0 else None}

    def listdir(self, domain: str, path: str) -> dict:
        path = path.strip("/")
        if path:
            like = path.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "/%"
            rows = self.q("SELECT fileID, relativePath, flags, file FROM Files WHERE domain=? AND "
                          "relativePath LIKE ? ESCAPE '\\'", (domain, like))
        else:
            rows = self.q("SELECT fileID, relativePath, flags, file FROM Files WHERE domain=?", (domain,))
        plen = len(path) + 1 if path else 0
        dirs, files = {}, []
        for fid, rel, flags, blob in rows:
            rest = rel[plen:]
            if not rest:
                continue
            if "/" in rest:
                name = rest.split("/", 1)[0]
                dirs[name] = dirs.get(name, 0) + (1 if flags == 1 else 0)
            elif flags == 2:
                dirs.setdefault(rest, 0)
            elif flags in (1, 4):
                files.append((fid, rest, rel, blob, flags))
        files.sort(key=lambda f: f[1].lower())
        truncated = len(files) > 5000
        out_files = []
        for fid, name, rel, blob, flags in files[:5000]:
            out_files.append({"ad": name, "fileID": fid, "yol": rel, "baglanti": flags == 4, **self._meta(blob)})
        return {"klasorler": [{"ad": k, "oge": v} for k, v in sorted(dirs.items(), key=lambda x: x[0].lower())],
                "dosyalar": out_files, "kesildi": truncated}

    def search(self, q: str, limit: int = 500) -> list[dict]:
        like = "%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        rows = self.q("SELECT fileID, domain, relativePath, file FROM Files WHERE flags=1 AND "
                      "(relativePath LIKE ? ESCAPE '\\' OR domain LIKE ? ESCAPE '\\') LIMIT ?", (like, like, limit))
        return [{"ad": posixpath.basename(rel), "fileID": fid, "alan": dom, "alan_adi": domain_info(dom)[1],
                 "yol": rel, **self._meta(blob)} for fid, dom, rel, blob in rows]

    def shortcuts(self) -> list[dict]:
        out, seen = [], set()
        c = self.bk.open_manifest()
        try:
            return self._shortcuts(c, out, seen)
        finally:
            c.close()

    def _shortcuts(self, c, out, seen) -> list[dict]:
        for title, desc, domain, rel in SHORTCUTS:
            if title in seen:
                continue
            if rel:
                row = c.execute("SELECT fileID, flags, file FROM Files WHERE domain=? AND relativePath=?",
                                (domain, rel)).fetchone()
                if row and row[1] == 1:
                    out.append({"baslik": title, "aciklama": desc, "alan": domain, "yol": rel, "tur": "dosya",
                                "fileID": row[0], **self._meta(row[2])})
                    seen.add(title)
                    continue
                like = rel.replace("%", "\\%").replace("_", "\\_") + "/%"
                n = c.execute("SELECT COUNT(*) FROM Files WHERE domain=? AND flags=1 AND relativePath LIKE ? "
                              "ESCAPE '\\'", (domain, like)).fetchone()[0]
            else:
                n = c.execute("SELECT COUNT(*) FROM Files WHERE domain=? AND flags=1", (domain,)).fetchone()[0]
            if n:
                out.append({"baslik": title, "aciklama": f"{desc} · {n} dosya", "alan": domain, "yol": rel,
                            "tur": "klasor"})
                seen.add(title)
        return out

    def entry(self, fid: str) -> dict:
        rows = self.q("SELECT fileID, domain, relativePath, flags, file FROM Files WHERE fileID=?", (fid,))
        row = rows[0] if rows else None
        if not row or row[3] != 1:
            raise GezginError("Dosya bu yedekte bulunamadı.", 404)
        return {"fileID": row[0], "domain": row[1], "relativePath": row[2], "flags": row[3], "file": row[4]}

    def materialize(self, fid: str) -> tuple[str, dict, dict]:
        e = self.entry(fid)
        meta = self._meta(e["file"])
        if not self.info.encrypted:
            p = self.bk.blob_path(fid)
            if not p:
                raise GezginError("Dosyanın içeriği yedek klasöründe yok.", 404)
            return p, meta, e
        os.makedirs(self.cache, exist_ok=True)
        target = os.path.join(self.cache, fid)
        with self._extract_lock:
            if not os.path.exists(target):
                tmp = target + ".gecici"
                self.bk.extract(e, tmp)
                os.replace(tmp, target)
        return target, meta, e


class DeviceView:
    """Bağlı iPhone'un medya alanı (AFC). pymobiledevice3 eşzamansız olduğundan ayrı bir olay döngüsünde çalışır."""

    def __init__(self, session: "Session"):
        self.session = session
        self.loop = asyncio.new_event_loop()
        self.thread = threading.Thread(target=self.loop.run_forever, daemon=True, name="afc-dongusu")
        self.thread.start()
        self.lockdown = None
        self.afc = None
        self.info: dict = {}
        self.cache = os.path.join(session.work, "cihaz_medya")

    def _run(self, coro, timeout=180):
        return asyncio.run_coroutine_threadsafe(coro, self.loop).result(timeout)

    @property
    def connected(self) -> bool:
        return self.afc is not None

    def connect(self) -> dict:
        from .device import DeviceError, _pmd3, device_info, usbmux_help
        usbmux, create, _b, exc = _pmd3()
        afc_cls = afc_service_class()

        async def go():
            try:
                devices = [d for d in await usbmux.list_devices() if getattr(d, "is_usb", True)]
            except exc.ConnectionFailedToUsbmuxdError:
                raise DeviceError("iPhone bağlantı servisine ulaşılamadı. " + usbmux_help()) from None
            if not devices:
                raise DeviceError("iPhone bağlı değil. Kabloyla takıp kilidini açın, sonra yeniden deneyin.")
            try:
                lockdown = await create(serial=devices[0].serial, autopair=True, pair_timeout=90,
                                        connection_type="USB")
            except exc.PairingDialogResponsePendingError:
                raise DeviceError("Telefonda 'Bu bilgisayara güvenilsin mi?' sorusuna 'Güven' deyip yeniden "
                                  "deneyin.") from None
            except exc.PasswordRequiredError:
                raise DeviceError("Telefon kilitli: kilidi açıp yeniden deneyin.") from None
            except exc.UserDeniedPairingError:
                raise DeviceError("Telefonda 'Güvenme' seçildi. Kabloyu çıkarıp takın ve 'Güven'e dokunun.") from None
            afc = afc_cls(lockdown)
            await afc.__aenter__()
            return lockdown, afc

        self.lockdown, self.afc = self._run(go())
        self.info = device_info(self.lockdown)
        self.session.record("Cihaza bağlanıldı (AFC medya alanı)",
                            **{k: v for k, v in self.info.items() if k != "Edinim yöntemi"})
        return self.status()

    def status(self) -> dict:
        return {"bagli": self.connected, **({"cihaz": self.info.get("Cihaz adı"), "model": self.info.get("Model"),
                                             "ios": self.info.get("iOS sürümü"), "udid": self.info.get("UDID")}
                                            if self.connected else {})}

    def listdir(self, path: str) -> dict:
        if not self.connected:
            raise GezginError("Önce telefona bağlanın.", 409)
        path = "/" + path.strip("/")

        async def go():
            names = sorted(await self.afc.listdir(path), key=str.lower)[:5000]
            stats = await asyncio.gather(*[self.afc.stat(posixpath.join(path, n)) for n in names],
                                         return_exceptions=True)
            return names, stats

        names, stats = self._run(go())
        dirs, files = [], []
        for n, st in zip(names, stats):
            full = posixpath.join(path, n)
            if isinstance(st, Exception):
                files.append({"ad": n, "yol": full, "boyut": None, "degistirilme": None})
            elif st.get("st_ifmt") == "S_IFDIR":
                dirs.append({"ad": n, "oge": None})
            else:
                mt = st.get("st_mtime")
                files.append({"ad": n, "yol": full, "boyut": st.get("st_size"),
                              "degistirilme": mt.strftime("%Y-%m-%d %H:%M:%S") if hasattr(mt, "strftime") else None})
        return {"klasorler": dirs, "dosyalar": files, "kesildi": len(names) >= 5000}

    def materialize(self, path: str) -> tuple[str, dict]:
        if not self.connected:
            raise GezginError("Önce telefona bağlanın.", 409)
        os.makedirs(self.cache, exist_ok=True)
        ext = os.path.splitext(path)[1][:10]
        target = os.path.join(self.cache, hashlib.sha1(path.encode()).hexdigest() + ext)
        st = self._run(self.afc.stat(path))
        if not os.path.exists(target) or os.path.getsize(target) != st.get("st_size"):
            tmp = target + ".gecici"
            self._run(self.afc.pull(path, tmp, progress_bar=False), timeout=3600)
            os.replace(tmp, target)
        mt, bt = st.get("st_mtime"), st.get("st_birthtime")
        meta = {"boyut": st.get("st_size"),
                "degistirilme": mt.strftime("%Y-%m-%d %H:%M:%S") if hasattr(mt, "strftime") else None,
                "olusturulma": bt.strftime("%Y-%m-%d %H:%M:%S") if hasattr(bt, "strftime") else None}
        return target, meta

    def close(self):
        if self.afc is not None:
            try:
                self._run(self.afc.__aexit__(None, None, None), timeout=10)
            except Exception:
                pass
        if self.lockdown is not None and hasattr(self.lockdown, "close"):
            try:
                self._run(self.lockdown.close(), timeout=10)
            except Exception:
                pass
        self.afc = self.lockdown = None
        self.loop.call_soon_threadsafe(self.loop.stop)
        self.thread.join(timeout=5)
        if not self.loop.is_running():
            self.loop.close()


def afc_service_class():
    from pymobiledevice3.services.afc import AfcService
    return AfcService


class Job:
    def __init__(self, kind: str):
        self.id = "is" + secrets.token_hex(4)
        self.kind = kind
        self.status = "calisiyor"
        self.percent = 0.0
        self.messages: list[str] = []
        self.result: dict = {}
        self.error = ""

    def say(self, msg: str):
        self.messages.append(str(msg).strip())
        self.messages[:] = self.messages[-30:]

    def progress(self, value):
        try:
            self.percent = float(value)
        except (TypeError, ValueError):
            pass

    def as_dict(self) -> dict:
        return {"id": self.id, "tur": self.kind, "durum": self.status, "yuzde": round(self.percent, 1),
                "mesajlar": self.messages[-8:], "sonuc": self.result, "hata": self.error}


class _LockedLog:
    def __init__(self, session):
        self.session = session

    def log(self, action, **kw):
        self.session.record(action, **kw)


# --------------------------------------------------------------------------- #
# Oturum
# --------------------------------------------------------------------------- #

class Session:
    def __init__(self, out_root: str):
        stamp = _dt.datetime.now().strftime("%Y%m%d_%H%M%S")
        self.dir = os.path.join(out_root, f"Dosya_Erisimi_{stamp}")
        self.export_dir = os.path.join(self.dir, "1_disa_aktarilan")
        self.work = os.path.join(self.dir, "2_calisma")
        for d in (self.export_dir, self.work):
            os.makedirs(d, exist_ok=True)
        self.lock = threading.RLock()
        self.log = CustodyLog(os.path.join(self.dir, "islem_kaydi.jsonl"), echo=None)
        self.tool = tool_fingerprint()
        self.backups: dict[str, BackupView] = {}
        self.device: DeviceView | None = None
        self.jobs: dict[str, Job] = {}
        self.exports: list[dict] = []
        self.static_hashes: dict[str, str] = {}
        self.found_cache = None
        self.closed = False
        self.record("Dosya erişim oturumu başlatıldı", arac=TOOL_NAME, surum=__version__, **host_info())
        self.record("Araç bütünlüğü", kaynak_kodu_sha256=self.tool["kaynak_kodu_sha256"], **self.tool["kutuphaneler"])

    def record(self, action, **kw):
        with self.lock:
            self.log.log(action, **kw)

    # ---- kaynaklar ----
    def find_backups(self, refresh=False) -> list[dict]:
        if self.found_cache is None or refresh:
            from .tani import find_everything
            _roots, findings, _dbs, _zips = find_everything(extra=[os.path.join(self.dir, "0_tam_yedek")])
            self.found_cache = findings
        return self.found_cache

    def open_backup(self, path: str, password: str | None) -> BackupView:
        rp = os.path.realpath(path)
        for bv in self.backups.values():
            if os.path.realpath(bv.path) == rp:
                return bv
        info = read_backup_info(path)
        try:
            bv = BackupView(self, path, password or None)
        except PasswordRequired:
            raise GezginError("Bu yedek şifreli. Yedek parolasını girin.", 401, parola_gerekli=True) from None
        except WrongPassword:
            raise GezginError("Parola hatalı.", 401, parola_gerekli=True) from None
        except BackupError as exc:
            raise GezginError(str(exc), 400) from None
        self.backups[bv.id] = bv
        idx = {}
        for f in ("Manifest.db", "Manifest.plist", "Info.plist", "Status.plist"):
            from .backup import meta_file
            p = meta_file(path, f)
            if os.path.isfile(p):
                idx[f] = hash_file(p, ("sha256",))["sha256"]
        self.record("Yedek açıldı (salt-okunur)", yedek=bv.path, cihaz=info.device_name, model=info.product_type,
                    ios=info.ios_version, sifreli=info.encrypted, **{f"sha256_{k}": v for k, v in idx.items()})
        return bv

    def get_device(self) -> DeviceView:
        if self.device is None:
            self.device = DeviceView(self)
        return self.device

    def materialize(self, source: str, ident: str) -> tuple[str, str, dict, dict]:
        """Dönüş: (yerel yol, görünen ad, meta, kaynak bilgisi)"""
        if source == "cihaz":
            local, meta = self.get_device().materialize(ident)
            return local, posixpath.basename(ident), meta, {"kaynak": "Bağlı iPhone (AFC medya alanı)", "yol": ident}
        bv = self.backups.get(source)
        if not bv:
            raise GezginError("Yedek açık değil.", 404)
        local, meta, e = bv.materialize(ident)
        return local, posixpath.basename(e["relativePath"]), meta, {
            "kaynak": f"Yedek: {bv.path}", "alan": e["domain"], "yol": e["relativePath"], "fileID": e["fileID"],
            "yedek_ici_yol": bv.bk.blob_path(e["fileID"])}

    # ---- dışa aktarım ----
    def export(self, items: list[dict]) -> list[dict]:
        results = []
        for it in items:
            source = str(it.get("kaynak", ""))
            ident = str(it.get("fileID") or it.get("yol") or "")
            local, name, meta, src = self.materialize(source, ident)
            if source == "cihaz":
                parts = ["iPhone_medya"] + [p for p in ident.split("/") if p]
            else:
                parts = [f"yedek_{source}", src["alan"]] + [p for p in src["yol"].split("/") if p]
            dest = os.path.join(self.export_dir, *[_safe_part(p) for p in parts])
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            base, ext = os.path.splitext(dest)
            n = 1
            while os.path.exists(dest):
                dest = f"{base}_{n}{ext}"
                n += 1
            src_hash = hash_file(local)
            shutil.copy2(local, dest)
            h = hash_file(dest)
            if h != src_hash:
                raise GezginError(f"Kopya doğrulaması başarısız: {name}", 500)
            with self.lock:
                delil_no = f"D-{len(self.exports) + 1:03d}"
                rec = {"delil_no": delil_no, "ad": name, "hedef": os.path.relpath(dest, self.dir), **src,
                       "boyut": os.path.getsize(dest), **h,
                       **{f"cihazda_{k}": v for k, v in meta.items() if k != "boyut" and v}}
                if src.get("yedek_ici_yol") and os.path.isfile(src["yedek_ici_yol"]):
                    rec["yedekteki_ham_sha256"] = hash_file(src["yedek_ici_yol"], ("sha256",))["sha256"]
                rec.pop("yedek_ici_yol", None)
                self.exports.append(rec)
                self.log.log("Dosya delil olarak dışa aktarıldı", **rec)
                self._append_csv(rec)
            results.append(rec)
        self.write_hash_list()
        return results

    def _append_csv(self, rec: dict):
        path = os.path.join(self.dir, "DISA_AKTARIM_LISTESI.csv")
        cols = ["delil_no", "ad", "kaynak", "alan", "yol", "fileID", "hedef", "boyut", "md5", "sha1", "sha256",
                "yedekteki_ham_sha256", "cihazda_degistirilme", "cihazda_olusturulma"]
        new = not os.path.exists(path)
        with open(path, "a", encoding="utf-8-sig" if new else "utf-8", newline="") as fh:
            w = csv.writer(fh, delimiter=";")
            if new:
                w.writerow(cols)
            w.writerow([rec.get(c, "") for c in cols])

    def write_hash_list(self, closing=False):
        with self.lock:
            self.log.log("Oturum kapatıldı; hash listesi oluşturuldu" if closing else "Hash listesi güncellendi",
                         disa_aktarilan=len(self.exports))
            lines = []
            for root, _dirs, files in os.walk(self.dir):
                rel_root = os.path.relpath(root, self.dir).replace("\\", "/")
                top = rel_root.split("/")[0]
                if top == "2_calisma":
                    continue
                for f in sorted(files):
                    rel = f if rel_root == "." else f"{rel_root}/{f}"
                    if rel == "HASH_LISTESI.txt":
                        continue
                    if top == "0_tam_yedek" and rel in self.static_hashes:
                        lines.append(f"{self.static_hashes[rel]}  {rel}")
                    elif top != "0_tam_yedek":
                        lines.append(f"{hash_file(os.path.join(root, f), ('sha256',))['sha256']}  {rel}")
            with open(os.path.join(self.dir, "HASH_LISTESI.txt"), "w", encoding="utf-8") as fh:
                fh.write(f"{TOOL_NAME} v{__version__} – Dosya erişim oturumu SHA-256 hash listesi ({utc_iso()})\n")
                fh.write(f"İşlem kaydı zinciri: {len(self.log.entries)} kayıt, son kayıt hash'i {self.log.last_hash}\n")
                fh.write(f"Araç kaynak kodu SHA-256: {self.tool['kaynak_kodu_sha256']}\n")
                fh.write("Doğrulama: 'python -m wa_forensic dogrula <bu klasör>'\n\n")
                fh.write("\n".join(lines) + "\n")

    # ---- işler ----
    def start_full_backup(self) -> Job:
        job = Job("tam_yedek")
        self.jobs[job.id] = job

        def run():
            from .device import acquire_from_device
            try:
                dest = os.path.join(self.dir, "0_tam_yedek")
                job.say("iPhone bekleniyor; telefonda 'Güven'e dokunup parolanızı girin.")
                bdir, _info, enc = acquire_from_device(dest, say=job.say, full_backup=True, log=_LockedLog(self),
                                                       progress=job.progress, wait_timeout=300)
                job.say("Yedek tamamlandı; dosyaların hash değerleri hesaplanıyor…")
                for root, _d, files in os.walk(dest):
                    for f in files:
                        full = os.path.join(root, f)
                        rel = os.path.relpath(full, self.dir).replace("\\", "/")
                        self.static_hashes[rel] = hash_file(full, ("sha256",))["sha256"]
                self.record("Tam yedek hash'lendi", dosya=len(self.static_hashes), klasor=bdir)
                job.result = {"yol": bdir, "sifreli": enc}
                if not enc:
                    job.result["yedek_id"] = self.open_backup(bdir, None).id
                self.found_cache = None
                self.write_hash_list()
                job.percent = 100.0
                job.status = "bitti"
            except Exception as exc:  # arayüzde gösterilir
                job.error = str(exc)
                job.status = "hata"
                self.record("Tam yedek alınamadı", hata=f"{type(exc).__name__}: {exc}")

        threading.Thread(target=run, daemon=True, name=job.id).start()
        return job

    def close(self):
        if self.closed:
            return
        self.closed = True
        if self.device:
            self.device.close()
        for bv in self.backups.values():
            bv.bk.close()
        self.write_hash_list(closing=True)


# --------------------------------------------------------------------------- #
# HTTP sunucusu
# --------------------------------------------------------------------------- #

class _Handler(BaseHTTPRequestHandler):
    server_version = "WA-Gezgin"
    session: Session = None  # type: ignore[assignment]
    token: str = ""
    port: int = 0

    def log_message(self, fmt, *args):  # konsolu kirletme
        pass

    # ---- yardımcılar ----
    def _security(self) -> bool:
        host = (self.headers.get("Host") or "").lower()
        if host not in (f"127.0.0.1:{self.port}", f"localhost:{self.port}"):
            self._json({"hata": "Geçersiz Host başlığı."}, 403)
            return False
        q = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
        tok = self.headers.get("X-Belirtec") or (q.get("t") or [""])[0]
        if not secrets.compare_digest(tok, self.token):
            self._json({"hata": "Erişim anahtarı geçersiz."}, 403)
            return False
        return True

    def _headers(self, status: int, ctype: str, length: int | None = None, extra: dict | None = None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        if length is not None:
            self.send_header("Content-Length", str(length))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()

    def _json(self, obj, status=200):
        data = json.dumps(obj, ensure_ascii=False, default=str).encode("utf-8")
        self._headers(status, "application/json; charset=utf-8", len(data))
        self.wfile.write(data)

    def _body(self) -> dict:
        n = int(self.headers.get("Content-Length") or 0)
        if n > 10 * 1024 * 1024:
            raise GezginError("İstek çok büyük.", 413)
        raw = self.rfile.read(n) if n else b"{}"
        try:
            return json.loads(raw.decode("utf-8") or "{}")
        except ValueError:
            raise GezginError("Geçersiz istek gövdesi.") from None

    def _route(self, method: str):
        if not self._security():
            return
        parts = urllib.parse.urlsplit(self.path)
        q = {k: v[0] for k, v in urllib.parse.parse_qs(parts.query).items()}
        try:
            handler = ROUTES.get((method, parts.path))
            if handler is None:
                raise GezginError("Bulunamadı.", 404)
            handler(self, q)
        except GezginError as exc:
            self._json({"hata": str(exc), **exc.extra}, exc.status)
        except Exception as exc:  # beklenmeyen hata arayüzde görünsün
            from .device import DeviceError
            status = 409 if isinstance(exc, DeviceError) else 500
            self.session.record("Gezgin hatası", yol=parts.path, hata=f"{type(exc).__name__}: {exc}")
            self._json({"hata": str(exc) if status == 409 else f"{type(exc).__name__}: {exc}"}, status)

    def do_GET(self):
        self._route("GET")

    def do_POST(self):
        self._route("POST")


def _ui(h: _Handler, q):
    with open(UI_FILE, "rb") as fh:
        data = fh.read()
    h._headers(200, "text/html; charset=utf-8", len(data), {
        "Content-Security-Policy": "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; "
                                   "style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; "
                                   "frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
    h.wfile.write(data)


def _status(h: _Handler, q):
    s = h.session
    h._json({"arac": f"{TOOL_NAME} v{__version__}", "oturum_klasoru": s.dir,
             "cihaz": s.device.status() if s.device else {"bagli": False},
             "acik_yedekler": [bv.summary() for bv in s.backups.values()],
             "isler": [j.as_dict() for j in s.jobs.values()], "disa_aktarilan": len(s.exports),
             "kapali": s.closed})


def _backups(h, q):
    h._json({"yedekler": h.session.find_backups(refresh=q.get("yenile") == "1")})


def _open_backup(h, q):
    body = h._body()
    bv = h.session.open_backup(str(body.get("yol", "")), body.get("parola"))
    h._json(bv.summary())


def _bv(h, q) -> BackupView:
    bv = h.session.backups.get(q.get("id", ""))
    if not bv:
        raise GezginError("Yedek açık değil.", 404)
    return bv


def _domains(h, q):
    h._json({"alanlar": _bv(h, q).domains()})


def _shortcuts(h, q):
    h._json({"kisayollar": _bv(h, q).shortcuts()})


def _list(h, q):
    h._json(_bv(h, q).listdir(q.get("alan", ""), q.get("yol", "")))


def _search(h, q):
    term = q.get("q", "").strip()
    if len(term) < 2:
        raise GezginError("En az 2 karakter girin.")
    h._json({"sonuclar": _bv(h, q).search(term)})


def _preview(h, q):
    source, ident = q.get("kaynak", ""), q.get("fileID") or q.get("yol") or ""
    local, name, meta, src = h.session.materialize(source, ident)
    out = preview_file(local, name, q.get("tablo"))
    h.session.record("Dosya önizlendi", **{k: v for k, v in src.items() if k != "yedek_ici_yol"})
    h._json({"ad": name, **meta, **{k: v for k, v in src.items() if k != "yedek_ici_yol"}, "onizleme": out})


def _content(h, q):
    source, ident = q.get("kaynak", ""), q.get("fileID") or q.get("yol") or ""
    local, name, _meta, src = h.session.materialize(source, ident)
    ext = os.path.splitext(name)[1].lower()
    inline_mime = {**{k: v for k, v in IMAGE_MIME.items()}, **VIDEO_MIME, **AUDIO_MIME}.get(ext)
    download = q.get("indir") == "1" or inline_mime is None
    size = os.path.getsize(local)
    ascii_name = re.sub(r"[^A-Za-z0-9._-]", "_", name) or "dosya"
    extra = {"Content-Security-Policy": "sandbox; default-src 'none'",
             "Content-Disposition": (f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''"
                                     f"{urllib.parse.quote(name)}") if download else "inline"}
    h._headers(200, "application/octet-stream" if download else inline_mime, size, extra)
    if download:
        h.session.record("Dosya tarayıcıyla indirildi (dışa aktarım dışı; zincir kaydı yalnızca bu satır)",
                         **{k: v for k, v in src.items() if k != "yedek_ici_yol"})
    with open(local, "rb") as fh:
        shutil.copyfileobj(fh, h.wfile, 1 << 20)


def _export(h, q):
    items = h._body().get("ogeler") or []
    if not items:
        raise GezginError("Dışa aktarılacak dosya seçilmedi.")
    res = h.session.export(items)
    h._json({"sonuc": res, "klasor": h.session.export_dir})


def _device_connect(h, q):
    h._json(h.session.get_device().connect())


def _device_list(h, q):
    h._json(h.session.get_device().listdir(q.get("yol", "/")))


def _full_backup(h, q):
    running = [j for j in h.session.jobs.values() if j.kind == "tam_yedek" and j.status == "calisiyor"]
    job = running[0] if running else h.session.start_full_backup()
    h._json(job.as_dict())


def _job(h, q):
    job = h.session.jobs.get(q.get("id", ""))
    if not job:
        raise GezginError("İş bulunamadı.", 404)
    h._json(job.as_dict())


def _close(h, q):
    h.session.close()
    h._json({"kapali": True, "oturum_klasoru": h.session.dir})
    threading.Thread(target=h.server.shutdown, daemon=True).start()


ROUTES = {
    ("GET", "/"): _ui, ("GET", "/api/durum"): _status, ("GET", "/api/yedekler"): _backups,
    ("POST", "/api/yedek/ac"): _open_backup, ("GET", "/api/yedek/alanlar"): _domains,
    ("GET", "/api/yedek/kisayollar"): _shortcuts, ("GET", "/api/yedek/liste"): _list,
    ("GET", "/api/yedek/ara"): _search, ("GET", "/api/onizle"): _preview, ("GET", "/api/icerik"): _content,
    ("POST", "/api/disa-aktar"): _export, ("POST", "/api/cihaz/baglan"): _device_connect,
    ("GET", "/api/cihaz/liste"): _device_list, ("POST", "/api/cihaz/tam-yedek"): _full_backup,
    ("GET", "/api/is"): _job, ("POST", "/api/kapat"): _close,
}


def make_server(out_root: str, port: int = 0):
    session = Session(out_root)
    token = secrets.token_urlsafe(32)
    handler = type("GezginHandler", (_Handler,), {"session": session, "token": token})
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    handler.port = server.server_address[1]
    server.daemon_threads = True
    url = f"http://127.0.0.1:{handler.port}/?t={token}"
    session.record("Dosya gezgini sunucusu başlatıldı", adres=f"127.0.0.1:{handler.port}",
                   erisim="yalnızca bu bilgisayar, oturuma özel erişim anahtarıyla")
    return server, session, url


def run(out_root: str, open_browser: bool = True) -> str:
    import webbrowser
    server, session, url = make_server(out_root)
    print("=" * 70)
    print(f" {TOOL_NAME} v{__version__} – Telefon Dosya Gezgini")
    print("=" * 70)
    print(f" Tarayıcıda açılıyor: {url}")
    print(" (Açılmazsa bu adresi tarayıcıya yapıştırın. Adres yalnızca bu bilgisayarda ve bu oturumda geçerlidir.)")
    print(f" Oturum klasörü: {session.dir}")
    print(" Kapatmak için arayüzdeki 'Oturumu kapat' düğmesini kullanın ya da bu pencerede Ctrl+C'ye basın.")
    if open_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        session.close()
        server.server_close()
    print(f"\nOturum kapatıldı. Dışa aktarılan dosyalar ve işlem kaydı: {session.dir}")
    return session.dir
