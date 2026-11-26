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
        self.assertIn("içeriği bu klasöre yazılmamış", str(ctx.exception.code))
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


class AnyInputResolves(unittest.TestCase):
    """Kullanıcı hangi klasörü ya da dosyayı verirse versin yedek bulunmalı."""

    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="wa_src_")
        f = fx.main(os.path.join(cls.tmp, "fx"))
        cls.plain, cls.enc, cls.db = f["plain"], f["enc"], f["db"]

    def _ok(self, source, *extra):
        out_root = tempfile.mkdtemp(dir=self.tmp)
        out = main(["analyze", "--kaynak", source, "--out", out_root, "--onceki-yedek-yok", "--formats", "json",
                    *extra])
        with open(os.path.join(out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
            rep = json.load(fh)
        msgs = [m for c in rep["chats"] for m in c["messages"]]
        self.assertEqual(sum(1 for m in msgs if not m["recovered"]), 103, source)
        self.assertTrue(any(m["recovered"] for m in msgs), source)
        return rep

    def test_backup_folder_itself(self):
        self._ok(self.plain)

    def test_parent_folder(self):
        self._ok(os.path.dirname(self.plain))

    def test_grandparent_folder(self):
        # Bu klasörde aynı cihazın şifreli ve şifresiz iki yedeği var; en yenisi (şifreli) seçilir.
        self._ok(os.path.dirname(os.path.dirname(self.plain)), "--password", fx.PASSWORD)

    def test_manifest_db_file(self):
        self._ok(os.path.join(self.plain, "Manifest.db"))

    def test_info_plist_file(self):
        self._ok(os.path.join(self.plain, "Info.plist"))

    def test_raw_40_char_file(self):
        self._ok(os.path.join(self.plain, "7c", "7c7fba66680ef796b916b067077cc246adacf01d"))

    def test_raw_file_of_encrypted_backup(self):
        self._ok(os.path.join(self.enc, "7c", "7c7fba66680ef796b916b067077cc246adacf01d"), "--password", fx.PASSWORD)

    def test_zip_of_backup(self):
        import shutil
        z = shutil.make_archive(os.path.join(tempfile.mkdtemp(dir=self.tmp), "iPhone yedeği"), "zip",
                                os.path.dirname(self.plain))
        self._ok(z)

    def test_chatstorage_file(self):
        self._ok(self.db)

    def test_previous_report_folder(self):
        src = self._backup_report()
        self._ok(src)

    def _backup_report(self):
        out_root = tempfile.mkdtemp(dir=self.tmp)
        return main(["analyze", "--kaynak", self.plain, "--out", out_root, "--onceki-yedek-yok", "--formats", "json"])

    def test_snapshot_layout_with_empty_root_manifest(self):
        """Gerçek edinimlerde görülebilen düzen: kökte boş Manifest.plist, asıl dosyalar Snapshot/ altında."""
        import shutil
        dst = os.path.join(tempfile.mkdtemp(dir=self.tmp), os.path.basename(self.enc))
        snap = os.path.join(dst, "Snapshot")
        shutil.copytree(self.enc, snap)
        for f in ("Info.plist", "Status.plist"):
            shutil.copy2(os.path.join(snap, f), os.path.join(dst, f))
        open(os.path.join(dst, "Manifest.plist"), "wb").close()  # boş
        for src in ("menu", "parent", "blob"):
            target = {"menu": dst, "parent": os.path.dirname(dst),
                      "blob": os.path.join(snap, "7c", "7c7fba66680ef796b916b067077cc246adacf01d")}[src]
            self._ok(target, "--password", fx.PASSWORD)

    def test_unknown_inputs_explain_themselves(self):
        bad = os.path.join(self.tmp, "not.txt")
        with open(bad, "w") as fh:
            fh.write("merhaba")
        for source, expect in ((bad, "tanınmadı"), (os.path.join(self.tmp, "yok"), "yol bulunamadı"),
                               (tempfile.mkdtemp(dir=self.tmp), "bulunamadı")):
            with self.assertRaises(SystemExit) as ctx:
                main(["analyze", "--kaynak", source, "--out", tempfile.mkdtemp(dir=self.tmp)])
            self.assertIn(expect, str(ctx.exception.code))

    def test_menu_with_powershell_drag(self):
        import io
        from wa_forensic import cli
        out_root = tempfile.mkdtemp(dir=self.tmp)
        answers = io.StringIO(f"2\n& '{os.path.dirname(self.plain)}'\nMENU-1\nTest\n")
        with mock.patch.object(sys, "stdin", answers), mock.patch.object(cli, "default_out_root", return_value=out_root), \
                mock.patch.dict(os.environ, {"HOME": tempfile.mkdtemp(dir=self.tmp)}), \
                mock.patch("os.getcwd", return_value=tempfile.mkdtemp(dir=self.tmp)):
            cli.interactive()
        self.assertTrue(glob.glob(os.path.join(out_root, "WhatsApp_Adli_Rapor_*", "3_rapor", "WhatsApp_Rapor.pdf")))


class DeviceFallback(unittest.TestCase):
    def test_full_backup_when_filter_misses(self):
        tmp = tempfile.mkdtemp(prefix="wa_fb_")
        f = fx.main(os.path.join(tmp, "fx"))
        fake, _ev, _st = td.make_fake_device(f["plain"])
        out_root = tempfile.mkdtemp(dir=tmp)
        with mock.patch.object(dev, "_pmd3", return_value=fake), \
                mock.patch.object(dev, "keep_whatsapp_only", return_value=False), \
                mock.patch.dict(os.environ, {"HOME": tempfile.mkdtemp(dir=tmp)}):
            out = main(["cihaz", "--out", out_root, "--onceki-yedek-yok", "--formats", "json"])
        actions = [e["islem"] for e in read_log(out_root)]
        self.assertIn("Süzgeçli yedekte WhatsApp veritabanı yok; tam yedeğe geçiliyor", actions)
        with open(os.path.join(out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
            rep = json.load(fh)
        self.assertEqual(sum(1 for c in rep["chats"] for m in c["messages"] if not m["recovered"]), 103)


if __name__ == "__main__":
    unittest.main()
