"""Adli standart özellikleri: delil zinciri, bütünlük doğrulaması, CASE/UCO, zaman, arama, yöntem doğrulaması."""

import datetime as dt
import glob
import json
import os
import shutil
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

from wa_forensic import referans as ref  # noqa: E402
from wa_forensic.arama import fold, keyword_hits, parse_terms  # noqa: E402
from wa_forensic.case_uco import build_case  # noqa: E402
from wa_forensic.cli import main, parse_tz  # noqa: E402
from wa_forensic.dogrulama import run_validation, verify_case_folder  # noqa: E402
from wa_forensic.evidence import CustodyLog, tool_fingerprint, verify_custody_log  # noqa: E402
from wa_forensic.report import fmt_dt  # noqa: E402


class Standards(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="wa_std_")
        cls.fx = ref.main(os.path.join(cls.tmp, "ref"))
        cls.out_root = os.path.join(cls.tmp, "out")
        cls.out = main(["analyze", "--kaynak", cls.fx["plain"], "--out", cls.out_root, "--onceki-yedek-yok",
                        "--case-no", "2026/STD", "--examiner", "Test Uzman", "--anahtar", "iban, TOPLANTI, yok-kelime"])
        with open(os.path.join(cls.out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
            cls.rep = json.load(fh)

    # ---- delil zinciri ----
    def test_custody_log_detects_edit_delete_reorder(self):
        p = os.path.join(tempfile.mkdtemp(dir=self.tmp), "k.jsonl")
        log = CustodyLog(p, echo=None)
        for i in range(5):
            log.log(f"işlem {i}", deger=i)
        self.assertTrue(verify_custody_log(p)["gecerli"])
        lines = open(p, encoding="utf-8").read().splitlines()
        for broken in (lines[:2] + [lines[2].replace("işlem 2", "işlem X")] + lines[3:],  # içerik değişti
                       lines[:1] + lines[2:],                                           # kayıt silindi
                       [lines[1], lines[0]] + lines[2:]):                               # sıra değişti
            with open(p, "w", encoding="utf-8") as fh:
                fh.write("\n".join(broken) + "\n")
            self.assertFalse(verify_custody_log(p)["gecerli"])

    def test_evidence_numbers_and_tool_identity(self):
        nos = [e["delil_no"] for e in self.rep["evidence"]]
        self.assertEqual(nos, [f"D-{i:03d}" for i in range(1, len(nos) + 1)])
        self.assertEqual(self.rep["tool"]["kaynak_kodu_sha256"], tool_fingerprint()["kaynak_kodu_sha256"])
        self.assertIn("dogrulama.py", self.rep["tool"]["kaynak_dosyalari"])
        self.assertEqual(self.rep["parameters"]["Yedek parolası"], "verilmedi")
        log = [json.loads(x) for x in open(os.path.join(self.out, "islem_kaydi.jsonl"), encoding="utf-8")]
        self.assertTrue(any(e["islem"] == "Delil bütünlüğü yeniden doğrulandı" and e.get("delil_no") == "D-001"
                            for e in log))

    def test_password_never_written(self):
        out = main(["analyze", "--kaynak", self.fx["enc"], "--password", ref.PASSWORD, "--out",
                    tempfile.mkdtemp(dir=self.tmp), "--onceki-yedek-yok", "--formats", "json,csv,html,case"])
        for path in glob.glob(os.path.join(out, "**", "*"), recursive=True):
            if os.path.isfile(path) and not path.endswith((".sqlite", ".sqlite-wal", ".db")):
                with open(path, "rb") as fh:
                    self.assertNotIn(ref.PASSWORD.encode(), fh.read(), path)

    # ---- bütünlük doğrulaması ----
    def test_dogrula_intact_modified_truncated(self):
        self.assertTrue(verify_case_folder(self.out)["sonuc"])
        mod = self.out + "_mod"
        shutil.copytree(self.out, mod)
        with open(os.path.join(mod, "3_rapor", "WhatsApp_Mesajlar.csv"), "a", encoding="utf-8") as fh:
            fh.write("eklenen satır\n")
        r = verify_case_folder(mod)
        self.assertFalse(r["sonuc"])
        self.assertIn("3_rapor/WhatsApp_Mesajlar.csv", r["degismis"])
        cut = self.out + "_cut"
        shutil.copytree(self.out, cut)
        lp = os.path.join(cut, "islem_kaydi.jsonl")
        lines = open(lp, encoding="utf-8").read().splitlines()
        with open(lp, "w", encoding="utf-8") as fh:
            fh.write("\n".join(lines[:-1]) + "\n")
        r = verify_case_folder(cut)
        self.assertFalse(r["sonuc"])
        self.assertFalse(r["zincir_listeyle_uyumlu"])

    # ---- CASE/UCO ----
    def test_case_uco_export(self):
        path = os.path.join(self.out, "3_rapor", "WhatsApp_CASE.jsonld")
        doc = json.load(open(path, encoding="utf-8"))
        types = [n["@type"] for n in doc["@graph"]]
        n_msgs = sum(len(c["messages"]) for c in self.rep["chats"])
        self.assertEqual(types.count("uco-observable:Message"), n_msgs)
        self.assertEqual(types.count("uco-observable:File"), len(self.rep["evidence"]))
        self.assertEqual(types.count("case-investigation:ProvenanceRecord"), len(self.rep["evidence"]))
        for t in ("case-investigation:Investigation", "uco-tool:Tool", "case-investigation:InvestigativeAction",
                  "uco-observable:Device", "uco-observable:ApplicationAccount"):
            self.assertIn(t, types)
        ids = [n["@id"] for n in doc["@graph"]]
        self.assertEqual(len(ids), len(set(ids)), "IRI'ler benzersiz olmalı")
        sha = [h["uco-types:hashValue"]["@value"] for n in doc["@graph"] if n["@type"] == "uco-observable:File"
               for f in n["uco-core:hasFacet"] if f["@type"] == "uco-observable:ContentDataFacet"
               for h in f["uco-observable:hash"] if h["uco-types:hashMethod"]["@value"] == "SHA256"]
        self.assertEqual(sorted(sha), sorted(e["sha256"].upper() for e in self.rep["evidence"]))
        case = dict(self.rep)
        for c in case["chats"]:
            for m in c["messages"]:
                m["date"] = dt.datetime.fromisoformat(m["date"]) if isinstance(m["date"], str) else m["date"]
        self.assertEqual(build_case(case), build_case(case), "aynı girdi aynı çıktıyı vermeli")

    # ---- zaman ----
    def test_iana_timezone_handles_turkish_dst_history(self):
        tz = parse_tz("Europe/Istanbul")
        winter_2015 = dt.datetime(2015, 1, 15, 12, tzinfo=dt.timezone.utc)
        summer_2015 = dt.datetime(2015, 7, 15, 12, tzinfo=dt.timezone.utc)
        winter_2020 = dt.datetime(2020, 1, 15, 12, tzinfo=dt.timezone.utc)
        self.assertEqual(fmt_dt(winter_2015, tz), "15.01.2015 14:00:00")
        self.assertEqual(fmt_dt(summer_2015, tz), "15.07.2015 15:00:00")
        self.assertEqual(fmt_dt(winter_2020, tz), "15.01.2020 15:00:00")
        self.assertEqual(fmt_dt(winter_2015, parse_tz("+03:00")), "15.01.2015 15:00:00")
        msgs = [m for c in self.rep["chats"] for m in c["messages"]]
        self.assertTrue(all(m["raw_date"] is not None for m in msgs if m["date"]))

    # ---- anahtar kelime ----
    def test_keyword_hits(self):
        self.assertEqual(fold("IBAN"), fold("ıban"))
        self.assertEqual(parse_terms("iban, IBAN ,toplantı,"), ["iban", "toplantı"])
        hits = self.rep["keyword_hits"]
        by_term = {}
        for h in hits:
            by_term.setdefault(h["terim"], []).append(h)
        self.assertTrue(any("IBAN" in h["baglam"] and h["durum"].startswith("HERKESTEN") for h in by_term["iban"]))
        self.assertTrue(by_term["TOPLANTI"])
        self.assertNotIn("yok-kelime", by_term)
        chat = self.rep["chats"][by_term["iban"][0]["sohbet_no"] - 1]
        self.assertIn("IBAN", chat["messages"][by_term["iban"][0]["mesaj_no"] - 1]["content"])
        self.assertEqual(keyword_hits([], ["x"]), [])

    # ---- yöntem doğrulaması ----
    def test_method_validation_passes(self):
        dest, rep = run_validation(tempfile.mkdtemp(dir=self.tmp))
        failed = [t for t in rep["testler"] if t["sonuc"] != "GEÇTİ"]
        self.assertEqual(failed, [])
        self.assertGreaterEqual(rep["toplam"], 15)
        for f in ("DOGRULAMA_RAPORU.pdf", "DOGRULAMA_RAPORU.json", "HASH_LISTESI.txt"):
            self.assertTrue(os.path.getsize(os.path.join(dest, f)) > 100)


if __name__ == "__main__":
    unittest.main()
