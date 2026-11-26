@echo off
rem iPhone takildiginda otomatik algilar, WhatsApp verisini ceker ve raporlar; her cihazdan sonra siradakini bekler.
rem Gerekli: Microsoft Store'dan "Apple Aygitlari" (Apple Devices) ya da iTunes (iPhone surucusu icin).
call "%~dp0BASLAT_Windows.bat" cihaz --surekli
pause
