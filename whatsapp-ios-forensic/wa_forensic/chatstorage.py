"""WhatsApp iOS ChatStorage.sqlite (Core Data) şemasının yorumlanması.

Önemli tablolar:
  ZWACHATSESSION      sohbetler (birebir, grup, yayın, durum)
  ZWAMESSAGE          mesajlar (ZMESSAGEDATE: Apple/Cocoa zaman damgası, 2001-01-01 UTC)
  ZWAGROUPMEMBER      grup üyeleri
  ZWAMEDIAITEM        medya, konum, kişi kartı ve belge bilgileri
  ZWAPROFILEPUSHNAME  kişilerin WhatsApp'ta kendilerine verdiği adlar
"""

from __future__ import annotations

import datetime as _dt
import hashlib
import json
import pathlib
import sqlite3
from dataclasses import dataclass

from .sqlite_carver import Recovered, TableSchema, schema_from_sqlite

COCOA_EPOCH = 978307200
UTC = _dt.timezone.utc

MESSAGE_TYPES = {
    0: "Metin",
    1: "Fotoğraf",
    2: "Video",
    3: "Ses kaydı",
    4: "Kişi kartı (vCard)",
    5: "Konum",
    6: "Grup/sistem olayı",
    7: "Bağlantı",
    8: "Belge",
    11: "GIF",
    14: "Silinmiş mesaj (yer tutucu)",
    15: "Çıkartma",
}

SESSION_TYPES = {0: "Birebir", 1: "Grup", 2: "Yayın listesi", 3: "Durum"}

# Kurtarılan kaydın sınıflandırma etiketleri
DELETED = "SİLİNMİŞ – KURTARILDI"
PREVIOUS = "ÖNCEKİ SÜRÜM (düzenlenmiş)"
REVOKED = "HERKESTEN SİLİNEN MESAJIN ASIL İÇERİĞİ"
OLDER_DELETED = "ÖNCEKİ YEDEKTE VAR – CİHAZDAN SİLİNMİŞ"


def cocoa_to_dt(v) -> _dt.datetime | None:
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    if f <= 0 or f > 3.0e9:
        return None
    try:
        return _dt.datetime.fromtimestamp(f + COCOA_EPOCH, tz=UTC)
    except (OverflowError, OSError, ValueError):
        return None


def _message_validator(row: dict) -> bool:
    d = row.get("ZMESSAGEDATE")
    if d is None or not (2.0e8 < float(d) < 1.6e9):  # ~2007 – ~2051
        return False
    return any(row.get(k) is not None for k in ("ZTEXT", "ZFROMJID", "ZTOJID", "ZSTANZAID", "ZCHATSESSION"))


def _session_validator(row: dict) -> bool:
    return bool(row.get("ZCONTACTJID")) and "@" in str(row.get("ZCONTACTJID"))


class ChatStorage:
    def __init__(self, path: str):
        uri = pathlib.Path(path).resolve().as_uri()
        self.conn = sqlite3.connect(uri, uri=True)
        self.conn.row_factory = sqlite3.Row
        self.tables = {r[0] for r in self.conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if "ZWAMESSAGE" not in self.tables:
            raise ValueError("Bu dosya bir WhatsApp iOS ChatStorage.sqlite veritabanı gibi görünmüyor "
                             "(ZWAMESSAGE tablosu yok).")
        self.entities = {}
        if "Z_PRIMARYKEY" in self.tables:
            for r in self.conn.execute("SELECT Z_ENT, Z_NAME FROM Z_PRIMARYKEY"):
                self.entities["Z" + str(r[1]).upper()] = r[0]

    def close(self):
        self.conn.close()

    def integrity(self) -> str:
        try:
            return str(self.conn.execute("PRAGMA integrity_check").fetchone()[0])
        except sqlite3.DatabaseError as exc:
            return f"hata: {exc}"

    def schemas(self) -> list[TableSchema]:
        out = [schema_from_sqlite(self.conn, "ZWAMESSAGE", self.entities.get("ZWAMESSAGE"), _message_validator)]
        if "ZWACHATSESSION" in self.tables:
            out.append(schema_from_sqlite(self.conn, "ZWACHATSESSION", self.entities.get("ZWACHATSESSION"),
                                          _session_validator))
        return out

    def _rows(self, table: str) -> list[dict]:
        if table not in self.tables:
            return []
        return [dict(r) for r in self.conn.execute(f'SELECT * FROM "{table}"')]

    def load(self) -> dict:
        data = {
            "sessions": {r["Z_PK"]: r for r in self._rows("ZWACHATSESSION")},
            "members": {r["Z_PK"]: r for r in self._rows("ZWAGROUPMEMBER")},
            "pushnames": {},
            "media": {},
            "messages": self._rows("ZWAMESSAGE"),
        }
        for r in self._rows("ZWAPROFILEPUSHNAME"):
            if r.get("ZJID"):
                data["pushnames"][r["ZJID"]] = r.get("ZPUSHNAME")
        for r in self._rows("ZWAMEDIAITEM"):
            if r.get("ZMESSAGE") is not None:
                data["media"][r["ZMESSAGE"]] = r
        return data


# --------------------------------------------------------------------------- #
# Normalleştirme
# --------------------------------------------------------------------------- #

def _txt(v):
    if v is None:
        return None
    if isinstance(v, bytes):
        try:
            return v.decode("utf-8")
        except UnicodeDecodeError:
            return None
    return str(v)


def _person(jid, data, fallback=None):
    if not jid:
        return fallback or "Bilinmiyor"
    name = _txt(data["pushnames"].get(jid)) or fallback
    number = str(jid).split("@")[0]
    return f"{name} (+{number})" if name and number.isdigit() else (name or str(jid))


def session_label(s: dict) -> str:
    jid = _txt(s.get("ZCONTACTJID")) or ""
    name = _txt(s.get("ZPARTNERNAME")) or ""
    if jid == "status@broadcast":
        return "Durum (Status) güncellemeleri"
    if name and jid and jid.split("@")[0].isdigit():
        return f"{name} (+{jid.split('@')[0]})"
    return name or jid or "Adsız sohbet"


def session_type_label(s: dict) -> str:
    jid = _txt(s.get("ZCONTACTJID")) or ""
    if jid == "status@broadcast":
        return "Durum"
    if jid.endswith("@g.us"):
        return "Grup"
    return SESSION_TYPES.get(s.get("ZSESSIONTYPE"), f"Tür {s.get('ZSESSIONTYPE')}")


def describe_content(m: dict, media: dict | None) -> str:
    text = _txt(m.get("ZTEXT"))
    mtype = m.get("ZMESSAGETYPE")
    parts = []
    if mtype == 14:
        return "[Bu mesaj silindi – cihazdaki yer tutucu kayıt]"
    if mtype == 6:
        parts.append(f"[Grup/sistem olayı, kod {m.get('ZGROUPEVENTTYPE')}]")
    elif mtype not in (0, 7, None):
        parts.append(f"[{MESSAGE_TYPES.get(mtype, f'Tür {mtype}')}]")
    if media:
        if mtype == 5 and media.get("ZLATITUDE") is not None:
            parts.append(f"Konum: {media.get('ZLATITUDE'):.6f}, {media.get('ZLONGITUDE'):.6f}")
        for key, label in (("ZVCARDNAME", "Kişi"), ("ZTITLE", "Başlık/açıklama"),
                           ("ZMEDIALOCALPATH", "Dosya"), ("ZMEDIAURL", "URL")):
            v = _txt(media.get(key))
            if v and not (key == "ZMEDIAURL" and media.get("ZMEDIALOCALPATH")):
                parts.append(f"{label}: {v}")
        if media.get("ZFILESIZE"):
            parts.append(f"Boyut: {media.get('ZFILESIZE')} bayt")
        if media.get("ZMOVIEDURATION"):
            parts.append(f"Süre: {media.get('ZMOVIEDURATION')} sn")
    if text:
        parts.append(text)
    return "\n".join(parts) if parts else "[içerik yok]"


def normalize_message(m: dict, data: dict, chat: dict | None) -> dict:
    pk = m.get("Z_PK")
    media = data["media"].get(pk) if pk is not None else None
    from_me = m.get("ZISFROMME") == 1
    if from_me:
        sender = "Cihaz sahibi (ben)"
    else:
        member = data["members"].get(m.get("ZGROUPMEMBER")) if m.get("ZGROUPMEMBER") else None
        if member:
            fallback = _txt(member.get("ZCONTACTNAME")) or _txt(member.get("ZFIRSTNAME"))
            sender = _person(_txt(member.get("ZMEMBERJID")), data, fallback)
        else:
            jid = _txt(m.get("ZFROMJID"))
            fallback = None
            if chat and jid and jid == _txt(chat.get("ZCONTACTJID")):
                fallback = _txt(chat.get("ZPARTNERNAME"))
            fallback = fallback or _txt(m.get("ZPUSHNAME"))
            sender = _person(jid, data, fallback)
    dt = cocoa_to_dt(m.get("ZMESSAGEDATE"))
    mtype = m.get("ZMESSAGETYPE")
    return {
        "pk": pk,
        "chat_pk": m.get("ZCHATSESSION"),
        "date": dt,
        "raw_date": m.get("ZMESSAGEDATE"),
        "sent_date": cocoa_to_dt(m.get("ZSENTDATE")),
        "from_me": from_me,
        "sender": sender,
        "type": mtype,
        "type_label": MESSAGE_TYPES.get(mtype, f"Tür {mtype}"),
        "content": m.get("_content") or describe_content(m, media),
        "text": _txt(m.get("ZTEXT")),
        "starred": m.get("ZSTARRED") == 1,
        "status": m.get("ZMESSAGESTATUS"),
        "stanza_id": _txt(m.get("ZSTANZAID")),
        "from_jid": _txt(m.get("ZFROMJID")),
        "to_jid": _txt(m.get("ZTOJID")),
        "sort": m.get("ZSORT") or 0,
        "recovered": False,
        "recovery_label": None,
        "recovery_source": None,
        "recovery_hash": None,
        "truncated": False,
    }


# --------------------------------------------------------------------------- #
# Canlı + kurtarılmış verinin birleştirilmesi
# --------------------------------------------------------------------------- #

def classify_recovered(records: list[Recovered], data: dict) -> tuple[list[tuple[dict, str, Recovered]], dict]:
    """Kurtarılan ham kayıtları canlı veriyle karşılaştırıp sınıflandırır.

    Dönen liste: (ham_değerler, etiket, Recovered). Ayrıca silinmiş sohbet adları.
    """
    live_by_pk = {m["Z_PK"]: m for m in data["messages"]}
    live_by_stanza = {}
    for m in data["messages"]:
        sid = _txt(m.get("ZSTANZAID"))
        if sid:
            live_by_stanza.setdefault(sid, []).append(m)

    deleted_sessions = {}
    live_jids = {_txt(s.get("ZCONTACTJID")) for s in data["sessions"].values()}
    sess_recs = [r for r in records if r.table == "ZWACHATSESSION"]
    for r in sorted(sess_recs, key=lambda r: r.rowid is None):  # önce satır kimliği bilinenler
        jid = _txt(r.values.get("ZCONTACTJID"))
        known = {_txt(v.get("ZCONTACTJID")) for v in deleted_sessions.values()}
        if r.rowid is not None and r.rowid not in data["sessions"]:
            deleted_sessions.setdefault(r.rowid, r.values)
        elif r.rowid is None and jid not in live_jids and jid not in known:
            deleted_sessions.setdefault(("oyma", jid), r.values)

    out, seen = [], set()
    for r in records:
        if r.table != "ZWAMESSAGE":
            continue
        v = dict(r.values)
        if r.rowid is not None:
            v["Z_PK"] = r.rowid
        text = _txt(v.get("ZTEXT"))
        sid = _txt(v.get("ZSTANZAID"))
        live = None
        if r.rowid is not None:
            live = live_by_pk.get(r.rowid)
        elif sid and sid in live_by_stanza:
            cands = live_by_stanza[sid]
            live = next((c for c in cands if c.get("ZMESSAGEDATE") == v.get("ZMESSAGEDATE")), cands[0])
        if live is not None:
            if text is None or text == _txt(live.get("ZTEXT")):
                continue  # canlı kaydın aynısı
            label = REVOKED if live.get("ZMESSAGETYPE") == 14 else PREVIOUS
            v["Z_PK"] = live.get("Z_PK")
        else:
            label = DELETED
        key = (v.get("Z_PK") if r.rowid is not None else None, sid, text, v.get("ZMESSAGEDATE"), label)
        loose = (sid, text, v.get("ZMESSAGEDATE"), label)
        if key in seen or loose in seen:
            continue
        seen.add(key)
        seen.add(loose)
        out.append((v, label, r))
    return out, deleted_sessions


def build_chats(data: dict, recovered: list[tuple[dict, str, Recovered]], deleted_sessions: dict,
                chat_filter: str | None = None, date_from=None, date_to=None) -> list[dict]:
    chats: dict = {}

    def chat_entry(pk):
        if pk in chats:
            return chats[pk]
        s = data["sessions"].get(pk)
        if s:
            entry = {"pk": pk, "name": session_label(s), "jid": _txt(s.get("ZCONTACTJID")),
                     "type": session_type_label(s), "deleted": False, "archived": s.get("ZARCHIVED") == 1}
        elif pk in deleted_sessions:
            ds = deleted_sessions[pk]
            entry = {"pk": pk, "name": "SİLİNMİŞ SOHBET: " + session_label(ds), "jid": _txt(ds.get("ZCONTACTJID")),
                     "type": session_type_label(ds), "deleted": True, "archived": False}
        elif pk is None:
            entry = {"pk": None, "name": "Sohbeti belirlenemeyen kurtarılmış kayıtlar", "jid": "",
                     "type": "-", "deleted": True, "archived": False}
        else:
            entry = {"pk": pk, "name": f"Bilinmeyen/silinmiş sohbet (#{pk})", "jid": "", "type": "-",
                     "deleted": True, "archived": False}
        entry["messages"] = []
        chats[pk] = entry
        return entry

    for m in data["messages"]:
        chat = chat_entry(m.get("ZCHATSESSION"))
        chat["messages"].append(normalize_message(m, data, data["sessions"].get(m.get("ZCHATSESSION"))))

    for v, label, r in recovered:
        chat_pk = v.get("ZCHATSESSION")
        chat = chat_entry(chat_pk)
        sess = data["sessions"].get(chat_pk) or deleted_sessions.get(chat_pk)
        nm = normalize_message(v, data, sess)
        nm.update({"recovered": True, "recovery_label": label, "recovery_source": r.location(),
                   "recovery_hash": r.raw_sha256, "truncated": r.truncated})
        chat["messages"].append(nm)

    result = []
    for c in chats.values():
        msgs = c["messages"]
        if date_from:
            msgs = [m for m in msgs if m["date"] and m["date"] >= date_from]
        if date_to:
            msgs = [m for m in msgs if m["date"] and m["date"] <= date_to]
        if chat_filter and chat_filter.lower() not in (c["name"] or "").lower() \
                and chat_filter.lower() not in (c["jid"] or "").lower():
            continue
        if not msgs:
            continue
        epoch = _dt.datetime(1970, 1, 1, tzinfo=UTC)
        msgs.sort(key=lambda m: (m["date"] or epoch, m["sort"], 1 if m["recovered"] else 0))
        c["messages"] = msgs
        c["recovered_count"] = sum(1 for m in msgs if m["recovered"])
        c["last_date"] = max((m["date"] for m in msgs if m["date"]), default=None)
        result.append(c)
    epoch = _dt.datetime(1970, 1, 1, tzinfo=UTC)
    result.sort(key=lambda c: (c["recovered_count"] == 0, -(c["last_date"] or epoch).timestamp()))
    return result


# --------------------------------------------------------------------------- #
# Önceki yedeklerle karşılaştırma
# --------------------------------------------------------------------------- #

@dataclass
class OlderSource:
    """Önceki bir yedekten gelen kaydın kaynağı (Recovered ile aynı arayüz)."""
    backup_label: str
    pk: int | None
    raw_sha256: str
    truncated: bool = False

    def location(self) -> str:
        return f"{self.backup_label}, o yedekteki Z_PK {self.pk}"


def _row_hash(row: dict) -> str:
    def conv(v):
        return v.hex() if isinstance(v, bytes) else v
    canon = json.dumps({k: conv(v) for k, v in sorted(row.items())}, ensure_ascii=False, default=str)
    return hashlib.sha256(canon.encode("utf-8")).hexdigest()


def compare_with_older(current: dict, older: dict, backup_label: str):
    """Önceki yedekteki mesajları güncel canlı veriyle karşılaştırır.

    Güncel veritabanında karşılığı olmayan mesajlar "önceki yedekte var – cihazdan silinmiş", metni değişmiş
    olanlar "önceki sürüm", güncelde 'bu mesaj silindi' yer tutucusu olanlar "herkesten silinen mesajın asıl
    içeriği" olarak döner. Önceki yedek farklı bir WhatsApp kurulumuna ait olabileceğinden sohbetler Z_PK ile
    değil, sohbet kimliği (JID) ile eşleştirilir.

    Dönüş: ([(değerler, etiket, OlderSource)], {sohbet_anahtarı: sohbet satırı})
    """
    by_stanza, by_key = {}, {}
    for m in current["messages"]:
        sid = _txt(m.get("ZSTANZAID"))
        if sid:
            by_stanza.setdefault(sid, []).append(m)
        by_key[(m.get("ZMESSAGEDATE"), _txt(m.get("ZTEXT")))] = m
    cur_by_jid = {}
    for pk, s in current["sessions"].items():
        jid = _txt(s.get("ZCONTACTJID"))
        if jid:
            cur_by_jid.setdefault(jid, pk)

    out, sessions = [], {}
    for m in older["messages"]:
        sid = _txt(m.get("ZSTANZAID"))
        text = _txt(m.get("ZTEXT"))
        live = None
        if sid and sid in by_stanza:
            cands = by_stanza[sid]
            live = next((c for c in cands if c.get("ZMESSAGEDATE") == m.get("ZMESSAGEDATE")), cands[0])
        elif not sid:
            live = by_key.get((m.get("ZMESSAGEDATE"), text))
        if live is not None:
            if text is None or text == _txt(live.get("ZTEXT")):
                continue
            label = REVOKED if live.get("ZMESSAGETYPE") == 14 else PREVIOUS
        else:
            label = OLDER_DELETED

        v = dict(m)
        old_session = older["sessions"].get(m.get("ZCHATSESSION"))
        jid = _txt(old_session.get("ZCONTACTJID")) if old_session else None
        if live is not None:
            v["ZCHATSESSION"] = live.get("ZCHATSESSION")
        elif jid and jid in cur_by_jid:
            v["ZCHATSESSION"] = cur_by_jid[jid]
        elif jid:
            key = ("onceki", jid)
            sessions.setdefault(key, old_session)
            v["ZCHATSESSION"] = key
        else:
            v["ZCHATSESSION"] = None
        member = older["members"].get(m.get("ZGROUPMEMBER")) if m.get("ZGROUPMEMBER") else None
        if member:
            mjid = _txt(member.get("ZMEMBERJID"))
            v["ZFROMJID"] = mjid
            v["ZPUSHNAME"] = (_txt(member.get("ZCONTACTNAME")) or _txt(member.get("ZFIRSTNAME"))
                              or _txt(older["pushnames"].get(mjid)))
        elif v.get("ZFROMJID") and not _txt(v.get("ZPUSHNAME")):
            v["ZPUSHNAME"] = _txt(older["pushnames"].get(v["ZFROMJID"]))
        v["ZGROUPMEMBER"] = None
        v["_content"] = describe_content(m, older["media"].get(m.get("Z_PK")))
        v["Z_PK"] = live.get("Z_PK") if live is not None else None
        out.append((v, label, OlderSource(backup_label, m.get("Z_PK"), _row_hash(m))))
    return out, sessions


def merge_recovered(older_items: list, carved_items: list) -> list:
    """Önceki yedek sonuçlarıyla oyma sonuçlarını birleştirir; aynı mesaj iki kez raporlanmaz.

    Önceki yedekten gelen kayıt eksiksiz olduğundan önceliklidir.
    """
    seen, out = set(), []
    for v, label, src in older_items + carved_items:
        key = (_txt(v.get("ZSTANZAID")), _txt(v.get("ZTEXT")), v.get("ZMESSAGEDATE"))
        loose = (_txt(v.get("ZSTANZAID")), _txt(v.get("ZTEXT")))
        if key in seen or (loose[0] and loose in seen):
            continue
        seen.add(key)
        if loose[0]:
            seen.add(loose)
        out.append((v, label, src))
    return out


def unify_sessions(older_items: list, older_sessions: dict, deleted_sessions: dict) -> None:
    """Oyma ile bulunan silinmiş sohbetlerle önceki yedekteki sohbetleri aynı başlık altında toplar."""
    carved_by_jid = {}
    for key, row in deleted_sessions.items():
        jid = _txt(row.get("ZCONTACTJID"))
        if jid:
            carved_by_jid.setdefault(jid, key)
    for v, _label, _src in older_items:
        key = v.get("ZCHATSESSION")
        if isinstance(key, tuple) and key[1] in carved_by_jid:
            v["ZCHATSESSION"] = carved_by_jid[key[1]]
    for key, row in older_sessions.items():
        if key[1] not in carved_by_jid:
            deleted_sessions.setdefault(key, row)
