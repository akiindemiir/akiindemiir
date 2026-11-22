"""Ham SQLite sayfa çözümleyici ve silinmiş kayıt kurtarıcı (carver).

SQLite motoru kullanılmadan, dosya baytları doğrudan okunur. Böylece:

* Delil dosyası hiçbir şekilde değiştirilmez (salt-okunur mmap).
* WAL dosyasındaki eski / işlenmemiş / önceki nesil çerçeveler okunabilir.
* Serbest (freelist) sayfalardaki ve sayfa içi ayrılmamış alanlardaki
  (freeblock + boşluk) silinmiş kayıt kalıntıları şema bilgisiyle doğrulanarak
  geri kazanılır.

Kurtarma yöntemleri:
  1. Sağlam hücre (intact cell): Silinmiş ama sayfası henüz yeniden yazılmamış
     kayıtlar; satır kimliği (rowid) de kurtarılır.
  2. Oyma (carving): Hücre başlığı ezilmiş kalıntılarda, kayıt başlığındaki
     seri tür dizisi tablo şemasıyla eşleştirilerek kayıt yeniden kurulur.
"""

from __future__ import annotations

import hashlib
import mmap
import os
import re
import struct
from dataclasses import dataclass, field
from typing import Callable

WAL_MAGIC = (0x377F0682, 0x377F0683)


# --------------------------------------------------------------------------- #
# Temel kodlama yardımcıları
# --------------------------------------------------------------------------- #

def read_varint(buf, pos: int, end: int | None = None) -> tuple[int, int]:
    if end is None:
        end = len(buf)
    value = 0
    for i in range(9):
        if pos + i >= end:
            raise IndexError("varint taşması")
        b = buf[pos + i]
        if i == 8:
            return (value << 8) | b, 9
        value = (value << 7) | (b & 0x7F)
        if b < 0x80:
            return value, i + 1
    raise IndexError("varint")  # pragma: no cover


_FIXED = (0, 1, 2, 3, 4, 6, 8, 8, 0, 0, -1, -1)


def serial_size(t: int) -> int:
    if t < 12:
        return _FIXED[t]
    return (t - 12) // 2 if t % 2 == 0 else (t - 13) // 2


def decode_value(t: int, raw: bytes, encoding: str, strict: bool):
    if t == 0:
        return None
    if 1 <= t <= 6:
        return int.from_bytes(raw, "big", signed=True)
    if t == 7:
        return struct.unpack(">d", raw)[0]
    if t == 8:
        return 0
    if t == 9:
        return 1
    if t >= 12 and t % 2 == 0:
        return bytes(raw)
    return bytes(raw).decode(encoding, errors="strict" if strict else "replace")


def local_payload_size(p: int, usable: int) -> int:
    x = usable - 35
    if p <= x:
        return p
    m = ((usable - 12) * 32 // 255) - 23
    k = m + ((p - m) % (usable - 4))
    return k if k <= x else m


# --------------------------------------------------------------------------- #
# Şema
# --------------------------------------------------------------------------- #

def type_class(decl: str | None) -> str:
    d = (decl or "").upper()
    if "INT" in d:
        return "int"
    if any(x in d for x in ("CHAR", "CLOB", "TEXT")):
        return "text"
    if "BLOB" in d:
        return "blob"
    if any(x in d for x in ("REAL", "FLOA", "DOUB", "TIMESTAMP", "DATE")):
        return "real"
    return "any" if not d else "num"


def type_ok(cls: str, t: int, is_rowid_alias: bool) -> bool:
    if is_rowid_alias:
        return t == 0
    if t in (10, 11):
        return False
    if t == 0:
        return True
    if cls == "int":
        return 1 <= t <= 6 or t in (8, 9)
    if cls in ("real", "num"):
        return 1 <= t <= 9
    if cls == "text":
        return t >= 13 and t % 2 == 1
    if cls == "blob":
        return t >= 12
    return True


@dataclass
class TableSchema:
    name: str
    columns: list[tuple[str, str]]          # (sütun adı, tür sınıfı)
    rowid_alias: int | None = None          # INTEGER PRIMARY KEY sütun indeksi
    entity: int | None = None               # Core Data Z_ENT değeri
    validator: Callable[[dict], bool] | None = None
    min_cols: int = 0

    def __post_init__(self):
        if not self.min_cols:
            self.min_cols = max(3, len(self.columns) - 6)
        self.names = [c[0] for c in self.columns]
        self.ent_index = self.names.index("Z_ENT") if "Z_ENT" in self.names else None


def schema_from_sqlite(conn, table: str, entity: int | None = None, validator=None) -> TableSchema:
    cols = []
    rowid_alias = None
    pk_cols = []
    for cid, name, decl, _nn, _df, pk in conn.execute(f'PRAGMA table_info("{table}")'):
        cols.append((name, type_class(decl)))
        if pk:
            pk_cols.append((cid, (decl or "").upper()))
    if len(pk_cols) == 1 and pk_cols[0][1] == "INTEGER":
        rowid_alias = pk_cols[0][0]
    return TableSchema(table, cols, rowid_alias, entity, validator)


# --------------------------------------------------------------------------- #
# Kayıt ayrıştırma ve şema eşleştirme
# --------------------------------------------------------------------------- #

def _validate(schema: TableSchema, types: list[int], values: list) -> bool:
    n = len(schema.columns)
    if not (schema.min_cols <= len(types) <= n):
        return False
    for i, t in enumerate(types):
        if not type_ok(schema.columns[i][1], t, i == schema.rowid_alias):
            return False
    if schema.entity is not None and schema.ent_index is not None and schema.ent_index < len(values):
        if values[schema.ent_index] != schema.entity:
            return False
    if schema.validator:
        row = dict(zip(schema.names, values + [None] * (n - len(values))))
        try:
            return bool(schema.validator(row))
        except Exception:
            return False
    return True


def parse_record(payload: bytes, encoding: str):
    hl, n = read_varint(payload, 0)
    if hl < n or hl > len(payload):
        raise ValueError("başlık uzunluğu geçersiz")
    types = []
    pos = n
    while pos < hl:
        t, l = read_varint(payload, pos, hl)
        types.append(t)
        pos += l
    values = []
    truncated = False
    for t in types:
        sz = serial_size(t)
        if sz < 0:
            raise ValueError("ayrılmış seri tür")
        if pos + sz > len(payload):
            truncated = True
            if t >= 13 and t % 2 == 1 and pos < len(payload):
                values.append(bytes(payload[pos:]).decode(encoding, errors="replace"))
            else:
                values.append(None)
            pos = len(payload)
            continue
        values.append(decode_value(t, payload[pos:pos + sz], encoding, strict=False))
        pos += sz
    return types, values, truncated


@dataclass
class Recovered:
    table: str
    values: dict
    rowid: int | None
    method: str            # "sağlam hücre" | "oyma"
    source: str            # db | db-freelist | wal-committed | wal-uncommitted | wal-stale
    page: int
    offset: int
    frame: int | None = None
    truncated: bool = False
    raw_sha256: str = ""

    def location(self) -> str:
        src = {
            "db": "Ana veritabanı",
            "db-freelist": "Ana veritabanı serbest (freelist) sayfası",
            "db-tail": "Ana veritabanı dosya sonu (sayfa sayısı dışı)",
            "wal-committed": "WAL (işlenmiş çerçeve)",
            "wal-uncommitted": "WAL (işlenmemiş/commit edilmemiş çerçeve)",
            "wal-stale": "WAL (önceki nesil/geçersiz tuzlu çerçeve)",
        }.get(self.source, self.source)
        frame = f", çerçeve #{self.frame}" if self.frame is not None else ""
        return f"{src}{frame}, sayfa {self.page}, ofset 0x{self.offset:X}, yöntem: {self.method}"


# --------------------------------------------------------------------------- #
# Veritabanı ve WAL görüntüleri
# --------------------------------------------------------------------------- #

class SQLiteImage:
    def __init__(self, path: str):
        self.path = path
        self._fh = open(path, "rb")
        size = os.path.getsize(path)
        self.buf = mmap.mmap(self._fh.fileno(), 0, access=mmap.ACCESS_READ) if size else b""
        hdr = bytes(self.buf[:100])
        if hdr[:16] != b"SQLite format 3\x00":
            raise ValueError("Geçerli bir SQLite dosyası değil")
        ps = struct.unpack_from(">H", hdr, 16)[0]
        self.page_size = 65536 if ps == 1 else ps
        self.usable = self.page_size - hdr[20]
        self.header_page_count = struct.unpack_from(">I", hdr, 28)[0]
        self.file_page_count = size // self.page_size
        self.freelist_trunk = struct.unpack_from(">I", hdr, 32)[0]
        self.freelist_count = struct.unpack_from(">I", hdr, 36)[0]
        enc = struct.unpack_from(">I", hdr, 56)[0]
        self.encoding = {1: "utf-8", 2: "utf-16-le", 3: "utf-16-be"}.get(enc, "utf-8")

    def close(self):
        if isinstance(self.buf, mmap.mmap):
            self.buf.close()
        self._fh.close()

    def page(self, n: int) -> bytes:
        o = (n - 1) * self.page_size
        return bytes(self.buf[o:o + self.page_size])

    def freelist(self) -> tuple[list[int], list[int]]:
        trunks, leaves, seen = [], [], set()
        pg = self.freelist_trunk
        while pg and pg not in seen and 1 <= pg <= self.file_page_count:
            seen.add(pg)
            trunks.append(pg)
            data = self.page(pg)
            nxt, count = struct.unpack_from(">II", data, 0)
            count = min(count, (self.usable - 8) // 4)
            for i in range(count):
                lp = struct.unpack_from(">I", data, 8 + 4 * i)[0]
                if 1 <= lp <= self.file_page_count:
                    leaves.append(lp)
            pg = nxt
        return trunks, leaves


@dataclass
class WalFrame:
    index: int
    pgno: int
    commit: int
    state: str
    data: bytes


class WALImage:
    def __init__(self, path: str, page_size_hint: int):
        self.path = path
        self.frames: list[WalFrame] = []
        self.valid_header = False
        with open(path, "rb") as fh:
            data = fh.read()
        if len(data) < 32:
            return
        magic, _ver, ps, _ckpt, salt1, salt2 = struct.unpack_from(">6I", data, 0)
        self.valid_header = magic in WAL_MAGIC
        ps = ps if self.valid_header and ps else page_size_hint
        self.page_size = ps
        raw = []
        off, idx = 32, 0
        while off + 24 + ps <= len(data):
            pgno, commit, s1, s2 = struct.unpack_from(">4I", data, off)
            raw.append((idx, pgno, commit, (s1, s2) == (salt1, salt2), data[off + 24:off + 24 + ps]))
            off += 24 + ps
            idx += 1
        last_commit = max((i for i, _p, c, ok, _d in raw if ok and c), default=-1)
        for i, pgno, commit, ok, d in raw:
            if ok and i <= last_commit:
                state = "wal-committed"
            elif ok:
                state = "wal-uncommitted"
            else:
                state = "wal-stale"
            self.frames.append(WalFrame(i, pgno, commit, state, d))


# --------------------------------------------------------------------------- #
# Oyucu (carver)
# --------------------------------------------------------------------------- #

@dataclass
class _PageInfo:
    ptype: int
    ptrs: tuple
    ptr_end: int
    cstart: int
    freeblocks: list = field(default_factory=list)


def parse_btree_header(page: bytes, hdr_off: int) -> _PageInfo | None:
    if hdr_off + 8 > len(page):
        return None
    ptype = page[hdr_off]
    if ptype not in (2, 5, 10, 13):
        return None
    first_fb, ncells, cstart, _frag = struct.unpack_from(">HHHB", page, hdr_off + 1)
    hsize = 8 if ptype in (10, 13) else 12
    if cstart == 0:
        cstart = 65536
    ptr_end = hdr_off + hsize + 2 * ncells
    if ptr_end > len(page) or cstart > len(page) or cstart < ptr_end:
        return None
    ptrs = struct.unpack_from(f">{ncells}H", page, hdr_off + hsize)
    fbs, seen, fb = [], set(), first_fb
    while fb and fb not in seen and fb + 4 <= len(page):
        seen.add(fb)
        nxt, size = struct.unpack_from(">HH", page, fb)
        if size < 4 or fb + size > len(page):
            break
        fbs.append((fb, size))
        fb = nxt
    return _PageInfo(ptype, ptrs, ptr_end, cstart, fbs)


class Carver:
    def __init__(self, db_path: str, wal_path: str | None, schemas: list[TableSchema], log=None):
        self.img = SQLiteImage(db_path)
        self.wal = WALImage(wal_path, self.img.page_size) if wal_path and os.path.exists(wal_path) else None
        self.schemas = schemas
        self.log = log
        self.results: list[Recovered] = []
        self.stats = {"sayfa": 0, "wal_cerceve": 0, "serbest_sayfa": 0, "saglam_hucre": 0, "oyma": 0}
        # Hızlı ön filtre: kayıt başlığı Z_PK (NULL=0x00) ve Z_ENT (küçük tamsayı) ile başlar.
        self._prefilter = re.compile(rb"(?=\x00[\x01\x08\x09])")

    def close(self):
        self.img.close()

    # ---- yardımcılar ----
    def _overflow(self, first: int, need: int) -> bytes:
        out = bytearray()
        pg, seen = first, set()
        while pg and len(out) < need and pg not in seen and 1 <= pg <= self.img.file_page_count:
            seen.add(pg)
            data = self.img.page(pg)
            nxt = struct.unpack_from(">I", data, 0)[0]
            out += data[4:self.img.usable]
            pg = nxt
        return bytes(out[:need])

    def _emit(self, schema, types, values, rowid, method, source, page, offset, frame, truncated, raw):
        n = len(schema.columns)
        vals = values + [None] * (n - len(values))
        self.results.append(Recovered(
            table=schema.name,
            values=dict(zip(schema.names, vals)),
            rowid=rowid,
            method=method,
            source=source,
            page=page,
            offset=offset,
            frame=frame,
            truncated=truncated,
            raw_sha256=hashlib.sha256(raw).hexdigest(),
        ))
        self.stats["saglam_hucre" if method == "sağlam hücre" else "oyma"] += 1

    # ---- sağlam hücreler ----
    def _intact_cells(self, page, info, pgno, source, frame):
        enc = self.img.encoding
        for off in info.ptrs:
            try:
                p, n1 = read_varint(page, off)
                rowid, n2 = read_varint(page, off + n1)
                if rowid >= 1 << 63:
                    rowid -= 1 << 64
                start = off + n1 + n2
                local = local_payload_size(p, self.img.usable)
                if start + local > len(page):
                    continue
                payload = page[start:start + local]
                if local < p and start + local + 4 <= len(page):
                    first = struct.unpack_from(">I", page, start + local)[0]
                    payload += self._overflow(first, p - local)
                types, values, trunc = parse_record(payload, enc)
            except (IndexError, ValueError, struct.error):
                continue
            for schema in self.schemas:
                if _validate(schema, types, values):
                    self._emit(schema, types, values, rowid, "sağlam hücre", source, pgno, off, frame,
                               trunc, payload)
                    break

    # ---- oyma ----
    def _try_carve(self, buf, p, end, schema):
        n = len(schema.columns)
        types, ends, pos = [], [], p
        for i in range(n):
            if pos >= end:
                break
            try:
                t, l = read_varint(buf, pos, end)
            except IndexError:
                break
            if not type_ok(schema.columns[i][1], t, i == schema.rowid_alias):
                break
            types.append(t)
            pos += l
            ends.append(pos)
        k = len(types)
        if k < schema.min_cols:
            return None
        order = []
        for c in range(k, schema.min_cols - 1, -1):
            hdr = ends[c - 1] - p
            if p >= 1 and buf[p - 1] == hdr + 1:
                order.insert(0, c)
            elif p >= 2 and hdr + 2 >= 128 and buf[p - 2] & 0x80:
                try:
                    v, l = read_varint(buf, p - 2, p)
                    if l == 2 and v == hdr + 2:
                        order.insert(0, c)
                        continue
                except IndexError:
                    pass
                order.append(c)
            else:
                order.append(c)
        enc = self.img.encoding
        for c in order:
            ts = types[:c]
            data_start = ends[c - 1]
            vals, dpos, truncated, ok = [], data_start, False, True
            for t in ts:
                sz = serial_size(t)
                if dpos + sz > end:
                    truncated = True
                    if t >= 13 and t % 2 == 1 and dpos < end:
                        vals.append(bytes(buf[dpos:end]).decode(enc, errors="replace"))
                    else:
                        vals.append(None)
                    dpos = end
                    continue
                try:
                    vals.append(decode_value(t, buf[dpos:dpos + sz], enc, strict=True))
                except UnicodeDecodeError:
                    ok = False
                    break
                dpos += sz
            if ok and _validate(schema, ts, vals):
                return ts, vals, dpos, truncated
        return None

    def _carve_region(self, buf, start, end, pgno, source, frame):
        if end - start < 8:
            return
        pos = start
        for m in self._prefilter.finditer(buf, start, end):
            p = m.start()
            if p < pos:
                continue
            for schema in self.schemas:
                res = self._try_carve(buf, p, end, schema)
                if res:
                    ts, vals, rec_end, trunc = res
                    self._emit(schema, ts, vals, None, "oyma", source, pgno, p, frame, trunc,
                               bytes(buf[p:rec_end]))
                    pos = max(rec_end, p + 1)
                    break

    # ---- sayfa tarama ----
    def _scan_page(self, page, pgno, source, frame, parse_cells, trunk=False):
        hdr_off = 100 if pgno == 1 else 0
        if trunk:
            count = struct.unpack_from(">I", page, 4)[0]
            start = min(8 + 4 * count, len(page))
            self._carve_region(page, start, len(page), pgno, source, frame)
            return
        info = parse_btree_header(page, hdr_off)
        if info is None:
            self._carve_region(page, hdr_off, len(page), pgno, source, frame)
            return
        if info.ptype == 13 and parse_cells:
            self._intact_cells(page, info, pgno, source, frame)
        self._carve_region(page, info.ptr_end, info.cstart, pgno, source, frame)
        for fb, size in info.freeblocks:
            self._carve_region(page, fb, fb + size, pgno, source, frame)

    def run(self) -> list[Recovered]:
        img = self.img
        wal_pages = {f.pgno for f in self.wal.frames} if self.wal else set()
        trunks, leaves = img.freelist()
        trunk_set, leaf_set = set(trunks), set(leaves)
        self.stats["serbest_sayfa"] = len(trunk_set) + len(leaf_set)
        for pgno in range(1, img.file_page_count + 1):
            page = img.page(pgno)
            if pgno in trunk_set:
                self._scan_page(page, pgno, "db-freelist", None, False, trunk=True)
            elif pgno in leaf_set:
                self._scan_page(page, pgno, "db-freelist", None, True)
            elif pgno > img.header_page_count:
                self._scan_page(page, pgno, "db-tail", None, True)
            else:
                # WAL'da yeni sürümü bulunan sayfaların ana DB'deki hali "eski sürüm"dür.
                self._scan_page(page, pgno, "db", None, pgno in wal_pages)
            self.stats["sayfa"] += 1
        if self.wal:
            for fr in self.wal.frames:
                self._scan_page(fr.data, fr.pgno, fr.state, fr.index, True)
                self.stats["wal_cerceve"] += 1
        return self.results
