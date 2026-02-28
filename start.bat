@echo off
chcp 65001 >nul
title CLI BUS - Terminal Manager
color 0A

:: Batch dosyasının bulunduğu dizine git
cd /d "%~dp0"

echo.
echo  ╔═══════════════════════════════════════════════════════════╗
echo  ║                                                           ║
echo  ║   ⚡ CLI BUS - Terminal Manager                           ║
echo  ║                                                           ║
echo  ║   Terminal hazirlaniyor...                               ║
echo  ║                                                           ║
echo  ╚═══════════════════════════════════════════════════════════╝
echo.

:: Admin kontrolü
net session >nul 2>&1
if %errorLevel% == 0 (
    echo  [✓] Admin modu aktif
    echo.
) else (
    echo  [!] Admin yetkisi gerekiyor...
    echo  [!] UAC penceresi acilacak, 'Evet' diyerek devam edin.
    echo.
    
    :: Admin olarak yeniden başlat
    powershell -Command "Start-Process '%~f0' -Verb RunAs -WorkingDirectory '%~dp0'"
    exit /b
)

:: Mevcut dizini göster
echo  [i] Calisilan dizin: %cd%
echo.

:: Node_modules kontrolü
if not exist "node_modules" (
    echo  [i] Bagimliliklar yukleniyor...
    call npm install
    if errorlevel 1 (
        echo  [X] Bagimliliklar yuklenemedi!
        pause
        exit /b 1
    )
    echo.
)

echo  [i] Uygulama baslatiliyor...
echo.

:: Uygulamayı başlat
call npm start

if errorlevel 1 (
    echo.
    echo  [X] Uygulama hata ile kapandi.
)

echo.
echo  [i] Uygulama kapatildi.
echo.
pause
