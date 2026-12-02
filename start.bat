@echo off
chcp 65001 >nul
rem Запуск сайта-портфолио в Windows. Двойной клик по файлу.
rem Остановить — Ctrl+C в открывшемся окне.

cd /d "%~dp0"

if not defined PORT set PORT=8080

where python >nul 2>nul
if errorlevel 1 (
  echo Python не найден. Установите Python 3.10 или новее с python.org
  echo и при установке отметьте пункт "Add python.exe to PATH".
  pause
  exit /b 1
)

echo Сайт:    http://localhost:%PORT%/
echo Админка: http://localhost:%PORT%/admin
echo Остановить: Ctrl+C
echo.

python -u src\server.py
pause
