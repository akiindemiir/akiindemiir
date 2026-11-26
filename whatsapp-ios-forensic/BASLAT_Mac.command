#!/bin/bash
# macOS: çift tıklayarak çalıştırın. Mevcut iTunes/Finder yedeklerinin okunabilmesi için Terminal'e
# "Tam Disk Erişimi" verin (Sistem Ayarları > Gizlilik ve Güvenlik > Tam Disk Erişimi > Terminal).
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 bulunamadı. https://www.python.org/downloads/ adresinden kurun."
  read -r -p "Kapatmak için Enter'a basın..."
  exit 1
fi
pipi() { python3 -m pip install --user --quiet --disable-pip-version-check "$@" 2>/dev/null \
  || python3 -m pip install --quiet --disable-pip-version-check --break-system-packages "$@"; }
echo "Gerekli kütüphaneler kontrol ediliyor..."
pipi "cryptography>=41" "reportlab>=4.0" "python-docx>=1.1" "tzdata>=2024.1"
pipi "pymobiledevice3>=11.64,<12" || echo "UYARI: USB kütüphanesi kurulamadı; yalnızca yedek ve dosya modları çalışır."
python3 -m wa_forensic "$@"
read -r -p "Kapatmak için Enter'a basın..."
