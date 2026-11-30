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
echo   Сервер доступен:
echo     на этом ПК:  https://localhost:8000/client/
echo     на телефоне (та же Wi-Fi сеть): https://192.168.1.70:8000/client/
echo     запасной по http: http://192.168.1.70:8001/client/
echo   Документация API (Swagger): https://localhost:8000/docs
echo   Логин демо: admin / admin123
echo.
echo   HTTPS с самоподписанным сертификатом: браузер покажет
echo   «Подключение не защищено» - нажмите «Дополнительно» - «Продолжить».
echo   Чтобы остановить сервер - закройте это окно или нажмите Ctrl+C
echo ==========================================================

REM HTTP-запасной на порту 8001 (отдельное окно)
if exist ".venv\Scripts\python.exe" (
    start "CleaningAgency HTTP 8001" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8001"
) else (
    start "CleaningAgency HTTP 8001" cmd /k "python -m uvicorn app.main:app --host 0.0.0.0 --port 8001"
)

REM HTTPS основной на порту 8000 (остаётся в этом окне)
if exist "ssl\key.pem" (
    %PY% -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --ssl-keyfile ssl\key.pem --ssl-certfile ssl\cert.pem
) else (
    echo   [ВНИМАНИЕ] Файлы сертификата ssl\key.pem / ssl\cert.pem не найдены.
    echo   Запускаю обычный HTTP на 8000. Для HTTPS сгенерируйте сертификат:
    echo   openssl req -x509 -newkey rsa:2048 -keyout ssl\key.pem -out ssl\cert.pem -days 3650 -nodes -subj "/CN=192.168.1.70" -addext "subjectAltName=IP:192.168.1.70,IP:127.0.0.1,DNS:localhost"
    %PY% -m uvicorn app.main:app --host 0.0.0.0 --port 8000
)

pause