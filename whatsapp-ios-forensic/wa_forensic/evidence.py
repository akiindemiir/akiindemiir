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


class CustodyLog:
    """Her işlemi UTC zaman damgasıyla hem dosyaya hem belleğe yazar."""

    def __init__(self, path: str | None = None, echo=print):
        self.path = path
        self.entries: list[dict] = []
        self.echo = echo

    def log(self, action: str, **details):
        entry = {"zaman_utc": utc_iso(), "islem": action}
        entry.update(details)
        self.entries.append(entry)
        if self.path:
            with open(self.path, "a", encoding="utf-8") as fh:
                fh.write(json.dumps(entry, ensure_ascii=False, default=str) + "\n")
        if self.echo:
            extra = ", ".join(f"{k}={v}" for k, v in details.items() if k != "hash")
            self.echo(f"[{entry['zaman_utc']}] {action}" + (f" ({extra})" if extra else ""))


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
