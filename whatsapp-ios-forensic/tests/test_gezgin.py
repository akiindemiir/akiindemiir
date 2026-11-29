"""Telefon Dosya Gezgini: HTTP API, güvenlik, önizleme, dışa aktarım ve delil zinciri."""

import datetime as dt
import hashlib
import json
import os
import shutil
import sys
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

import test_device as td  # noqa: E402
from wa_forensic import device as dev  # noqa: E402
from wa_forensic import gezgin  # noqa: E402
from wa_forensic import referans as ref  # noqa: E402
from wa_forensic.dogrulama import verify_case_folder  # noqa: E402
from wa_forensic.evidence import verify_custody_log  # noqa: E402

AFC_FILES = {
    "/DCIM/100APPLE/IMG_0001.JPG": b"\xff\xd8\xff\xe0" + b"JPEGVERISI" * 20,
    "/Downloads/belge.txt": "İndirilen belge – ğüşıöç".encode("utf-8"),
}


class FakeAfc:
    def __init__(self, lockdown):
        self.lockdown = lockdown

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        return False

    @staticmethod
    def _dirs():
        out = {"/"}
        for p in AFC_FILES:
            parts = p.strip("/").split("/")[:-1]
            for i in range(1, len(parts) + 1):
                out.add("/" + "/".join(parts[:i]))
        return out

    async def listdir(self, path):
        path = "/" + path.strip("/") if path.strip("/") else "/"
        names = set()
        for p in list(AFC_FILES) + list(self._dirs()):
            parent = os.path.dirname(p.rstrip("/")) or "/"
            if parent == path and p != "/":
                names.add(os.path.basename(p))
        return sorted(names)

    async def stat(self, path):
        when = dt.datetime(2026, 11, 1, 12, 0, 0)
        if path in self._dirs():
            return {"st_ifmt": "S_IFDIR", "st_size": 0, "st_mtime": when, "st_birthtime": when}
        if path in AFC_FILES:
            return {"st_ifmt": "S_IFREG", "st_size": len(AFC_FILES[path]), "st_mtime": when, "st_birthtime": when}
        raise FileNotFoundError(path)

    async def pull(self, src, dst, progress_bar=True, **kw):
        with open(dst, "wb") as fh:
            fh.write(AFC_FILES[src])


class Client:
    def __init__(self, port, token):
        self.base = f"http://127.0.0.1:{port}"
        self.token = token

    def req(self, path, body=None, token=True, host=None, raw=False):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["X-Belirtec"] = self.token
        if host:
            headers["Host"] = host
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(self.base + path, data=data, headers=headers, method="POST" if body is not None
                                   else "GET")
        try:
            with urllib.request.urlopen(r, timeout=60) as resp:
                payload = resp.read()
                return resp.status, (payload, dict(resp.headers)) if raw else json.loads(payload)
        except urllib.error.HTTPError as e:
            payload = e.read()
            return e.code, (payload, dict(e.headers)) if raw else json.loads(payload or b"{}")


class Gezgin(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="wa_gezgin_")
        fx = ref.main(os.path.join(cls.tmp, "ref"))
        cls.entries = ref.full_phone_entries(os.path.dirname(fx["db"]))
        cls.home = os.path.join(cls.tmp, "home")
        desk = os.path.join(cls.home, "Desktop")
        cls.plain = ref.build_custom_backup(os.path.join(desk, "sifresiz"), cls.entries, False)
        cls.enc = ref.build_custom_backup(os.path.join(desk, "sifreli"), cls.entries, True, folder=ref.UDID + "-enc")
        cls.patches = [mock.patch.dict(os.environ, {"HOME": cls.home}),
                       mock.patch("os.getcwd", return_value=os.path.join(cls.tmp, "cwd"))]
        os.makedirs(os.path.join(cls.tmp, "cwd"))
        for p in cls.patches:
            p.start()
        cls.server, cls.session, url = gezgin.make_server(os.path.join(cls.tmp, "out"))
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.c = Client(cls.server.server_address[1], url.split("t=")[1])

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        for p in cls.patches:
            p.stop()

    def data(self, domain, rel):
        return next(d for dm, r, d in self.entries if dm == domain and r == rel)

    def open_plain(self):
        st, b = self.c.req("/api/yedek/ac", {"yol": self.plain})
        self.assertEqual(st, 200, b)
        return b["id"]

    # ---- güvenlik ----
    def test_security(self):
        self.assertEqual(self.c.req("/api/durum", token=False)[0], 403)
        self.assertEqual(self.c.req("/api/durum", host="evil.example:80")[0], 403)
        self.assertEqual(self.c.req("/api/durum")[0], 200)
        st, (html, headers) = self.c.req("/?t=" + self.c.token, token=False, raw=True)
        self.assertEqual(st, 200)
        self.assertIn(b"Telefon Dosya Gezgini", html)
        self.assertIn("frame-ancestors 'none'", headers["Content-Security-Policy"])

    # ---- yedek bulma ve gezinme ----
    def test_find_and_browse_plain_backup(self):
        st, r = self.c.req("/api/yedekler?yenile=1")
        self.assertEqual(st, 200)
        found = {os.path.realpath(b["klasor"]): b for b in r["yedekler"]}
        self.assertIn(os.path.realpath(self.plain), found)
        self.assertIn(os.path.realpath(self.enc), found)
        bid = self.open_plain()
        titles = [k["baslik"] for k in self.c.req(f"/api/yedek/kisayollar?id={bid}")[1]["kisayollar"]]
        for t in ("Mesajlar (SMS / iMessage)", "Kişiler", "Arama geçmişi", "Notlar", "Fotoğraflar ve videolar",
                  "WhatsApp mesajları"):
            self.assertIn(t, titles)
        alanlar = {a["alan"]: a for a in self.c.req(f"/api/yedek/alanlar?id={bid}")[1]["alanlar"]}
        self.assertIn("HomeDomain", alanlar)
        self.assertEqual(alanlar["AppDomain-com.example.notlar"]["grup"], "Uygulamalar")
        self.assertIn("WhatsApp", alanlar["AppDomainGroup-group.net.whatsapp.WhatsApp.shared"]["ad"])
        root = self.c.req(f"/api/yedek/liste?id={bid}&alan=HomeDomain&yol=")[1]
        self.assertEqual([d["ad"] for d in root["klasorler"]], ["Library"])
        sms = self.c.req(f"/api/yedek/liste?id={bid}&alan=HomeDomain&yol=Library/SMS")[1]
        self.assertEqual(sms["dosyalar"][0]["ad"], "sms.db")
        self.assertEqual(sms["dosyalar"][0]["boyut"], len(self.data("HomeDomain", "Library/SMS/sms.db")))
        hits = self.c.req(f"/api/yedek/ara?id={bid}&q=IMG_")[1]["sonuclar"]
        self.assertEqual(sorted(h["ad"] for h in hits), ["IMG_0001.PNG", "IMG_0002.PNG"])

    def test_previews_and_content(self):
        bid = self.open_plain()

        def fid(domain, rel):
            return hashlib.sha1(f"{domain}-{rel}".encode()).hexdigest()
        sms = fid("HomeDomain", "Library/SMS/sms.db")
        p = self.c.req(f"/api/onizle?kaynak={bid}&fileID={sms}&tablo=message")[1]["onizleme"]
        self.assertEqual(p["tur"], "sqlite")
        self.assertIn("handle", [t["ad"] for t in p["tablolar"]])
        self.assertIn("Kargonuz yola çıktı", json.dumps(p["satirlar"], ensure_ascii=False))
        pl = self.c.req(f"/api/onizle?kaynak={bid}&fileID={fid('HomeDomain', 'Library/Preferences/com.apple.ornek.plist')}")
        self.assertEqual(pl[1]["onizleme"]["tur"], "plist")
        self.assertIn("tr-TR", pl[1]["onizleme"]["icerik"])
        txt = self.c.req(f"/api/onizle?kaynak={bid}&fileID={fid('MediaDomain', 'Media/Recordings/Kayıt 1.txt')}")
        self.assertIn("ğüşıöç", txt[1]["onizleme"]["icerik"])
        png = fid("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0001.PNG")
        self.assertEqual(self.c.req(f"/api/onizle?kaynak={bid}&fileID={png}")[1]["onizleme"]["tur"], "resim")
        st, (body, headers) = self.c.req(f"/api/icerik?kaynak={bid}&fileID={png}", raw=True)
        self.assertEqual(body, self.data("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0001.PNG"))
        self.assertEqual(headers["Content-Type"], "image/png")
        self.assertIn("sandbox", headers["Content-Security-Policy"])
        st, (body, headers) = self.c.req(f"/api/icerik?kaynak={bid}&fileID={sms}", raw=True)
        self.assertTrue(headers["Content-Disposition"].startswith("attachment"))
        self.assertEqual(headers["Content-Type"], "application/octet-stream")

    def test_encrypted_backup(self):
        st, b = self.c.req("/api/yedek/ac", {"yol": self.enc})
        self.assertEqual(st, 401)
        self.assertTrue(b["parola_gerekli"])
        self.assertEqual(self.c.req("/api/yedek/ac", {"yol": self.enc, "parola": "yanlis"})[0], 401)
        st, b = self.c.req("/api/yedek/ac", {"yol": self.enc, "parola": ref.PASSWORD})
        self.assertEqual(st, 200, b)
        self.assertTrue(b["sifreli"])
        fid = hashlib.sha1(b"HomeDomain-Library/SMS/sms.db").hexdigest()
        st, (body, _h) = self.c.req(f"/api/icerik?kaynak={b['id']}&fileID={fid}", raw=True)
        self.assertEqual(body, self.data("HomeDomain", "Library/SMS/sms.db"))

    # ---- cihaz (AFC) ----
    def test_device_media_area(self):
        fake, _ev, _st = td.make_fake_device(self.plain)
        with mock.patch.object(dev, "_pmd3", return_value=fake), \
                mock.patch.object(gezgin, "afc_service_class", return_value=FakeAfc):
            st, r = self.c.req("/api/cihaz/baglan", {})
            self.assertEqual(st, 409)           # taklit telefon henüz takılı değil
            self.assertIn("bağlı değil", r["hata"])
            st, r = self.c.req("/api/cihaz/baglan", {})
            self.assertEqual(st, 409)           # takıldı; 'Güven' onayı bekleniyor
            self.assertIn("Güven", r["hata"])
            st, r = self.c.req("/api/cihaz/baglan", {})
            self.assertEqual(st, 200, r)
            self.assertTrue(r["bagli"])
            root = self.c.req("/api/cihaz/liste?yol=/")[1]
            self.assertEqual(sorted(d["ad"] for d in root["klasorler"]), ["DCIM", "Downloads"])
            pics = self.c.req("/api/cihaz/liste?yol=/DCIM/100APPLE")[1]["dosyalar"]
            self.assertEqual(pics[0]["boyut"], len(AFC_FILES["/DCIM/100APPLE/IMG_0001.JPG"]))
            st, (body, _h) = self.c.req("/api/icerik?kaynak=cihaz&yol=/DCIM/100APPLE/IMG_0001.JPG", raw=True)
            self.assertEqual(body, AFC_FILES["/DCIM/100APPLE/IMG_0001.JPG"])
            pv = self.c.req("/api/onizle?kaynak=cihaz&yol=/Downloads/belge.txt")[1]
            self.assertIn("ğüşıöç", pv["onizleme"]["icerik"])

    # ---- dışa aktarım ve delil zinciri ----
    def test_zz_export_and_integrity(self):
        bid = self.open_plain()
        enc = self.c.req("/api/yedek/ac", {"yol": self.enc, "parola": ref.PASSWORD})[1]["id"]
        items = [
            {"kaynak": bid, "fileID": hashlib.sha1(b"HomeDomain-Library/SMS/sms.db").hexdigest()},
            {"kaynak": enc, "fileID": hashlib.sha1(b"CameraRollDomain-Media/DCIM/100APPLE/IMG_0002.PNG").hexdigest()},
            {"kaynak": bid, "fileID": hashlib.sha1(b"AppDomain-com.example.notlar-Documents/okubeni.txt").hexdigest()},
        ]
        st, r = self.c.req("/api/disa-aktar", {"ogeler": items})
        self.assertEqual(st, 200, r)
        expected = [self.data("HomeDomain", "Library/SMS/sms.db"),
                    self.data("CameraRollDomain", "Media/DCIM/100APPLE/IMG_0002.PNG"),
                    self.data("AppDomain-com.example.notlar", "Documents/okubeni.txt")]
        for rec, data in zip(r["sonuc"], expected):
            self.assertEqual(rec["sha256"], hashlib.sha256(data).hexdigest())
            with open(os.path.join(self.session.dir, rec["hedef"]), "rb") as fh:
                self.assertEqual(fh.read(), data)
        self.assertTrue(all(x["delil_no"].startswith("D-") for x in r["sonuc"]))
        self.assertIn("yedekteki_ham_sha256", r["sonuc"][1])
        self.assertTrue(os.path.exists(os.path.join(self.session.dir, "DISA_AKTARIM_LISTESI.csv")))
        st, r = self.c.req("/api/kapat", {})
        self.assertEqual(st, 200)
        time.sleep(0.3)
        self.assertTrue(verify_custody_log(os.path.join(self.session.dir, "islem_kaydi.jsonl"))["gecerli"])
        check = verify_case_folder(self.session.dir)
        self.assertTrue(check["sonuc"], check)
        with open(os.path.join(self.session.dir, "islem_kaydi.jsonl"), encoding="utf-8") as fh:
            log = fh.read()
        self.assertNotIn(ref.PASSWORD, log)
        self.assertIn("Dosya önizlendi", log)


class GezginFullBackup(unittest.TestCase):
    def test_full_backup_job_then_browse(self):
        tmp = tempfile.mkdtemp(prefix="wa_gezgin_job_")
        fx = ref.main(os.path.join(tmp, "ref"))
        src = ref.build_custom_backup(os.path.join(tmp, "kaynak"), ref.full_phone_entries(os.path.dirname(fx["db"])),
                                      False)
        fake, _ev, _st = td.make_fake_device(src)
        home = os.path.join(tmp, "home")
        os.makedirs(home)
        with mock.patch.object(dev, "_pmd3", return_value=fake), mock.patch.dict(os.environ, {"HOME": home}), \
                mock.patch("os.getcwd", return_value=home):
            server, session, url = gezgin.make_server(os.path.join(tmp, "out"))
            threading.Thread(target=server.serve_forever, daemon=True).start()
            c = Client(server.server_address[1], url.split("t=")[1])
            st, job = c.req("/api/cihaz/tam-yedek", {})
            self.assertEqual(st, 200)
            for _ in range(60):
                job = c.req(f"/api/is?id={job['id']}")[1]
                if job["durum"] != "calisiyor":
                    break
                time.sleep(0.5)
            self.assertEqual(job["durum"], "bitti", job)
            bid = job["sonuc"]["yedek_id"]
            titles = [k["baslik"] for k in c.req(f"/api/yedek/kisayollar?id={bid}")[1]["kisayollar"]]
            self.assertIn("WhatsApp mesajları", titles)
            c.req("/api/kapat", {})
            time.sleep(0.3)
            server.server_close()
        self.assertTrue(verify_case_folder(session.dir)["sonuc"])
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
