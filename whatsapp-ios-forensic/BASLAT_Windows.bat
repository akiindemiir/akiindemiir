@echo off
chcp 65001 >nul
set PYTHONUTF8=1
cd /d "%~dp0"
set "PY=py -3"
%PY% --version >nul 2>nul || set "PY=python"
%PY% --version >nul 2>nul || (
  echo Python 3 bulunamadi.
  echo https://www.python.org/downloads/ adresinden kurun ve kurulumda "Add python.exe to PATH" kutusunu isaretleyin.
  pause
  exit /b 1
)
echo Gerekli kutuphaneler kontrol ediliyor...
%PY% -m pip install --quiet --disable-pip-version-check "cryptography>=41" "reportlab>=4.0" "python-docx>=1.1" "tzdata>=2024.1"
%PY% -m pip install --quiet --disable-pip-version-check "pymobiledevice3>=11.64,<12" || echo UYARI: USB kutuphanesi kurulamadi; yalnizca yedek ve dosya modlari calisir.
%PY% -m wa_forensic %*
if errorlevel 1 (
  echo.
  echo Program hata ile kapandi. Sorun tespiti raporu icin SORUN_TESPITI_Windows.bat dosyasini calistirin.
  pause
)
