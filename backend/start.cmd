@echo off
chcp 65001 >nul
echo ==============================================
echo   Клининг Сервис - запуск backend (учебный)
echo ==============================================
echo.

REM Убеждаемся, что мы в папке backend
cd /d "%~dp0"

if not exist .env (
  echo [1/4] Создаю .env из .env.example...
  copy .env.example .env >nul
) else (
  echo [1/4] .env уже есть
)

echo [2/4] Проверяю Python...
where python >nul 2>nul
if errorlevel 1 (
  echo Python не найден. Установите Python 3.10+ с python.org и включите его в PATH.
  pause
  exit /b 1
)

if not exist venv (
  echo [3/4] Создаю виртуальное окружение и ставлю зависимости...
  python -m venv venv
  call venv\Scripts\activate.bat
  pip install -r requirements.txt
) else (
  call venv\Scripts\activate.bat
  echo [3/4] venv готов
)

echo [4/4] Запускаю сервер...
echo Swagger будет на http://localhost:8000/docs
echo.

python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

pause