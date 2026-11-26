@echo off
rem Bir rapor klasorunun butunlugunu dogrular: klasoru bu dosyanin uzerine surukleyip birakin.
if "%~1"=="" (
  echo Kullanim: WhatsApp_Adli_Rapor_... klasorunu bu dosyanin uzerine surukleyip birakin.
  pause
  exit /b 1
)
call "%~dp0BASLAT_Windows.bat" dogrula "%~1"
pause
