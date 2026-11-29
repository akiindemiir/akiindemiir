"""Başvuru (referans) veri seti: sentetik WhatsApp ChatStorage.sqlite ve iOS yedekleri.

Yöntem doğrulamasında (python -m wa_forensic dogrulama) ve testlerde kullanılır. Doğru sonucu önceden bilinen
(ground truth) bu veri seti, aracın her sürümünde aynı şekilde üretilir.

Gerçek kişisel veri içermez. Üretilen senaryo:
  * 3 sohbet (birebir, grup, sonradan tamamen silinen birebir sohbet)
  * Checkpoint sonrası silinen mesajlar  -> ana DB'de freeblock/serbest alan
  * Checkpoint öncesi silinen mesajlar   -> WAL + ana DB eski sayfa sürümü
  * Düzenlenen mesaj                     -> önceki sürüm
  * Herkesten silinen mesaj (tür 14)     -> asıl içerik
  * Şifresiz ve şifreli (parola: Test1234!) iOS yedeği
"""

from __future__ import annotations

import hashlib
import os
import plistlib
import shutil
import sqlite3
import struct
import sys
import datetime as dt

from cryptography.hazmat.primitives import padding
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.primitives.keywrap import aes_key_wrap

DOMAIN = "AppDomainGroup-group.net.whatsapp.WhatsApp.shared"
PASSWORD = "Test1234!"
UDID = "00008150-001A2B3C4D5E6F70"

SCHEMA = """
CREATE TABLE Z_PRIMARYKEY (Z_ENT INTEGER PRIMARY KEY, Z_NAME VARCHAR, Z_SUPER INTEGER, Z_MAX INTEGER);
CREATE TABLE ZWACHATSESSION ( Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER, ZARCHIVED INTEGER,
 ZCONTACTABID INTEGER, ZFLAGS INTEGER, ZHIDDEN INTEGER, ZIDENTITYVERIFICATIONEPOCH INTEGER,
 ZIDENTITYVERIFICATIONSTATE INTEGER, ZMESSAGECOUNTER INTEGER, ZREMOVED INTEGER, ZSESSIONTYPE INTEGER,
 ZSPOTLIGHTSTATUS INTEGER, ZUNREADCOUNT INTEGER, ZGROUPINFO INTEGER, ZLASTMESSAGE INTEGER, ZPROPERTIES INTEGER,
 ZLASTMESSAGEDATE TIMESTAMP, ZLOCATIONSHARINGENDDATE TIMESTAMP, ZCONTACTIDENTIFIER VARCHAR, ZCONTACTJID VARCHAR,
 ZETAG VARCHAR, ZLASTMESSAGETEXT VARCHAR, ZPARTNERNAME VARCHAR, ZSAVEDINPUT VARCHAR );
CREATE TABLE ZWAMESSAGE ( Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER,
 ZCHILDMESSAGESDELIVEREDCOUNT INTEGER, ZCHILDMESSAGESPLAYEDCOUNT INTEGER, ZCHILDMESSAGESREADCOUNT INTEGER,
 ZDATAITEMVERSION INTEGER, ZDOCID INTEGER, ZENCRETRYCOUNT INTEGER, ZFILTEREDRECIPIENTCOUNT INTEGER, ZFLAGS INTEGER,
 ZGROUPEVENTTYPE INTEGER, ZISFROMME INTEGER, ZMESSAGEERRORSTATUS INTEGER, ZMESSAGESTATUS INTEGER,
 ZMESSAGETYPE INTEGER, ZSORT INTEGER, ZSPOTLIGHTSTATUS INTEGER, ZSTARRED INTEGER, ZCHATSESSION INTEGER,
 ZGROUPMEMBER INTEGER, ZLASTSESSION INTEGER, ZMEDIAITEM INTEGER, ZMESSAGEINFO INTEGER, ZPARENTMESSAGE INTEGER,
 ZMESSAGEDATE TIMESTAMP, ZSENTDATE TIMESTAMP, ZFROMJID VARCHAR, ZMEDIASECTIONID VARCHAR, ZPHASH VARCHAR,
 ZPUSHNAME VARCHAR, ZSTANZAID VARCHAR, ZTEXT VARCHAR, ZTOJID VARCHAR );
CREATE TABLE ZWAGROUPMEMBER ( Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER, ZCONTACTABID INTEGER,
 ZISACTIVE INTEGER, ZISADMIN INTEGER, ZSENDERKEYSENT INTEGER, ZCHATSESSION INTEGER, ZRECENTGROUPCHAT INTEGER,
 ZCONTACTIDENTIFIER VARCHAR, ZCONTACTNAME VARCHAR, ZFIRSTNAME VARCHAR, ZMEMBERJID VARCHAR );
CREATE TABLE ZWAMEDIAITEM ( Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER, ZCLOUDSTATUS INTEGER,
 ZFILESIZE INTEGER, ZMEDIAORIGIN INTEGER, ZMOVIEDURATION INTEGER, ZMESSAGE INTEGER, ZASPECTRATIO FLOAT,
 ZHACCURACY FLOAT, ZLATITUDE FLOAT, ZLONGITUDE FLOAT, ZMEDIAURLDATE TIMESTAMP, ZAUTHORNAME VARCHAR,
 ZCOLLECTIONNAME VARCHAR, ZMEDIALOCALPATH VARCHAR, ZMEDIAURL VARCHAR, ZTHUMBNAILLOCALPATH VARCHAR, ZTITLE VARCHAR,
 ZVCARDNAME VARCHAR, ZVCARDSTRING VARCHAR, ZXMPPTHUMBPATH VARCHAR, ZMEDIAKEY BLOB, ZMETADATA BLOB );
CREATE TABLE ZWAPROFILEPUSHNAME ( Z_PK INTEGER PRIMARY KEY, Z_ENT INTEGER, Z_OPT INTEGER, ZJID VARCHAR,
 ZPUSHNAME VARCHAR );
CREATE INDEX ZWAMESSAGE_ZCHATSESSION_INDEX ON ZWAMESSAGE (ZCHATSESSION);
CREATE INDEX ZWAMESSAGE_ZSTANZAID_INDEX ON ZWAMESSAGE (ZSTANZAID);
"""

ENT = {"WAChatSession": 3, "WAGroupMember": 5, "WAMediaItem": 7, "WAMessage": 9, "WAProfilePushName": 12}
ME = "905550000000@s.whatsapp.net"
AYSE = "905551112233@s.whatsapp.net"
MEHMET = "905554445566@s.whatsapp.net"
GROUP = "905550000000-1700000000@g.us"
BASE = 784000000.0  # Cocoa zamanı ≈ 2025-11-05

EXPECT_DELETED_DB = ["Silinecek mesaj A1 – şifre 4821 ğüşıöç", "Silinecek mesaj A2 – yarın İstanbul'da buluşalım"]
EXPECT_DELETED_WAL = ["Mehmet ile gizli konuşma 1", "Mehmet ile gizli konuşma 2 🙂"]
EXPECT_PREVIOUS = "Toplantı saat 14:00'te"
EXPECT_REVOKED = "Bunu herkesten sileceğim: IBAN TR00 0000"


def build_chatstorage(path: str, deletions: bool = True) -> None:
    for suffix in ("", "-wal", "-shm"):
        if os.path.exists(path + suffix):
            os.remove(path + suffix)
    con = sqlite3.connect(path)
    con.execute("PRAGMA secure_delete=OFF")
    con.execute("PRAGMA journal_mode=WAL")
    con.execute("PRAGMA wal_autocheckpoint=0")
    con.executescript(SCHEMA)
    for name, ent in ENT.items():
        con.execute("INSERT INTO Z_PRIMARYKEY VALUES (?,?,0,0)", (ent, name))
    sessions = [
        (1, AYSE, "Ayşe Yılmaz", 0),
        (2, GROUP, "Aile Grubu 👨‍👩‍👧", 1),
        (3, MEHMET, "Mehmet Demir", 0),
    ]
    for pk, jid, name, stype in sessions:
        con.execute("INSERT INTO ZWACHATSESSION (Z_PK,Z_ENT,Z_OPT,ZARCHIVED,ZSESSIONTYPE,ZCONTACTJID,ZPARTNERNAME,"
                    "ZLASTMESSAGEDATE,ZREMOVED,ZHIDDEN,ZUNREADCOUNT,ZFLAGS) VALUES (?,?,?,?,?,?,?,?,0,0,0,0)",
                    (pk, ENT["WAChatSession"], 1, 0, stype, jid, name, BASE + 90000))
    members = [(1, 2, AYSE, "Ayşe"), (2, 2, MEHMET, "Mehmet"), (3, 2, "905557778899@s.whatsapp.net", "Zeynep")]
    for pk, chat, jid, nm in members:
        con.execute("INSERT INTO ZWAGROUPMEMBER (Z_PK,Z_ENT,Z_OPT,ZCHATSESSION,ZMEMBERJID,ZCONTACTNAME,ZISACTIVE)"
                    " VALUES (?,?,1,?,?,?,1)", (pk, ENT["WAGroupMember"], chat, jid, nm))
    for i, (jid, nm) in enumerate([(AYSE, "Ayşe 🌸"), (MEHMET, "Mehmet D."),
                                   ("905557778899@s.whatsapp.net", "Zeynep")], 1):
        con.execute("INSERT INTO ZWAPROFILEPUSHNAME VALUES (?,?,1,?,?)", (i, ENT["WAProfilePushName"], jid, nm))

    pk = 0
    msgs = {}

    def add(chat, text, from_me, offset, mtype=0, member=None, peer=None):
        nonlocal pk
        pk += 1
        peer = peer or {1: AYSE, 2: GROUP, 3: MEHMET}[chat]
        con.execute(
            "INSERT INTO ZWAMESSAGE (Z_PK,Z_ENT,Z_OPT,ZISFROMME,ZMESSAGESTATUS,ZMESSAGETYPE,ZSORT,ZSTARRED,"
            "ZCHATSESSION,ZGROUPMEMBER,ZMESSAGEDATE,ZSENTDATE,ZFROMJID,ZTOJID,ZSTANZAID,ZTEXT,ZFLAGS,"
            "ZGROUPEVENTTYPE,ZSPOTLIGHTSTATUS,ZDATAITEMVERSION) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,0,3)",
            (pk, ENT["WAMessage"], 2, 1 if from_me else 0, 8 if from_me else 0, mtype, pk, 0, chat, member,
             BASE + offset, BASE + offset if from_me else None, None if from_me else peer,
             peer if from_me else None, f"3EB0{pk:016X}", text))
        msgs[text] = pk
        return pk

    t = 0
    for i in range(60):
        t += 600
        add(1, f"Ayşe ile olağan mesaj {i} – çay içelim mi? ✅", i % 2 == 0, t)
        if i == 20:
            add(1, EXPECT_DELETED_DB[0], False, t + 10)
            add(1, EXPECT_DELETED_DB[1], True, t + 20)
        if i == 30:
            add(1, EXPECT_PREVIOUS, True, t + 15)
            add(1, EXPECT_REVOKED, False, t + 25)
    for i in range(40):
        t += 300
        add(2, f"Grup mesajı {i}: akşam yemeği kaçta? 🍲", i % 4 == 0, t, member=None if i % 4 == 0 else (i % 3) + 1,
            peer=GROUP)
    loc = add(2, None, False, t + 50, mtype=5, member=1, peer=GROUP)
    con.execute("INSERT INTO ZWAMEDIAITEM (Z_PK,Z_ENT,Z_OPT,ZMESSAGE,ZLATITUDE,ZLONGITUDE,ZTITLE) VALUES "
                "(1,?,1,?,41.008238,28.978359,'Sultanahmet')", (ENT["WAMediaItem"], loc))
    for i in range(10):
        t += 120
        add(3, f"Mehmet sıradan mesaj {i}", i % 2 == 1, t)
    add(3, EXPECT_DELETED_WAL[0], False, t + 30)
    add(3, EXPECT_DELETED_WAL[1], True, t + 60)
    con.commit()
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    if not deletions:
        con.execute("PRAGMA journal_mode=DELETE")
        con.close()
        return

    # 1) Silme + checkpoint -> ana DB'de freeblock
    con.execute("DELETE FROM ZWAMESSAGE WHERE ZTEXT IN (?,?)", tuple(EXPECT_DELETED_DB))
    con.commit()
    con.execute("PRAGMA wal_checkpoint(TRUNCATE)")

    # 2) Checkpoint edilmeyen değişiklikler -> yalnızca WAL'da
    con.execute("UPDATE ZWAMESSAGE SET ZTEXT='Toplantı saat 15:30''a ertelendi', Z_OPT=Z_OPT+1 WHERE ZTEXT=?",
                (EXPECT_PREVIOUS,))
    con.execute("UPDATE ZWAMESSAGE SET ZTEXT=NULL, ZMESSAGETYPE=14, Z_OPT=Z_OPT+1 WHERE ZTEXT=?", (EXPECT_REVOKED,))
    con.execute("DELETE FROM ZWAMESSAGE WHERE ZCHATSESSION=3")
    con.execute("DELETE FROM ZWACHATSESSION WHERE Z_PK=3")
    con.commit()

    # Bağlantı açıkken kopyala (kapatınca SQLite WAL'ı birleştirip siler)
    tmp = path + ".snap"
    shutil.copyfile(path, tmp)
    shutil.copyfile(path + "-wal", tmp + "-wal")
    con.close()
    for suffix in ("", "-wal"):
        os.replace(tmp + suffix, path + suffix)
    if os.path.exists(path + "-shm"):
        os.remove(path + "-shm")


# --------------------------------------------------------------------------- #
# iOS yedek oluşturma
# --------------------------------------------------------------------------- #

def _mbfile_blob(size, pclass=None, enckey=None, mtime=1762300000):
    root = {"$class": plistlib.UID(3), "Size": size, "LastModified": mtime, "Birth": mtime - 86400,
            "LastStatusChange": mtime, "Mode": 33188, "UserID": 501, "GroupID": 501, "InodeNumber": 123456,
            "Flags": 0, "RelativePath": plistlib.UID(2)}
    objs = ["$null", root, "rel", {"$classname": "MBFile", "$classes": ["MBFile", "NSObject"]}]
    if enckey is not None:
        root["ProtectionClass"] = pclass
        root["EncryptionKey"] = plistlib.UID(4)
        objs.append({"NS.data": enckey, "$class": plistlib.UID(5)})
        objs.append({"$classname": "NSMutableData", "$classes": ["NSMutableData", "NSData", "NSObject"]})
    return plistlib.dumps({"$version": 100000, "$archiver": "NSKeyedArchiver", "$top": {"root": plistlib.UID(1)},
                           "$objects": objs}, fmt=plistlib.FMT_BINARY)


def _tlv(tag: bytes, value) -> bytes:
    if isinstance(value, int):
        value = struct.pack(">I", value)
    return tag + struct.pack(">I", len(value)) + value


def _encrypt(data: bytes, key: bytes) -> bytes:
    p = padding.PKCS7(128).padder()
    data = p.update(data) + p.finalize()
    enc = Cipher(algorithms.AES(key), modes.CBC(b"\x00" * 16)).encryptor()
    return enc.update(data) + enc.finalize()


def build_secure_current(older_db: str, path: str) -> None:
    """Önceki veritabanından, silmeleri iz bırakmadan (secure_delete + VACUUM) yapılmış güncel hali üretir.

    Bu durumda oyma hiçbir şey bulamaz; silinen sohbet yalnızca önceki yedekle karşılaştırmayla geri gelir."""
    for suffix in ("", "-wal", "-shm"):
        if os.path.exists(path + suffix):
            os.remove(path + suffix)
    shutil.copyfile(older_db, path)
    con = sqlite3.connect(path)
    con.execute("PRAGMA secure_delete=ON")
    con.execute("DELETE FROM ZWAMESSAGE WHERE ZTEXT IN (?,?)", tuple(EXPECT_DELETED_DB))
    con.execute("UPDATE ZWAMESSAGE SET ZTEXT='Toplantı saat 15:30''a ertelendi', Z_OPT=Z_OPT+1 WHERE ZTEXT=?",
                (EXPECT_PREVIOUS,))
    con.execute("UPDATE ZWAMESSAGE SET ZTEXT=NULL, ZMESSAGETYPE=14, Z_OPT=Z_OPT+1 WHERE ZTEXT=?", (EXPECT_REVOKED,))
    con.execute("DELETE FROM ZWAMESSAGE WHERE ZCHATSESSION=3")
    con.execute("DELETE FROM ZWACHATSESSION WHERE Z_PK=3")
    con.commit()
    con.execute("VACUUM")
    con.close()


def build_backup(root: str, db_dir: str, encrypted: bool, folder: str | None = None,
                 last_backup: dt.datetime | None = None, domain: str = DOMAIN, rel_prefix: str = "",
                 drop_blobs: bool = False, omit_manifest: bool = False) -> str:
    """drop_blobs: Manifest.db'de kayıt var ama içerik dosyası yok (süzgeç düşürmüş gibi).
    omit_manifest: içerik dosyası var ama Manifest.db'de WhatsApp kaydı yok."""
    bdir = os.path.join(root, folder or UDID)
    if os.path.exists(bdir):
        shutil.rmtree(bdir)
    os.makedirs(bdir)
    info = {"Device Name": "Test iPhone 17", "Product Type": "iPhone18,3", "Product Version": "26.1",
            "Build Version": "23B85", "Serial Number": "TESTSERIAL01", "Unique Identifier": UDID,
            "Last Backup Date": last_backup or dt.datetime(2026, 11, 20, 10, 0, 0), "IMEI": "350000000000000",
            "Phone Number": "+90 555 000 00 00"}
    with open(os.path.join(bdir, "Info.plist"), "wb") as fh:
        plistlib.dump(info, fh)

    rng = hashlib.sha256(b"deterministic-test-seed")
    def rand(n):
        nonlocal rng
        out = b""
        while len(out) < n:
            rng = hashlib.sha256(rng.digest())
            out += rng.digest()
        return out[:n]

    class_keys = {c: rand(32) for c in (1, 2, 3, 4)}
    manifest = {"IsEncrypted": encrypted, "Version": "10.0",
                "Lockdown": {"DeviceName": "Test iPhone 17", "ProductType": "iPhone18,3", "ProductVersion": "26.1"}}
    if encrypted:
        salt, dpsl = rand(20), rand(20)
        iters, dpic = 1000, 2000  # gerçek yedeklerde DPIC = 10.000.000
        pk1 = hashlib.pbkdf2_hmac("sha256", PASSWORD.encode(), dpsl, dpic, 32)
        pkey = hashlib.pbkdf2_hmac("sha1", pk1, salt, iters, 32)
        kb = _tlv(b"VERS", 4) + _tlv(b"TYPE", 1) + _tlv(b"UUID", rand(16)) + _tlv(b"HMCK", rand(40)) + \
            _tlv(b"WRAP", 0) + _tlv(b"SALT", salt) + _tlv(b"ITER", iters) + _tlv(b"DPWT", 1) + \
            _tlv(b"DPIC", dpic) + _tlv(b"DPSL", dpsl)
        for c, k in class_keys.items():
            kb += _tlv(b"UUID", rand(16)) + _tlv(b"CLAS", c) + _tlv(b"WRAP", 2) + _tlv(b"KTYP", 0) + \
                _tlv(b"WPKY", aes_key_wrap(pkey, k))
        manifest["BackupKeyBag"] = kb
        mkey = rand(32)
        manifest["ManifestKey"] = struct.pack("<I", 4) + aes_key_wrap(class_keys[4], mkey)

    mdb_plain = os.path.join(bdir, "Manifest.plain.db")
    con = sqlite3.connect(mdb_plain)
    con.execute("CREATE TABLE Files (fileID TEXT PRIMARY KEY, domain TEXT, relativePath TEXT, flags INTEGER, "
                "file BLOB)")
    con.execute("CREATE TABLE Properties (key TEXT PRIMARY KEY, value BLOB)")
    for name in ("ChatStorage.sqlite", "ChatStorage.sqlite-wal"):
        src = os.path.join(db_dir, name)
        if not os.path.exists(src):
            continue
        with open(src, "rb") as fh:
            data = fh.read()
        rel = rel_prefix + name
        fid = hashlib.sha1(f"{domain}-{rel}".encode()).hexdigest()
        os.makedirs(os.path.join(bdir, fid[:2]), exist_ok=True)
        if encrypted:
            fkey = rand(32)
            wrapped = struct.pack("<I", 3) + aes_key_wrap(class_keys[3], fkey)
            blob = _mbfile_blob(len(data), 3, wrapped)
            data = _encrypt(data, fkey)
        else:
            blob = _mbfile_blob(len(data))
        if not drop_blobs:
            with open(os.path.join(bdir, fid[:2], fid), "wb") as fh:
                fh.write(data)
        if not omit_manifest:
            con.execute("INSERT INTO Files VALUES (?,?,?,1,?)", (fid, domain, rel, blob))
    if not omit_manifest:
        con.execute("INSERT INTO Files VALUES (?,?,?,2,NULL)",
                    (hashlib.sha1(f"{domain}-Message".encode()).hexdigest(), domain, rel_prefix + "Message"))
    con.execute("INSERT INTO Files VALUES (?,?,?,1,NULL)",
                (hashlib.sha1(b"HomeDomain-Library/SMS/sms.db").hexdigest(), "HomeDomain", "Library/SMS/sms.db"))
    con.commit()
    con.close()
    with open(mdb_plain, "rb") as fh:
        mdb = fh.read()
    os.remove(mdb_plain)
    with open(os.path.join(bdir, "Manifest.db"), "wb") as fh:
        fh.write(_encrypt(mdb, mkey) if encrypted else mdb)
    with open(os.path.join(bdir, "Manifest.plist"), "wb") as fh:
        plistlib.dump(manifest, fh)
    with open(os.path.join(bdir, "Status.plist"), "wb") as fh:
        plistlib.dump({"IsFullBackup": False, "Version": "3.3", "SnapshotState": "finished"}, fh)
    return bdir


def build_history(out_dir: str) -> dict:
    """Önceki (silmeden önce) ve güncel (iz bırakmadan silinmiş) yedek çifti üretir."""
    old_db_dir = os.path.join(out_dir, "db_onceki")
    cur_db_dir = os.path.join(out_dir, "db_guncel")
    os.makedirs(old_db_dir, exist_ok=True)
    os.makedirs(cur_db_dir, exist_ok=True)
    build_chatstorage(os.path.join(old_db_dir, "ChatStorage.sqlite"), deletions=False)
    build_secure_current(os.path.join(old_db_dir, "ChatStorage.sqlite"), os.path.join(cur_db_dir, "ChatStorage.sqlite"))
    home = os.path.join(out_dir, "home")
    itunes_root = os.path.join(home, ".local", "share", "MobileSync", "Backup")
    older = build_backup(itunes_root, old_db_dir, True, folder=f"{UDID}-20261001-101010",
                         last_backup=dt.datetime(2026, 10, 1, 10, 10, 10))
    current = build_backup(os.path.join(out_dir, "guncel_yedek"), cur_db_dir, False)
    return {"home": home, "older": older, "current": current, "cur_db": os.path.join(cur_db_dir, "ChatStorage.sqlite")}


def main(out_dir: str) -> dict:
    os.makedirs(out_dir, exist_ok=True)
    db_dir = os.path.join(out_dir, "db")
    os.makedirs(db_dir, exist_ok=True)
    build_chatstorage(os.path.join(db_dir, "ChatStorage.sqlite"))
    plain = build_backup(os.path.join(out_dir, "yedek_sifresiz"), db_dir, False)
    enc = build_backup(os.path.join(out_dir, "yedek_sifreli"), db_dir, True)
    return {"db": os.path.join(db_dir, "ChatStorage.sqlite"), "plain": plain, "enc": enc}


if __name__ == "__main__":
    print(main(sys.argv[1] if len(sys.argv) > 1 else "fixtures"))


# --------------------------------------------------------------------------- #
# Dosya gezgini için gerçekçi tam telefon yedeği
# --------------------------------------------------------------------------- #

def _png(width: int = 2, height: int = 2, rgb=(200, 30, 30)) -> bytes:
    import zlib
    raw = b"".join(b"\x00" + bytes(rgb) * width for _ in range(height))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def _sqlite_bytes(schema: str, rows: list[tuple[str, tuple]]) -> bytes:
    import tempfile
    d = tempfile.mkdtemp()
    p = os.path.join(d, "x.db")
    con = sqlite3.connect(p)
    con.executescript(schema)
    for sql, params in rows:
        con.execute(sql, params)
    con.commit()
    con.close()
    with open(p, "rb") as fh:
        data = fh.read()
    shutil.rmtree(d, ignore_errors=True)
    return data


def full_phone_entries(db_dir: str | None = None) -> list[tuple[str, str, bytes | None]]:
    """(alan, göreli yol, içerik) listesi; içerik None ise klasör."""
    sms = _sqlite_bytes("CREATE TABLE message (ROWID INTEGER PRIMARY KEY, text TEXT, date INTEGER, is_from_me INTEGER);"
                        "CREATE TABLE handle (ROWID INTEGER PRIMARY KEY, id TEXT);",
                        [("INSERT INTO handle VALUES (1, '+905551112233')", ()),
                         ("INSERT INTO message VALUES (1, 'Kargonuz yola çıktı', 784000000000000000, 0)", ()),
                         ("INSERT INTO message VALUES (2, 'Teşekkürler', 784000100000000000, 1)", ())])
    contacts = _sqlite_bytes("CREATE TABLE ABPerson (ROWID INTEGER PRIMARY KEY, First TEXT, Last TEXT);"
                             "CREATE TABLE ABMultiValue (UID INTEGER PRIMARY KEY, record_id INTEGER, value TEXT);",
                             [("INSERT INTO ABPerson VALUES (1, 'Ayşe', 'Yılmaz')", ()),
                              ("INSERT INTO ABMultiValue VALUES (1, 1, '+90 555 111 22 33')", ())])
    calls = _sqlite_bytes("CREATE TABLE ZCALLRECORD (Z_PK INTEGER PRIMARY KEY, ZADDRESS TEXT, ZDATE TIMESTAMP, "
                          "ZDURATION FLOAT, ZORIGINATED INTEGER);",
                          [("INSERT INTO ZCALLRECORD VALUES (1, '+905551112233', 784000200, 62.5, 1)", ())])
    notes = _sqlite_bytes("CREATE TABLE ZICCLOUDSYNCINGOBJECT (Z_PK INTEGER PRIMARY KEY, ZTITLE1 TEXT, ZSNIPPET TEXT);",
                          [("INSERT INTO ZICCLOUDSYNCINGOBJECT VALUES (1, 'Alışveriş', 'süt, ekmek, çay')", ())])
    prefs = plistlib.dumps({"DeviceName": "Test iPhone 17", "Dil": "tr-TR", "Sürüm": 3}, fmt=plistlib.FMT_BINARY)
    entries = [
        ("HomeDomain", "Library", None), ("HomeDomain", "Library/SMS", None),
        ("HomeDomain", "Library/SMS/sms.db", sms),
        ("HomeDomain", "Library/AddressBook", None),
        ("HomeDomain", "Library/AddressBook/AddressBook.sqlitedb", contacts),
        ("HomeDomain", "Library/CallHistoryDB", None),
        ("HomeDomain", "Library/CallHistoryDB/CallHistory.storedata", calls),
        ("HomeDomain", "Library/Preferences", None),
        ("HomeDomain", "Library/Preferences/com.apple.ornek.plist", prefs),
        ("AppDomainGroup-group.com.apple.notes", "NoteStore.sqlite", notes),
        ("CameraRollDomain", "Media", None), ("CameraRollDomain", "Media/DCIM", None),
        ("CameraRollDomain", "Media/DCIM/100APPLE", None),
        ("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0001.PNG", _png(4, 3, (30, 120, 200))),
        ("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0002.PNG", _png(3, 3, (200, 160, 30))),
        ("MediaDomain", "Media/Recordings", None),
        ("MediaDomain", "Media/Recordings/Kayıt 1.txt", "Sesli not yer tutucusu – ğüşıöç".encode("utf-8")),
        ("AppDomain-com.example.notlar", "Documents/okubeni.txt", "Uygulama belgesi\nikinci satır".encode("utf-8")),
    ]
    if db_dir:
        for name in ("ChatStorage.sqlite", "ChatStorage.sqlite-wal"):
            p = os.path.join(db_dir, name)
            if os.path.exists(p):
                with open(p, "rb") as fh:
                    entries.append((DOMAIN, name, fh.read()))
        entries.append((DOMAIN, "Message", None))
    return entries


def build_custom_backup(root: str, entries, encrypted: bool, folder: str | None = None) -> str:
    """Verilen (alan, yol, içerik) listesinden iTunes/Finder biçiminde (şifreli ya da şifresiz) yedek üretir."""
    bdir = os.path.join(root, folder or UDID)
    if os.path.exists(bdir):
        shutil.rmtree(bdir)
    os.makedirs(bdir)
    info = {"Device Name": "Test iPhone 17", "Product Type": "iPhone18,3", "Product Version": "26.1",
            "Build Version": "23B85", "Serial Number": "TESTSERIAL01", "Unique Identifier": UDID,
            "Last Backup Date": dt.datetime(2026, 11, 25, 9, 0, 0),
            "Installed Applications": ["net.whatsapp.WhatsApp", "com.example.notlar"]}
    with open(os.path.join(bdir, "Info.plist"), "wb") as fh:
        plistlib.dump(info, fh)
    rng = hashlib.sha256(b"custom-backup-seed")

    def rand(n):
        nonlocal rng
        out = b""
        while len(out) < n:
            rng = hashlib.sha256(rng.digest())
            out += rng.digest()
        return out[:n]

    class_keys = {c: rand(32) for c in (1, 2, 3, 4)}
    manifest = {"IsEncrypted": encrypted, "Version": "10.0",
                "Lockdown": {"DeviceName": "Test iPhone 17", "ProductType": "iPhone18,3", "ProductVersion": "26.1"}}
    mkey = rand(32)
    if encrypted:
        salt, dpsl = rand(20), rand(20)
        pk1 = hashlib.pbkdf2_hmac("sha256", PASSWORD.encode(), dpsl, 2000, 32)
        pkey = hashlib.pbkdf2_hmac("sha1", pk1, salt, 1000, 32)
        kb = _tlv(b"VERS", 4) + _tlv(b"TYPE", 1) + _tlv(b"UUID", rand(16)) + _tlv(b"HMCK", rand(40)) + \
            _tlv(b"WRAP", 0) + _tlv(b"SALT", salt) + _tlv(b"ITER", 1000) + _tlv(b"DPWT", 1) + \
            _tlv(b"DPIC", 2000) + _tlv(b"DPSL", dpsl)
        for c, k in class_keys.items():
            kb += _tlv(b"UUID", rand(16)) + _tlv(b"CLAS", c) + _tlv(b"WRAP", 2) + _tlv(b"KTYP", 0) + \
                _tlv(b"WPKY", aes_key_wrap(pkey, k))
        manifest["BackupKeyBag"] = kb
        manifest["ManifestKey"] = struct.pack("<I", 4) + aes_key_wrap(class_keys[4], mkey)
    mdb_plain = os.path.join(bdir, "Manifest.plain.db")
    con = sqlite3.connect(mdb_plain)
    con.execute("CREATE TABLE Files (fileID TEXT PRIMARY KEY, domain TEXT, relativePath TEXT, flags INTEGER, "
                "file BLOB)")
    con.execute("CREATE TABLE Properties (key TEXT PRIMARY KEY, value BLOB)")
    for i, (domain, rel, data) in enumerate(entries):
        fid = hashlib.sha1(f"{domain}-{rel}".encode()).hexdigest()
        if data is None:
            con.execute("INSERT INTO Files VALUES (?,?,?,2,NULL)", (fid, domain, rel))
            continue
        mtime = 1764000000 + i * 3600
        if encrypted:
            fkey = rand(32)
            wrapped = struct.pack("<I", 3) + aes_key_wrap(class_keys[3], fkey)
            blob = _mbfile_blob(len(data), 3, wrapped, mtime=mtime)
            payload = _encrypt(data, fkey)
        else:
            blob = _mbfile_blob(len(data), mtime=mtime)
            payload = data
        os.makedirs(os.path.join(bdir, fid[:2]), exist_ok=True)
        with open(os.path.join(bdir, fid[:2], fid), "wb") as fh:
            fh.write(payload)
        con.execute("INSERT INTO Files VALUES (?,?,?,1,?)", (fid, domain, rel, blob))
    con.commit()
    con.close()
    with open(mdb_plain, "rb") as fh:
        mdb = fh.read()
    os.remove(mdb_plain)
    with open(os.path.join(bdir, "Manifest.db"), "wb") as fh:
        fh.write(_encrypt(mdb, mkey) if encrypted else mdb)
    with open(os.path.join(bdir, "Manifest.plist"), "wb") as fh:
        plistlib.dump(manifest, fh)
    with open(os.path.join(bdir, "Status.plist"), "wb") as fh:
        plistlib.dump({"IsFullBackup": True, "Version": "3.3", "SnapshotState": "finished",
                       "Date": dt.datetime(2026, 11, 25, 9, 0, 0)}, fh)
    return bdir
