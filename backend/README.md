# Клининг Сервис — Backend (FastAPI API)

Бэкенд мобильного приложения клинингового агентства. FastAPI + PostgreSQL (Docker) + JWT-авторизация + Swagger.

## Возможности API

- **Auth**: регистрация, вход, получение профиля. JWT-токены, пароли в `bcrypt`.
- **Тарифы**: публичный список услуг с ценой за м² и минимальным заказом.
- **Заказы**: создание заказа, список (админ — все, клиент — свои), смена статуса (админ).
- **Сотрудники**: карточки персонала (админ).
- **Пользователи**: список аккаунтов (админ).
- Автоматическая документация **Swagger** на `/docs`.

## Быстрый запуск (локально)

### Вариант 1 — Docker (рекомендуется), БД поднимается сама

```bash
cp .env.example .env      # на Windows: copy .env.example .env
docker compose up --build
```

PostgreSQL и API запустятся вместе. Swagger: http://localhost:8000/docs

### Вариант 2 — без Docker (SQLite для тестов не нужен)

1. Создайте venv и установите зависимости:

```bash
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate  # Linux/macOS
pip install -r requirements.txt
```

2. Запустите:

```bash
python -m uvicorn app.main:app --reload
```

> Для работы с PostgreSQL нужно поднять БД (см. `docker-compose.yml`) и указать `DATABASE_URL` в `.env`.

## Настройка (.env)

Все переменные описаны в `.env.example`. Для локальной разработки `.env` добавлен в репозиторий (dev localhost).

| Переменная | Значение по умолчанию | Описание |
|---|---|---|
| `SECRET_KEY` | — | Секрет для подписи JWT |
| `DATABASE_URL` | postgres... | Строка подключения к БД |
| `ADMIN_USERNAME/ADMIN_PASSWORD` | admin/admin123 | Супер-пользователь, создаётся при старте |

## Демо-доступ

Вход: **admin / admin123**

## Запуск тестов

```bash
pip install -r requirements.txt
pytest
```

> Тесты настроены на SQLite (файл `test_cleaning.db`), поэтому не требуют Docker.

## Postman-коллекция

Файл `postman/CleaningAgency.postman_collection.json` — импортируйте в Postman:
`File → Import`. Коллекция содержит запросы: вход, регистрация, тарифы, создание заказа, смена статуса, сотрудники. Токен подставляется автоматически (переменная окружения коллекции).

## Структура

```
app/
  main.py          — создание приложения, подключение роутеров
  config.py        — настройки из .env
  database.py      — подключение к БД, сессии
  security.py      — JWT + хеширование паролей
  dependencies.py  — получение текущего пользователя (JWT)
  seed.py          — демо-данные (админ, тарифы, сотрудники)
  models/          — SQLAlchemy-модели
  schemas/         — Pydantic-схемы
  crud/            — операции с БД
  routers/         — API-маршруты (auth, tariffs, orders, staff, users)
tests/             — pytest
postman/           — коллекция запросов
docker-compose.yml — PostgreSQL + API
Dockerfile
.env.example / .env
```