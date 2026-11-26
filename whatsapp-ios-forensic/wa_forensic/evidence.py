"""Delil bütünlüğü: hash hesaplama ve işlem (zincir) kaydı."""

from __future__ import annotations

import datetime as _dt
import getpass
import hashlib
import json
import os
import platform
import shutil

HASH_ALGOS = ("md5", "sha1", "sha256")


def utc_now() -> _dt.datetime:
    return _dt.datetime.now(_dt.timezone.utc)


def utc_iso(ts: _dt.datetime | None = None) -> str:
    return (ts or utc_now()).strftime("%Y-%m-%dT%H:%M:%SZ")


def hash_file(path: str, algos=HASH_ALGOS, chunk: int = 1 << 20) -> dict:
    hashers = {a: hashlib.new(a) for a in algos}
    with open(path, "rb") as fh:
        while True:
            block = fh.read(chunk)
            if not block:
                break
            for h in hashers.values():
                h.update(block)
    return {a: h.hexdigest() for a, h in hashers.items()}


def host_info() -> dict:
    try:
        user = getpass.getuser()
    except Exception:  # pragma: no cover - bazı ortamlarda kullanıcı adı yok
        user = "?"
    return {
        "isletim_sistemi": f"{platform.system()} {platform.release()}",
        "python": platform.python_version(),
        "bilgisayar": platform.node(),
        "kullanici": user,
    }


GENESIS_HASH = "0" * 64
_CHAIN_KEYS = ("sira", "onceki_hash", "kayit_hash")


def _canonical(entry: dict) -> bytes:
    body = {k: v for k, v in entry.items() if k != "kayit_hash"}
    return json.dumps(body, ensure_ascii=False, sort_keys=True, separators=(",", ":"), default=str).encode("utf-8")


class CustodyLog:
    """Delil zinciri (chain of custody) kaydı.

    Her kayıt UTC zaman damgası, sıra numarası, bir önceki kaydın hash'i (``onceki_hash``) ve kendi içeriğinin
    SHA-256 değeri (``kayit_hash``) ile JSON satırı olarak yazılır. Böylece kayıtlardan biri sonradan silinir,
    değiştirilir ya da sırası bozulursa ``verify_custody_log`` bunu tespit eder.
    """

    def __init__(self, path: str | None = None, echo=print):
        self.path = path
        self.entries: list[dict] = []
        self.echo = echo
        self.last_hash = GENESIS_HASH

    def log(self, action: str, **details):
        entry = {"sira": len(self.entries) + 1, "zaman_utc": utc_iso(), "islem": action}
        entry.update(details)
        entry["onceki_hash"] = self.last_hash
        entry = json.loads(json.dumps(entry, ensure_ascii=False, default=str))  # dosyadaki biçimle aynı
        entry["kayit_hash"] = hashlib.sha256(_canonical(entry)).hexdigest()
        self.last_hash = entry["kayit_hash"]
        self.entries.append(entry)
        if self.path:
            with open(self.path, "a", encoding="utf-8") as fh:
                fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
        if self.echo:
            extra = ", ".join(f"{k}={v}" for k, v in details.items() if k != "hash")
            self.echo(f"[{entry['zaman_utc']}] {action}" + (f" ({extra})" if extra else ""))


def verify_custody_log(path: str) -> dict:
    """İşlem kaydının hash zincirini baştan sona doğrular."""
    prev, count = GENESIS_HASH, 0
    with open(path, encoding="utf-8") as fh:
        for lineno, line in enumerate(fh, 1):
            if not line.strip():
                continue
            try:
                entry = json.loads(line)
            except ValueError:
                return {"gecerli": False, "kayit": count, "hata": f"{lineno}. satır JSON değil"}
            if "kayit_hash" not in entry:
                return {"gecerli": False, "kayit": count, "hata": f"{lineno}. satırda zincir alanı yok (eski sürüm "
                                                                  "kaydı ya da elle eklenmiş satır)"}
            if entry.get("onceki_hash") != prev:
                return {"gecerli": False, "kayit": count, "hata": f"{lineno}. satırda zincir kopuk (önceki kayıt "
                                                                  "silinmiş, eklenmiş ya da yer değiştirmiş)"}
            if hashlib.sha256(_canonical(entry)).hexdigest() != entry["kayit_hash"]:
                return {"gecerli": False, "kayit": count, "hata": f"{lineno}. satırın içeriği değiştirilmiş"}
            if entry.get("sira") != count + 1:
                return {"gecerli": False, "kayit": count, "hata": f"{lineno}. satırda sıra numarası hatalı"}
            prev = entry["kayit_hash"]
            count += 1
    return {"gecerli": True, "kayit": count, "son_hash": prev}


def tool_fingerprint() -> dict:
    """Aracın kendi kaynak dosyalarının SHA-256 değerleri ve kullanılan kütüphane sürümleri.

    Raporun hangi program sürümüyle üretildiğini bağımsız olarak doğrulamak içindir (tekrarlanabilirlik)."""
    import glob
    import importlib.metadata as md
    import sqlite3
    from . import TOOL_NAME, __version__

    pkg = os.path.dirname(os.path.abspath(__file__))
    files = {}
    agg = hashlib.sha256()
    for p in sorted(glob.glob(os.path.join(pkg, "*.py"))):
        h = hash_file(p, ("sha256",))["sha256"]
        files[os.path.basename(p)] = h
        agg.update(f"{os.path.basename(p)}:{h}\n".encode())
    libs = {"python": platform.python_version(), "sqlite": sqlite3.sqlite_version}
    for name in ("cryptography", "reportlab", "python-docx", "pymobiledevice3", "tzdata"):
        try:
            libs[name] = md.version(name)
        except md.PackageNotFoundError:
            libs[name] = "kurulu değil"
    return {"arac": TOOL_NAME, "surum": __version__, "kaynak_kodu_sha256": agg.hexdigest(),
            "kaynak_dosyalari": files, "kutuphaneler": libs}


def copy_evidence(src: str, dest: str, log: CustodyLog, role: str) -> dict:
    """Kaynağı oku-yaz yapmadan kopyalar; kaynak ve kopya hash'lerini karşılaştırır."""
    src_hash = hash_file(src)
    shutil.copy2(src, dest)
    dst_hash = hash_file(dest)
    ok = src_hash == dst_hash
    log.log(
        "Delil kopyalandı",
        rol=role,
        kaynak=src,
        hedef=dest,
        sha256=dst_hash["sha256"],
        kopya_dogrulama="BAŞARILI" if ok else "BAŞARISIZ",
    )
    if not ok:
        raise RuntimeError(f"Kopya doğrulaması başarısız: {src}")
    return dst_hash


def evidence_record(path: str, role: str, hashes: dict | None = None, **meta) -> dict:
    hashes = hashes or hash_file(path)
    rec = {
        "ad": os.path.basename(path),
        "rol": role,
        "yol": path,
        "boyut": os.path.getsize(path),
        **hashes,
    }
    rec.update(meta)
    return rec
