"""Gerçek cihazlarda karşılaşılabilecek yedek düzenleri ve hata durumları."""

import glob
import json
import os
import sys
import tempfile
import unittest
from types import SimpleNamespace
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

import make_fixtures as fx  # noqa: E402
import test_device as td  # noqa: E402
from wa_forensic import device as dev  # noqa: E402
from wa_forensic.backup import backup_file_id  # noqa: E402
from wa_forensic.cli import main  # noqa: E402


def read_log(out_root):
    path = glob.glob(os.path.join(out_root, "WhatsApp_Adli_Rapor_*", "islem_kaydi.jsonl"))[0]
    with open(path, encoding="utf-8") as fh:
        return [json.loads(line) for line in fh]


class RealWorldLayouts(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="wa_rw_")
        cls.db_dir = os.path.dirname(fx.main(os.path.join(cls.tmp, "fx"))["db"])

    def _backup(self, **kw):
        return fx.build_backup(tempfile.mkdtemp(dir=self.tmp), self.db_dir, kw.pop("encrypted", False), **kw)

    def _analyze(self, backup, *extra):
        out_root = tempfile.mkdtemp(dir=self.tmp)
        out = main(["analyze", "--backup", backup, "--out", out_root, "--onceki-yedek-yok", "--formats", "json",
                    *extra])
        with open(os.path.join(out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
            return json.load(fh)

    def _check_full(self, rep):
        msgs = [m for c in rep["chats"] for m in c["messages"]]
        self.assertEqual(sum(1 for m in msgs if not m["recovered"]), 103)
        rec = {m["text"] for m in msgs if m["recovered"]}
        for t in fx.EXPECT_DELETED_DB + fx.EXPECT_DELETED_WAL:
            self.assertIn(t, rec)

    def test_legacy_documents_location(self):
        rep = self._analyze(self._backup(domain="AppDomain-net.whatsapp.WhatsApp", rel_prefix="Documents/"))
        self._check_full(rep)
        cs = next(e for e in rep["evidence"] if e["ad"] == "ChatStorage.sqlite")
        self.assertEqual(cs["alan"], "AppDomain-net.whatsapp.WhatsApp")

    def test_legacy_location_encrypted(self):
        rep = self._analyze(self._backup(domain="AppDomain-net.whatsapp.WhatsApp", rel_prefix="Documents/",
                                         encrypted=True), "--password", fx.PASSWORD)
        self._check_full(rep)

    def test_missing_manifest_rows_found_by_content_scan(self):
        rep = self._analyze(self._backup(omit_manifest=True))
        self._check_full(rep)
        cs = next(e for e in rep["evidence"] if e["ad"] == "ChatStorage.sqlite")
        self.assertIn("içerik taramasıyla", cs["alan"])

    def test_missing_content_is_diagnosed_and_logged(self):
        out_root = tempfile.mkdtemp(dir=self.tmp)
        with self.assertRaises(SystemExit) as ctx:
            main(["analyze", "--backup", self._backup(drop_blobs=True), "--out", out_root, "--onceki-yedek-yok"])
        self.assertIn("içeriği diske yazılmamış", str(ctx.exception.code))
        actions = [e["islem"] for e in read_log(out_root)]
        self.assertIn("ChatStorage.sqlite bulunamadı – tanı bilgisi", actions)
        self.assertEqual(actions[-1], "İnceleme hata ile sonlandı")

    def test_filter_accepts_all_device_name_forms(self):
        ns = SimpleNamespace
        self.assertTrue(dev.keep_whatsapp_only(ns(file_name="x/Snapshot/zz/abc",
                        device_name="AppDomainGroup-group.net.whatsapp.WhatsApp.shared-ChatStorage.sqlite")))
        self.assertTrue(dev.keep_whatsapp_only(ns(file_name="x", device_name="C:\\a\\ChatStorage.sqlite-shm")))
        legacy = backup_file_id("AppDomain-net.whatsapp.WhatsApp", "Documents/ChatStorage.sqlite")
        self.assertTrue(dev.keep_whatsapp_only(ns(file_name=f"U/{legacy[:2]}/{legacy}", device_name="")))
        self.assertFalse(dev.keep_whatsapp_only(ns(file_name="x", device_name="/a/NotChatStorage.sqlite")))

    def test_device_transfer_audit_is_logged(self):
        src = self._backup()
        fake, _ev, _st = td.make_fake_device(src, device_name_style="domain")
        out_root = tempfile.mkdtemp(dir=self.tmp)
        with mock.patch.object(dev, "_pmd3", return_value=fake), \
                mock.patch.dict(os.environ, {"HOME": tempfile.mkdtemp(dir=self.tmp)}):
            main(["cihaz", "--out", out_root, "--onceki-yedek-yok", "--formats", "json"])
        audit = next(e for e in read_log(out_root) if e["islem"] == "Yedek akışı özeti")
        self.assertTrue(audit["chatstorage_akista_goruldu"])
        self.assertEqual(audit["diske_yazilan_whatsapp_dosyasi"], 2)  # ChatStorage.sqlite + -wal

    def test_device_not_sending_whatsapp_is_explained(self):
        src = self._backup(drop_blobs=True, omit_manifest=True)
        fake, _ev, _st = td.make_fake_device(src, send_chatstorage=False)
        out_root = tempfile.mkdtemp(dir=self.tmp)
        with mock.patch.object(dev, "_pmd3", return_value=fake), \
                mock.patch.dict(os.environ, {"HOME": tempfile.mkdtemp(dir=self.tmp)}):
            with self.assertRaises(SystemExit) as ctx:
                main(["cihaz", "--out", out_root, "--onceki-yedek-yok"])
        self.assertIn("WhatsApp'a ait hiçbir dosya kaydı yok", str(ctx.exception.code))
        log = read_log(out_root)
        audit = next(e for e in log if e["islem"] == "Yedek akışı özeti")
        self.assertFalse(audit["chatstorage_akista_goruldu"])
        self.assertEqual(log[-1]["islem"], "İnceleme hata ile sonlandı")


if __name__ == "__main__":
    unittest.main()
