"""Uçtan uca test: python -m unittest discover -s tests"""

import glob
import json
import os
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

import make_fixtures as fx  # noqa: E402
from wa_forensic.backup import IOSBackup, WrongPassword  # noqa: E402
from wa_forensic.cli import main  # noqa: E402


class EndToEnd(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="wa_test_")
        cls.fx = fx.main(os.path.join(cls.tmp, "fixtures"))

    def _run(self, *src):
        out_root = tempfile.mkdtemp(dir=self.tmp)
        out = main(["analyze", *src, "--out", out_root, "--case-no", "2026/TEST-1", "--examiner", "Test Uzman"])
        with open(os.path.join(out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
            rep = json.load(fh)
        return out, rep

    def _check(self, out, rep):
        msgs = [m for c in rep["chats"] for m in c["messages"]]
        rec = {m["text"]: m["recovery_label"] for m in msgs if m["recovered"]}
        for t in fx.EXPECT_DELETED_DB + fx.EXPECT_DELETED_WAL:
            self.assertIn(t, rec, f"silinmiş mesaj kurtarılamadı: {t}")
            self.assertTrue(rec[t].startswith("SİLİNMİŞ"))
        self.assertIn(fx.EXPECT_PREVIOUS, rec)
        self.assertIn(fx.EXPECT_REVOKED, rec)
        self.assertTrue(rec[fx.EXPECT_REVOKED].startswith("HERKESTEN"))
        names = [c["name"] for c in rep["chats"]]
        self.assertTrue(any(n.startswith("SİLİNMİŞ SOHBET") and "Mehmet" in n for n in names), names)
        live = [m for m in msgs if not m["recovered"]]
        self.assertEqual(len([m for m in live if m["text"] and "olağan" in m["text"]]), 60)
        self.assertFalse(any(m["recovered"] and m["text"] and "olağan" in m["text"] for m in msgs),
                         "canlı mesajlar kurtarılmış olarak tekrar raporlanmamalı")
        for ev in rep["evidence"]:
            self.assertTrue(ev["dogrulama"].startswith("BAŞARILI"))
        for f in ("WhatsApp_Rapor.pdf", "WhatsApp_Rapor.docx", "WhatsApp_Rapor.html", "WhatsApp_Mesajlar.csv"):
            self.assertGreater(os.path.getsize(os.path.join(out, "3_rapor", f)), 1000)
        self.assertTrue(os.path.exists(os.path.join(out, "HASH_LISTESI.txt")))

    def test_direct_db(self):
        self._check(*self._run("--db", self.fx["db"]))

    def test_plain_backup(self):
        out, rep = self._run("--backup", self.fx["plain"])
        self._check(out, rep)
        cs = next(e for e in rep["evidence"] if e["ad"] == "ChatStorage.sqlite")
        self.assertEqual(cs["yedek_dosya_kimligi"], "7c7fba66680ef796b916b067077cc246adacf01d")
        self.assertIn("Kaynak yedek: Manifest.db", [e["rol"] for e in rep["evidence"]])

    def test_encrypted_backup(self):
        out, rep = self._run("--backup", self.fx["enc"], "--password", fx.PASSWORD)
        self._check(out, rep)

    def test_wrong_password(self):
        with self.assertRaises(WrongPassword):
            IOSBackup(self.fx["enc"], "yanlis-parola", workdir=self.tmp)

    def test_evidence_untouched(self):
        import hashlib
        before = {p: hashlib.sha256(open(p, "rb").read()).hexdigest()
                  for p in glob.glob(os.path.join(os.path.dirname(self.fx["db"]), "*"))}
        self._run("--db", self.fx["db"])
        after = {p: hashlib.sha256(open(p, "rb").read()).hexdigest() for p in before}
        self.assertEqual(before, after)


if __name__ == "__main__":
    unittest.main()
