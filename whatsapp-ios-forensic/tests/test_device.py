"""Cihaz (USB) modu testleri.

Gerçek iPhone olmadan, pymobiledevice3'ün kullanılan arayüzleri (usbmux.list_devices, create_using_usbmux,
Mobilebackup2Service) taklit edilir. Taklit cihaz: önce bağlı değildir, sonra 'Güven' onayı bekletir, yedekleme
sırasında parola ister ve WhatsApp dışı bir dosya (sms.db) da gönderir; süzgecin onu diske yazmaması beklenir.
"""

import json
import os
import shutil
import sys
import tempfile
import unittest
from types import SimpleNamespace
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

import make_fixtures as fx  # noqa: E402
from wa_forensic import device as dev  # noqa: E402
from wa_forensic.backup import CHATSTORAGE_SET, WHATSAPP_DOMAINS, backup_file_id  # noqa: E402
from wa_forensic.chatstorage import OLDER_DELETED, PREVIOUS, REVOKED  # noqa: E402
from wa_forensic.cli import main  # noqa: E402

SMS_ID = backup_file_id("HomeDomain", "Library/SMS/sms.db")


class FakeExc:
    class PyMobileDevice3Exception(Exception):
        pass

    class PairingError(PyMobileDevice3Exception):
        pass

    class PasswordRequiredError(PairingError):
        pass

    class PairingDialogResponsePendingError(PairingError):
        pass

    class UserDeniedPairingError(PairingError):
        pass

    class ConnectionFailedError(PyMobileDevice3Exception):
        pass

    class ConnectionFailedToUsbmuxdError(ConnectionFailedError):
        pass

    class NoDeviceConnectedError(PyMobileDevice3Exception):
        pass

    class ConnectionTerminatedError(PyMobileDevice3Exception):
        pass


def make_fake_device(source_backup: str, udid: str = fx.UDID, device_name_style: str = "path",
                     send_chatstorage: bool = True):
    events, state = [], {"lists": 0, "creates": 0}

    class FakeMuxDevice:
        serial = udid
        is_usb = True
        connection_type = "USB"

    class FakeUsbmux:
        @staticmethod
        async def list_devices():
            state["lists"] += 1
            return [] if state["lists"] == 1 else [FakeMuxDevice()]

    class FakeLockdown:
        display_name = "iPhone 17"

        def __init__(self):
            self.udid = udid
            self.all_values = {
                "DeviceName": "Test iPhone 17", "ProductType": "iPhone18,3", "ProductVersion": "26.1",
                "BuildVersion": "23B85", "SerialNumber": "TESTSERIAL01", "UniqueDeviceID": udid,
                "InternationalMobileEquipmentIdentity": "350000000000000", "PhoneNumber": "+90 555 000 00 00",
                "WiFiAddress": "aa:bb:cc:dd:ee:ff", "TimeZone": "Europe/Istanbul",
            }

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc):
            events.append("lockdown-closed")
            return False

    async def fake_create(serial=None, autopair=True, pair_timeout=None, connection_type=None, **kw):
        state["creates"] += 1
        if state["creates"] == 1:
            raise FakeExc.PairingDialogResponsePendingError()
        return FakeLockdown()

    class FakeBackupService:
        def __init__(self, lockdown):
            self.lockdown = lockdown

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc):
            return False

        def _log_backup_notification(self, event):
            events.append(("islenmemis-bildirim", event.get("Name")))

        async def get_will_encrypt(self):
            return False

        async def backup(self, full=True, backup_directory=".", progress_callback=lambda x: None,
                         filter_callback=None, **kw):
            dest = os.path.join(backup_directory, udid)
            os.makedirs(dest, exist_ok=True)
            self._log_backup_notification({"Name": "com.apple.LocalAuthentication.ui.presented"})
            for f in ("Info.plist", "Manifest.plist", "Manifest.db", "Status.plist"):
                shutil.copy2(os.path.join(source_backup, f), os.path.join(dest, f))
            payloads = []
            for name in CHATSTORAGE_SET if send_chatstorage else ():
                domain = WHATSAPP_DOMAINS["whatsapp"]
                fid = backup_file_id(domain, name)
                src = os.path.join(source_backup, fid[:2], fid)
                if os.path.exists(src):
                    dname = (f"{domain}-{name}" if device_name_style == "domain"
                             else f"/private/var/mobile/Containers/Shared/AppGroup/ABCD/{name}")
                    with open(src, "rb") as fh:
                        payloads.append((f"{udid}/{fid[:2]}/{fid}", dname, fh.read()))
            payloads.append((f"{udid}/{SMS_ID[:2]}/{SMS_ID}", "/private/var/mobile/Library/SMS/sms.db", b"SMS"))
            for i, (file_name, device_name, data) in enumerate(payloads):
                keep = filter_callback is None or filter_callback(
                    SimpleNamespace(file_name=file_name, device_name=device_name))
                events.append(("dosya", os.path.basename(device_name), keep))
                if keep:
                    target = os.path.join(backup_directory, file_name)
                    os.makedirs(os.path.dirname(target), exist_ok=True)
                    with open(target, "wb") as fh:
                        fh.write(data)
                progress_callback(100.0 * (i + 1) / len(payloads))

    return (FakeUsbmux, fake_create, FakeBackupService, FakeExc), events, state


class DeviceMode(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp(prefix="wa_dev_")
        cls.hist = fx.build_history(os.path.join(cls.tmp, "gecmis"))

    def test_filter_keeps_only_whatsapp(self):
        for app in ("whatsapp", "business"):
            for name in CHATSTORAGE_SET:
                fid = backup_file_id(WHATSAPP_DOMAINS[app], name)
                self.assertTrue(dev.keep_whatsapp_only(SimpleNamespace(file_name=f"X/Snapshot/{fid[:2]}/{fid}",
                                                                       device_name="")))
        self.assertTrue(dev.keep_whatsapp_only(SimpleNamespace(file_name="x", device_name="/a/ChatStorage.sqlite-wal")))
        self.assertFalse(dev.keep_whatsapp_only(SimpleNamespace(file_name=f"X/{SMS_ID[:2]}/{SMS_ID}",
                                                                device_name="/var/mobile/Library/SMS/sms.db")))

    def test_plug_in_acquire_and_recover_deleted_chats(self):
        fake, events, state = make_fake_device(self.hist["current"])
        out_root = tempfile.mkdtemp(dir=self.tmp)
        with mock.patch.object(dev, "_pmd3", return_value=fake), \
                mock.patch.dict(os.environ, {"HOME": self.hist["home"]}):
            out = main(["cihaz", "--out", out_root, "--password", fx.PASSWORD, "--case-no", "2026/USB-1",
                        "--formats", "json,pdf"])
        # Edinim: eşleştirme beklendi, parola bildirimi Türkçe karşılandı, SMS dosyası diske yazılmadı
        self.assertEqual(state["creates"], 2)
        self.assertNotIn(("islenmemis-bildirim", "com.apple.LocalAuthentication.ui.presented"), events)
        self.assertIn(("dosya", "sms.db", False), events)
        bdir = os.path.join(out, "0_cihaz_yedegi", fx.UDID)
        self.assertFalse(os.path.exists(os.path.join(bdir, SMS_ID[:2], SMS_ID)))
        self.assertTrue(os.path.exists(os.path.join(bdir, "Manifest.db")))

        with open(os.path.join(out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
            rep = json.load(fh)
        self.assertEqual(rep["device"]["Model"], "iPhone 17 (iPhone18,3)")
        self.assertIn("mobilebackup2", rep["device"]["Edinim yöntemi"])
        self.assertEqual(rep["summary"]["Karşılaştırılan önceki yedek"], 1)
        # Güncel veritabanında silmeler iz bırakmadan yapıldı: oyma bulamaz, önceki yedek geri getirir
        self.assertEqual(rep["summary"]["Kurtarılan – silinmiş mesaj (oyma)"], 0)
        msgs = [m for c in rep["chats"] for m in c["messages"]]
        rec = {m["text"]: m["recovery_label"] for m in msgs if m["recovered"]}
        for t in fx.EXPECT_DELETED_DB + fx.EXPECT_DELETED_WAL:
            self.assertEqual(rec.get(t), OLDER_DELETED, t)
        self.assertEqual(rec.get(fx.EXPECT_PREVIOUS), PREVIOUS)
        self.assertEqual(rec.get(fx.EXPECT_REVOKED), REVOKED)
        mehmet = [c for c in rep["chats"] if c["name"].startswith("SİLİNMİŞ SOHBET") and "Mehmet" in c["name"]]
        self.assertEqual(len(mehmet), 1)
        self.assertEqual(len(mehmet[0]["messages"]), 12)
        self.assertTrue(all(m["recovered"] for m in mehmet[0]["messages"]))
        self.assertTrue(any("Mehmet D." in m["sender"] for m in mehmet[0]["messages"]))
        live = [m for m in msgs if not m["recovered"]]
        self.assertEqual(len([m for m in live if m["text"] and "olağan" in m["text"]]), 60)
        roles = [e["rol"] for e in rep["evidence"]]
        self.assertTrue(any(r.startswith("Cihaz yedeği: Manifest.db") for r in roles))
        self.assertTrue(any(r.startswith("Önceki yedek 1") for r in roles))
        self.assertTrue(all(e["dogrulama"].startswith("BAŞARILI") for e in rep["evidence"]))

    def test_without_older_comparison_nothing_is_invented(self):
        out_root = tempfile.mkdtemp(dir=self.tmp)
        with mock.patch.dict(os.environ, {"HOME": self.hist["home"]}):
            out = main(["analyze", "--backup", self.hist["current"], "--out", out_root, "--onceki-yedek-yok",
                        "--formats", "json"])
        with open(os.path.join(out, "3_rapor", "WhatsApp_Rapor.json"), encoding="utf-8") as fh:
            rep = json.load(fh)
        self.assertFalse(any(m["recovered"] for c in rep["chats"] for m in c["messages"]))

    def test_usbmuxd_missing_gives_clear_error(self):
        class NoMux:
            @staticmethod
            async def list_devices():
                raise FakeExc.ConnectionFailedToUsbmuxdError("yok")

        with mock.patch.object(dev, "_pmd3", return_value=(NoMux, None, None, FakeExc)):
            with self.assertRaises(dev.DeviceError) as ctx:
                dev.acquire_from_device(tempfile.mkdtemp(dir=self.tmp), say=lambda *_: None, poll=0.01)
        self.assertIn("usbmuxd", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
