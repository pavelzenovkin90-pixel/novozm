@echo off
REM Новоз М - Запуск сервера

echo.
echo 🚜 ========================================
echo 🚜  ЗАПУСК СЕРВЕРА НОВОЗ М
echo 🚜 ========================================
echo.

cd /d "%~dp0"

echo 📁 Текущая папка: %cd%
echo.

if not exist "server\simple-server.js" (
    echo ❌ Ошибка: Файл server\simple-server.js не найден!
    echo.
    pause
    exit /b 1
)

echo ✅ Файл сервера найден
echo 🔄 Запуск сервера...
echo.

node server\simple-server.js

pause
