@echo off
chcp 65001 >nul
echo Запуск локального сервера "Клининг Сервис"...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Запуск-локальный-сервер.ps1"
echo.
echo Приложение открыто. Локальный сервер работает на http://localhost:8090
echo Чтобы остановить сервер, закройте окно "python" в панели задач.
pause
