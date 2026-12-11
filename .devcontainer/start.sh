#!/usr/bin/env bash
# Автозапуск для GitHub Codespaces: поднимает весь проект (PostgreSQL + API).
# Вызывается автоматически при создании Codespace.
set -e
cd "$(dirname "$0")/.."

echo "==> GitHub Codespaces: сборка и запуск cleaning-agency-api"

# 1) Установка зависимостей (если ещё не установлены)
pip install --upgrade pip >/dev/null 2>&1 || true
pip install -q -r requirements.txt || true

# 2) Запуск ВСЕГО стека через Docker Compose (PostgreSQL + API)
if command -v docker >/dev/null 2>&1; then
  echo "==> Запускаю через Docker Compose (PostgreSQL + API)..."
  docker compose up --build -d || true
else
  echo "==> Docker недоступен — запускаю API локально (SQLite)..."
  python -m app.seed || true
  nohup python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 > /tmp/app.log 2>&1 &
fi

# 3) Ждём готовности
echo "==> Ожидаю готовности API..."
for i in $(seq 1 40); do
  if curl -sf http://localhost:8000/api/v1/health >/dev/null 2>&1; then
    echo "==> ГОТОВО! Сервер работает."
    echo "    Swagger:  http://localhost:8000/docs"
    echo "    Клиент:   http://localhost:8000/client/"
    echo "    Вход:     admin / admin123"
    exit 0
  fi
  sleep 2
done

echo "==> API не ответил. Логи:"
docker compose logs --tail=50 app 2>/dev/null || tail -50 /tmp/app.log 2>/dev/null || true
exit 0