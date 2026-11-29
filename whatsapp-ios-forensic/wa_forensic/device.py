"""USB ile takılan iPhone'u algılama ve WhatsApp verisini resmî yedek servisiyle edinme.

Jailbreak'siz bir iPhone'da WhatsApp'ın ChatStorage.sqlite dosyasına USB üzerinden ulaşmanın tek meşru yolu,
iTunes / Finder'ın da kullandığı ``com.apple.mobilebackup2`` (yedekleme) servisidir. Bu modül:

1. usbmuxd üzerinden telefonun takılmasını bekler,
2. eşleştirmeyi yapar (telefonda "Bu bilgisayara güvenilsin mi?" → Güven + parola),
3. cihaz kimlik bilgilerini (model, iOS, seri no, IMEI, UDID) okur,
4. yedekleme servisini başlatır; telefon yedeğin tamamını gönderir ama yalnızca WhatsApp / WhatsApp Business
   ChatStorage.sqlite(-wal/-shm) dosyaları ile yedeğin dizin dosyaları (Manifest.db, Info.plist ...) diske yazılır.

Telefon yedekleme sırasında tüm yedeği aktardığından süre, normal bir iTunes/Finder yedeğiyle aynıdır; disk
kullanımı ise yalnızca birkaç MB/GB (WhatsApp veritabanının boyutu) kadardır.
"""

from __future__ import annotations

import asyncio
import os
import re
import sys
import time

from .backup import CHATSTORAGE_SET, WHATSAPP_DOMAINS, backup_file_id

# WhatsApp'ın paylaşılan grup kapsayıcısı (güncel konum) ve uygulamanın kendi Documents klasörü (eski konum)
_LEGACY_DOMAINS = ("AppDomain-net.whatsapp.WhatsApp", "AppDomain-net.whatsapp.WhatsAppSMB")
KEEP_FILE_IDS = frozenset(
    [backup_file_id(d, n) for d in WHATSAPP_DOMAINS.values() for n in CHATSTORAGE_SET]
    + [backup_file_id(d, "Documents/" + n) for d in _LEGACY_DOMAINS for n in CHATSTORAGE_SET])
# Cihaz tarafı ad '/…/ChatStorage.sqlite' ya da '<alan>-ChatStorage.sqlite' biçiminde gelebilir.
_RX_DEVICE_PATH = re.compile(r"(^|[/\\-])ChatStorage\.sqlite(-wal|-shm)?$", re.IGNORECASE)

ACQUISITION_METHOD = ("USB üzerinden Apple mobilebackup2 servisiyle mantıksal edinim (iTunes/Finder yedeğiyle aynı "
                      "yöntem); yalnızca WhatsApp veritabanı dosyaları ve yedek dizini diske yazıldı")


class DeviceError(Exception):
    pass


def _pmd3():
    """pymobiledevice3 bileşenlerini yükler (yalnızca cihaz modunda gerekir)."""
    try:
        from pymobiledevice3 import exceptions, usbmux
        from pymobiledevice3.lockdown import create_using_usbmux
        from pymobiledevice3.services.mobilebackup2 import Mobilebackup2Service
    except ImportError as exc:  # pragma: no cover - kurulum hatası
        raise DeviceError("USB bağlantısı için 'pymobiledevice3' kütüphanesi gerekli. Başlatıcıyı yeniden çalıştırın "
                          "ya da 'pip install -r requirements.txt' komutunu verin.") from exc
    return usbmux, create_using_usbmux, Mobilebackup2Service, exceptions


def usbmux_help() -> str:
    if os.name == "nt":
        return ("Windows'ta iPhone sürücüsü (Apple Mobile Device Service) gerekir: Microsoft Store'dan 'Apple Aygıtları' "
                "(Apple Devices) uygulamasını ya da iTunes'u kurun, bilgisayarı yeniden başlatıp iPhone'u takın.")
    if sys.platform == "darwin":
        return "macOS'ta bu servis sistemle gelir; kabloyu değiştirip telefonun kilidini açarak yeniden deneyin."
    return ("Linux'ta usbmuxd hizmeti gerekir: 'sudo apt install usbmuxd' (ya da dağıtımınızın paketi) ve "
            "'sudo systemctl start usbmuxd'.")


def keep_whatsapp_only(backup_file) -> bool:
    """Yedek akışında yalnızca WhatsApp veritabanı dosyalarını diske yazdıran süzgeç."""
    name = os.path.basename(str(getattr(backup_file, "file_name", "") or "").replace("\\", "/"))
    if name in KEEP_FILE_IDS:
        return True
    return bool(_RX_DEVICE_PATH.search(str(getattr(backup_file, "device_name", "") or "")))


class TransferAudit:
    """Telefonun gönderdiği her dosyayı sayar; hangi dosyaların diske yazıldığını kayda geçirir.

    Edinim sonrası 'telefon WhatsApp veritabanını gönderdi mi?' sorusunu kesin olarak yanıtlamak içindir."""

    def __init__(self, keep_all: bool):
        self.keep_all = keep_all
        self.total = 0
        self.kept = []
        self.kept_files = []
        self.whatsapp_seen = []
        self.chatstorage_seen = []

    def __call__(self, backup_file) -> bool:
        self.total += 1
        file_name = str(getattr(backup_file, "file_name", "") or "")
        device_name = str(getattr(backup_file, "device_name", "") or "")
        keep = True if self.keep_all else keep_whatsapp_only(backup_file)
        entry = f"{device_name} -> {file_name}"
        if "chatstorage" in device_name.lower() or os.path.basename(file_name.replace("\\", "/")) in KEEP_FILE_IDS:
            self.chatstorage_seen.append(entry)
        if "whatsapp" in device_name.lower() and len(self.whatsapp_seen) < 40:
            self.whatsapp_seen.append(entry)
        if keep and (not self.keep_all or "chatstorage" in device_name.lower()):
            self.kept.append(entry)
            self.kept_files.append(file_name)
        return keep

    def summary(self) -> dict:
        return {
            "telefonun_gonderdigi_dosya": self.total,
            "diske_yazilan_whatsapp_dosyasi": len(self.kept) if not self.keep_all else "tam yedek",
            "chatstorage_akista_goruldu": bool(self.chatstorage_seen),
            "chatstorage_kayitlari": self.chatstorage_seen[:10],
            "whatsapp_ile_ilgili_ornek_dosyalar": self.whatsapp_seen[:15],
        }


def _version(ver, build) -> str:
    ver, build = str(ver or ""), str(build or "")
    return f"{ver} ({build})" if ver and build else ver or build


def device_info(lockdown) -> dict:
    v = dict(getattr(lockdown, "all_values", None) or {})
    product = v.get("ProductType", "")
    try:
        display = lockdown.display_name
    except Exception:
        display = None
    info = {
        "Cihaz adı": v.get("DeviceName"),
        "Model": f"{display} ({product})" if display else product,
        "iOS sürümü": _version(v.get("ProductVersion"), v.get("BuildVersion")),
        "Seri no": v.get("SerialNumber"),
        "UDID": v.get("UniqueDeviceID") or getattr(lockdown, "udid", None),
        "IMEI": v.get("InternationalMobileEquipmentIdentity"),
        "IMEI 2": v.get("InternationalMobileEquipmentIdentity2"),
        "Telefon no": v.get("PhoneNumber"),
        "Wi-Fi MAC": v.get("WiFiAddress"),
        "Bluetooth MAC": v.get("BluetoothAddress"),
        "Cihaz saat dilimi": v.get("TimeZone"),
        "Edinim yöntemi": ACQUISITION_METHOD,
    }
    return {k: str(val) for k, val in info.items() if val not in (None, "")}


def _progress_printer():
    state = {"last": -1.0, "t": 0.0}

    def cb(value):
        try:
            pct = float(value)
        except (TypeError, ValueError):
            return
        now = time.monotonic()
        if pct < 100 and pct - state["last"] < 0.5 and now - state["t"] < 2:
            return
        state["last"], state["t"] = pct, now
        filled = int(max(0.0, min(pct, 100.0)) / 100 * 30)
        sys.stdout.write(f"\r   Yedekleme: [{'#' * filled}{'.' * (30 - filled)}] {pct:5.1f}%")
        sys.stdout.flush()
        if pct >= 100:
            sys.stdout.write("\n")

    return cb


def _service_class(base, say):
    class TurkishBackupService(base):
        def _log_backup_notification(self, event):
            name = str((event or {}).get("Name", ""))
            if name.endswith("LocalAuthentication.ui.presented"):
                say("\n   iPhone yedekleme için parolanızı istiyor: lütfen telefonda ekran parolanızı girin.")
            elif name.endswith("LocalAuthentication.ui.dismissed"):
                say("   Parola ekranı kapandı; yedekleme sürüyor.")
            elif name.endswith("syncCancelRequest"):
                say("\n   Yedekleme telefondan iptal edildi.")
            else:
                parent = getattr(super(), "_log_backup_notification", None)
                if parent:
                    parent(event)

    return TurkishBackupService


async def _wait_for_devices(usbmux, exc, say, poll: float, timeout: float | None):
    announced = False
    start = time.monotonic()
    while True:
        try:
            devices = [d for d in await usbmux.list_devices() if getattr(d, "is_usb", True)]
        except exc.ConnectionFailedToUsbmuxdError:
            raise DeviceError("iPhone bağlantı servisine (usbmuxd) ulaşılamadı. " + usbmux_help()) from None
        if devices:
            return devices
        if not announced:
            say("iPhone bekleniyor… Telefonu USB kablosuyla bilgisayara takın ve kilidini açın.")
            announced = True
        if timeout is not None and time.monotonic() - start > timeout:
            raise DeviceError("Belirlenen sürede iPhone algılanmadı.")
        await asyncio.sleep(poll)


def _pick(devices, udid: str | None, choose):
    if udid:
        want = udid.replace("-", "").upper()
        for d in devices:
            if d.serial.replace("-", "").upper() == want:
                return d
        raise DeviceError(f"UDID {udid} olan cihaz bağlı değil. Bağlı cihazlar: {[d.serial for d in devices]}")
    if len(devices) == 1 or choose is None:
        return devices[0]
    return choose(devices)


async def _connect(create, exc, serial: str, say):
    say("Telefonda 'Bu bilgisayara güvenilsin mi?' sorusu çıkarsa 'Güven'e dokunup ekran parolanızı girin.")
    told_locked = False
    while True:
        try:
            return await create(serial=serial, autopair=True, pair_timeout=120, connection_type="USB")
        except exc.UserDeniedPairingError:
            raise DeviceError("Telefonda 'Güvenme' seçildi. Kabloyu çıkarıp yeniden takın ve 'Güven'e dokunun.") from None
        except exc.PasswordRequiredError:
            if not told_locked:
                say("Telefon kilitli: lütfen iPhone'un kilidini açın (ekran açık kalsın)…")
                told_locked = True
        except exc.PairingDialogResponsePendingError:
            say("Hâlâ onay bekleniyor: iPhone ekranındaki 'Güven' sorusunu yanıtlayın…")
        except exc.ConnectionFailedToUsbmuxdError:
            raise DeviceError("iPhone bağlantı servisine (usbmuxd) ulaşılamadı. " + usbmux_help()) from None
        except (exc.NoDeviceConnectedError, exc.ConnectionFailedError, exc.ConnectionTerminatedError):
            raise DeviceError("iPhone bağlantısı koptu. Kabloyu kontrol edip yeniden deneyin.") from None
        await asyncio.sleep(1.5)


async def _acquire(dest_root: str, say, udid: str | None, full_backup: bool, wait_timeout: float | None,
                   choose, poll: float, log, progress=None):
    usbmux, create, backup_cls, exc = _pmd3()
    devices = await _wait_for_devices(usbmux, exc, say, poll, wait_timeout)
    dev = _pick(devices, udid, choose)
    say(f"iPhone algılandı (UDID {dev.serial}). Bağlantı kuruluyor…")
    lockdown = await _connect(create, exc, dev.serial, say)
    async with lockdown:
        info = device_info(lockdown)
        say(f"Bağlandı: {info.get('Cihaz adı', '?')} – {info.get('Model', '?')} – iOS {info.get('iOS sürümü', '?')}")
        if log:
            log.log("Cihaz bağlandı ve eşleştirildi", **{k: v for k, v in info.items() if k != "Edinim yöntemi"})
        service_cls = _service_class(backup_cls, say)
        udid_dir = getattr(lockdown, "udid", None) or dev.serial
        audit, encrypted = await _run_backup(service_cls, lockdown, dest_root, full_backup, say, log, progress)
        backup_dir = _locate_backup_dir(dest_root, udid_dir)
        if not full_backup and not _has_whatsapp_payload(backup_dir, audit):
            say("WhatsApp veritabanı süzgeçli yedekte yok. Kesin sonuç için bir kez tam yedek alınıyor "
                "(daha uzun sürer ve yedeğin tamamı kadar disk kullanır)…")
            if log:
                log.log("Süzgeçli yedekte WhatsApp veritabanı yok; tam yedeğe geçiliyor")
            audit, encrypted = await _run_backup(service_cls, lockdown, dest_root, True, say, log, progress)
            backup_dir = _locate_backup_dir(dest_root, udid_dir)
    return backup_dir, info, encrypted


async def _run_backup(service_cls, lockdown, dest_root, keep_all, say, log, progress=None):
    async with service_cls(lockdown) as svc:
        encrypted = bool(await svc.get_will_encrypt())
        say("Yedek şifreleme açık: yedek, telefonda tanımlı yedek parolasıyla şifrelenecek." if encrypted else
            "Yedek şifreleme kapalı: yedek şifresiz alınacak.")
        say("Tam yedek alınıyor (tüm dosyalar diske yazılır)." if keep_all else
            "Yedekleme başlıyor. Telefonun tüm yedeği aktarılır (iTunes/Finder ile aynı süre); yalnızca WhatsApp "
            "dosyaları diske yazılır.")
        if log:
            log.log("Yedekleme başladı", sifreli=encrypted, kapsam="tam" if keep_all else "yalnızca WhatsApp",
                    hedef=dest_root)
        t0 = time.monotonic()
        audit = TransferAudit(keep_all=keep_all)
        await svc.backup(full=True, backup_directory=dest_root, progress_callback=progress or _progress_printer(),
                         filter_callback=audit)
    if log:
        log.log("Yedekleme bitti", sure_sn=round(time.monotonic() - t0, 1))
        log.log("Yedek akışı özeti", **audit.summary())
    if audit.total and not audit.chatstorage_seen and keep_all:
        say("UYARI: Telefon tam yedekte de WhatsApp veritabanını (ChatStorage.sqlite) gönderdiği görülmedi. WhatsApp'ın "
            "bu telefonda kurulu olduğundan ve en az bir kez açılıp numarayla etkinleştirildiğinden emin olun.")
    return audit, encrypted


def _locate_backup_dir(dest_root: str, udid_dir: str) -> str:
    backup_dir = os.path.join(dest_root, udid_dir)
    if os.path.isdir(backup_dir):
        return backup_dir
    cands = [os.path.join(dest_root, d) for d in os.listdir(dest_root)]
    cands = [c for c in cands if os.path.exists(os.path.join(c, "Manifest.plist"))
             or os.path.exists(os.path.join(c, "Snapshot", "Manifest.plist"))]
    if not cands:
        raise DeviceError("Yedekleme tamamlandı ama yedek klasörü bulunamadı.")
    return cands[0]


def _has_whatsapp_payload(backup_dir: str, audit) -> bool:
    names = set(KEEP_FILE_IDS) | {os.path.basename(f.replace("\\", "/")) for f in audit.kept_files}
    for _root, _dirs, files in os.walk(backup_dir):  # Snapshot/ dahil her derinlik
        if any(f in names for f in files):
            return True
    return False


def acquire_from_device(dest_root: str, say=print, udid: str | None = None, full_backup: bool = False,
                        wait_timeout: float | None = None, choose=None, poll: float = 1.5, log=None, progress=None):
    """iPhone takılana kadar bekler, eşleştirir ve WhatsApp verisini yedek servisiyle edinir.

    Dönüş: (yedek klasörü, cihaz bilgisi sözlüğü, yedek şifreli mi)
    """
    os.makedirs(dest_root, exist_ok=True)
    try:
        return asyncio.run(_acquire(dest_root, say, udid, full_backup, wait_timeout, choose, poll, log, progress))
    except DeviceError:
        raise
    except KeyboardInterrupt:
        raise
    except Exception as exc:  # kütüphane hatalarını anlaşılır mesaja çevir
        raise DeviceError(f"Cihazdan edinim başarısız: {type(exc).__name__}: {exc}") from exc


def wait_for_detach(serial: str, say=print, poll: float = 1.0):
    usbmux, _c, _b, _e = _pmd3()

    async def _run():
        told = False
        while any(d.serial.replace("-", "").upper() == serial.replace("-", "").upper()
                  for d in await usbmux.list_devices()):
            if not told:
                say("İşlem bitti. iPhone'u çıkarabilirsiniz; sıradaki cihaz bekleniyor.")
                told = True
            await asyncio.sleep(poll)

    asyncio.run(_run())
