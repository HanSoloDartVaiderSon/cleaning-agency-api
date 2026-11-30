@echo off
chcp 65001 >nul
title Cleaning Agency API - местный запуск (без интернета)
echo ==========================================================
echo   Запуск проекта "Клининговое агентство" локально
echo   База данных SQLite. Без интернета и без Docker.
echo ==========================================================
echo.

REM Переходим в папку скрипта (не важно, откуда запустили)
cd /d "%~dp0"

REM Используем локальный Python (venv), если он есть
if exist ".venv\Scripts\python.exe" (
    set "PY=.venv\Scripts\python.exe"
) else (
    set "PY=python"
)

echo [1/3] Проверяю зависимости...
%PY% -c "import fastapi, uvicorn, sqlalchemy, jwt, passlib" >nul 2>nul
if errorlevel 1 (
    echo.
    echo Зависимости не найдены. Установка из requirements.txt (нужен интернет ОДИН раз):
    %PY% -m pip install -r requirements.txt
    if errorlevel 1 (
        echo.
        echo [ОШИБКА] Не удалось установить зависимости. Проверьте Python и интернет при установке.
        pause
        exit /b 1
    )
)

echo [2/3] Подготавливаю базу данных (создаёт таблицы и демо-данные)...
%PY% -m app.seed

echo [3/3] Запускаю сервер...
echo.
echo   Сервер будет доступен:
echo     на этом ПК:  http://localhost:8000/client/
echo     на телефоне (та же Wi-Fi сеть): http://<ваш-IP>:8000/client/
echo   Документация API (Swagger): http://localhost:8000/docs
echo   Логин демо: admin / admin123
echo.
echo   Чтобы остановить сервер - закройте это окно или нажмите Ctrl+C
echo ==========================================================
%PY% -m uvicorn app.main:app --host 0.0.0.0 --port 8000

pause