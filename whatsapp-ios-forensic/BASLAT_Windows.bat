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
%PY% -m pip install --quiet --disable-pip-version-check -r requirements.txt
%PY% -m wa_forensic
