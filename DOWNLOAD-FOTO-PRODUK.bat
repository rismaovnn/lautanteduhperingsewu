@echo off
cd /d "%~dp0"
echo Mengunduh 28 foto produk resmi Yamaha...
powershell -NoProfile -ExecutionPolicy Bypass -File "tools\download-foto-produk.ps1"
echo.
pause
