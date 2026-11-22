#!/bin/bash
# macOS: çift tıklayarak çalıştırın. İlk seferde Terminal'e "Tam Disk Erişimi" vermeniz gerekebilir
# (Sistem Ayarları > Gizlilik ve Güvenlik > Tam Disk Erişimi > Terminal), aksi halde macOS
# ~/Library/Application Support/MobileSync/Backup klasörünün okunmasına izin vermez.
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 bulunamadı. https://www.python.org/downloads/ adresinden kurun."
  read -r -p "Kapatmak için Enter'a basın..."
  exit 1
fi
echo "Gerekli kütüphaneler kontrol ediliyor..."
python3 -m pip install --user --quiet --disable-pip-version-check -r requirements.txt 2>/dev/null \
  || python3 -m pip install --quiet --disable-pip-version-check --break-system-packages -r requirements.txt
python3 -m wa_forensic
read -r -p "Kapatmak için Enter'a basın..."
