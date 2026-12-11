#!/usr/bin/env bash
# Автозапуск для GitHub Codespaces: поднимает ВЕСЬ проект через Docker Compose
# (PostgreSQL + API на FastAPI). Порт 8000 автоматически пробрасывается GitHub.
set -e
cd "$(dirname "$0")/.."

echo "==> GitHub Codespaces: сборка и запуск cleaning-agency-api"
echo "==> docker compose up --build -d"
docker compose up --build -d

echo "==> Ожидание готовности..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:8000/api/v1/health >/dev/null 2>&1; then
    echo "==> Готово! API работает на http://localhost:8000"
    echo "    Swagger:  http://localhost:8000/docs"
    echo "    Клиент:   http://localhost:8000/client/"
    exit 0
  fi
  sleep 2
done

echo "==> API не ответил за отведённое время. Логи:"
docker compose logs --tail=50 app || true
exit 1