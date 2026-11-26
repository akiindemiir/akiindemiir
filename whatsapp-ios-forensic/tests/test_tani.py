"""Otomatik yedek bulma, sorun tespiti raporu ve menünün hata dayanıklılığı."""

import glob
import io
import json
import os
import shutil
import sys
import tempfile
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

import make_fixtures as fx  # noqa: E402
from wa_forensic import cli, tani  # noqa: E402


class FindEverything(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="wa_tani_")
        f = fx.main(os.path.join(self.tmp, "fx"))
        self.home = os.path.join(self.tmp, "home")
        # Kullanıcının yedekleri koyabileceği yerler: OneDrive Masaüstü ve İndirilenler
        desk = os.path.join(self.home, "OneDrive", "Masaüstü", "telefon yedeği")
        os.makedirs(desk)
        shutil.copytree(f["plain"], os.path.join(desk, os.path.basename(f["plain"])))
        empty = os.path.join(self.home, "Downloads", "eski", "00008120-EMPTY")
        shutil.copytree(f["plain"], empty)
        for sub in ("7c", "5c"):
            shutil.rmtree(os.path.join(empty, sub))  # WhatsApp içeriği olmayan edinim
        self.cwd = tempfile.mkdtemp(dir=self.tmp)
        self.env = mock.patch.dict(os.environ, {"HOME": self.home})
        self.env.start()
        self.cwd_patch = mock.patch("os.getcwd", return_value=self.cwd)
        self.cwd_patch.start()

    def tearDown(self):
        self.cwd_patch.stop()
        self.env.stop()

    def test_finds_backups_anywhere_and_tells_which_has_whatsapp(self):
        _roots, findings, _dbs, _zips = tani.find_everything()
        by_dir = {os.path.basename(f["klasor"]): f for f in findings}
        self.assertEqual(by_dir[fx.UDID]["durum"], "WhatsApp veritabanı VAR")
        self.assertEqual(by_dir["00008120-EMPTY"]["durum"], "WhatsApp kayıtlı ama dosya içeriği bu klasörde YOK")
        self.assertEqual(os.path.basename(tani.best_backup(findings)["klasor"]), fx.UDID)

    def test_report_masks_identifiers(self):
        logdir = os.path.join(self.cwd, "WhatsApp_Adli_Rapor_20260101_000000")
        os.makedirs(logdir)
        with open(os.path.join(logdir, "islem_kaydi.jsonl"), "w", encoding="utf-8") as fh:
            fh.write(json.dumps({"zaman_utc": "x", "islem": "Cihaz bağlandı", "IMEI": "351840765817600",
                                 "Seri no": "GQN454NJV0", "Wi-Fi MAC": "64:c9:05:03:1b:08"}) + "\n")
        path, _f = tani.write_report(os.path.join(self.tmp, "out"), error="deneme hatası")
        text = open(path, encoding="utf-8-sig").read()
        self.assertIn("WhatsApp veritabanı VAR", text)
        self.assertIn("deneme hatası", text)
        self.assertNotIn("351840765817600", text)
        self.assertNotIn("GQN454NJV0", text)
        self.assertIn("7600", text)

    def test_menu_enter_picks_backup_with_whatsapp(self):
        out_root = os.path.join(self.tmp, "raporlar")
        answers = io.StringIO("2\n\n\n\n")  # [2], önerileni kabul et, dosya no ve inceleyen boş
        with mock.patch.object(sys, "stdin", answers), mock.patch.object(cli, "default_out_root", return_value=out_root):
            cli.interactive()
        reports = glob.glob(os.path.join(out_root, "WhatsApp_Adli_Rapor_*", "3_rapor", "WhatsApp_Rapor.json"))
        self.assertEqual(len(reports), 1)
        rep = json.load(open(reports[0], encoding="utf-8"))
        self.assertEqual(sum(1 for c in rep["chats"] for m in c["messages"] if not m["recovered"]), 103)

    def test_unexpected_crash_does_not_vanish(self):
        out_root = os.path.join(self.tmp, "raporlar2")
        answers = io.StringIO("2\n\n\n\n")
        with mock.patch.object(sys, "stdin", answers), mock.patch.object(cli, "default_out_root", return_value=out_root), \
                mock.patch.object(cli, "analyze", side_effect=RuntimeError("beklenmeyen")):
            cli.interactive()  # istisna dışarı sızmamalı
        text = open(os.path.join(out_root, "TANI_RAPORU.txt"), encoding="utf-8-sig").read()
        self.assertIn("RuntimeError: beklenmeyen", text)


if __name__ == "__main__":
    unittest.main()
