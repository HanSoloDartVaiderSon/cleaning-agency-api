# Клининг Сервис — Backend (FastAPI API)

REST API для мобильного приложения клинингового агентства: тарифы, заказы, сотрудники, пользователи и отчёты. Проект разработан на **Python 3.12**, **FastAPI**, **SQLAlchemy 2**, **PostgreSQL** и запускается в **Docker Compose**.

## Возможности

- Регистрация и вход по логину и паролю; пароли хранятся в виде bcrypt-хэша (passlib).
- Аутентификация по JWT (access token, HS256); защищённые маршруты читают пользователя из токена.
- Роли `admin` и `client`: администратор видит все заказы, меняет статусы и смотрит справочники; клиент — только свои заказы.
- Каталог тарифов: цена за м², минимальная стоимость заказа, описание, иконка.
- Заказы: создание с автоматическим расчётом стоимости `price = max(area × per_m2, min_price)` и назначением наименее загруженного сотрудника; смена статуса (`Ожидает`, `В работе`, `Завершён`, `Отменён`).
- Сотрудники: карточки с ролью, рейтингом и числом выполненных заказов.
- Автонаполнение демо-данными при старте (seed): администратор, 5 тарифов, 4 сотрудника.
- Автоматическая документация Swagger / OpenAPI на `/docs`.
- Автотесты pytest (8 тестов, работают без Docker на SQLite) и Postman-коллекция с проверками.

## Технологии

| Категория | Технологии |
| --- | --- |
| Язык и сервер | Python 3.12, FastAPI 0.111, Uvicorn 0.30 |
| База данных | PostgreSQL 16 (Docker), SQLAlchemy 2.0, psycopg2 |
| Валидация и настройки | Pydantic 2.7, pydantic-settings |
| Авторизация | python-jose (JWT, HS256), passlib[bcrypt], OAuth2PasswordBearer |
| Документация | Swagger UI / OpenAPI (`/docs`, `/redoc`, `/openapi.json`) |
| Проверки | pytest 8, httpx / TestClient, Postman |
| Инфраструктура | Docker, Docker Compose |

## Требования

- **Docker** с `docker compose` (Docker Desktop на Windows/macOS либо Docker Engine с плагином Compose на Linux) — для запуска одной командой.
- Либо **Python 3.12** и запущенный PostgreSQL — для запуска без Docker.
- Свободные порты `8000` (API) и `5432` (PostgreSQL) либо исправленные значения в `.env` и `docker-compose.yml`.
- Команды ниже выполняются из каталога `backend/`.

## Быстрый запуск

### Вариант 1 — Docker Compose (рекомендуется)

```bash
git clone https://github.com/HanSoloDartVaiderSon/cleaning-agency-api.git
cd cleaning-agency-api/backend
cp .env.example .env      # Windows: copy .env.example .env
docker compose up --build
```

PostgreSQL и API поднимутся вместе; API дождётся готовности базы (`healthcheck`). После запуска:

- API: **http://localhost:8000**
- Swagger UI: **http://localhost:8000/docs**
- ReDoc: **http://localhost:8000/redoc**
- Демо-вход: **admin / admin123**

> Файл `.env` в репозиторий не коммитится. Значения в `.env.example` — демонстрационные (dev/localhost): перед реальным использованием замените `SECRET_KEY`, пароли БД и администратора. Внутри Docker-сети `docker-compose.yml` сам подставляет `DATABASE_URL` с хостом `db`.

### Вариант 2 — без Docker (venv + PostgreSQL в Docker)

```bash
docker compose up -d db        # только база данных
python -m venv venv
venv\Scripts\activate          # Windows  |  source venv/bin/activate  (Linux/macOS)
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Приложение читает `.env` из каталога `backend/`, где `DATABASE_URL` указывает на `localhost:5432`. Таблицы создаются автоматически при старте (`Base.metadata.create_all`), демо-данные добавляются seed-функцией.

## Конфигурация .env

Шаблон — `backend/.env.example`, переменные читает `app/config.py` через pydantic-settings.

| Группа | Переменные | Назначение |
| --- | --- | --- |
| Приложение | `HOST`, `PORT`, `CORS_ORIGINS` | Адрес и порт Uvicorn, разрешённые источники CORS (`*` или список через запятую) |
| JWT | `SECRET_KEY`, `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | Подпись и время жизни access-токена (по умолчанию 60 минут) |
| База данных | `DATABASE_URL` | Строка подключения SQLAlchemy (`postgresql+psycopg2://…`) |
| Демо-администратор | `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Учётная запись, создаваемая при первом старте |

Пример для локального запуска:

```dotenv
SECRET_KEY=change-me-to-a-long-random-string
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
DATABASE_URL=postgresql+psycopg2://cleaning:cleaning123@localhost:5432/cleaning_agency
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
ADMIN_NAME=Администратор
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=*
```

Сгенерировать длинный случайный секрет: `openssl rand -hex 32` (или `python -c "import secrets; print(secrets.token_hex(32))"`).

## Docker Compose

Файл: `backend/docker-compose.yml`. Сервисы: `db` (PostgreSQL 16-alpine, порт `5432`, том `pgdata`) и `backend` (сборка из `Dockerfile`, порт `8000`).

```bash
# Запуск API и БД
docker compose up --build

# Запуск в фоне
docker compose up --build -d

# Состояние контейнеров
docker compose ps

# Логи
docker compose logs -f backend
docker compose logs -f db

# Остановка без удаления данных
docker compose down
```

**Не используйте `docker compose down -v`, если хотите сохранить базу:** команда удаляет том `pgdata` с данными PostgreSQL.

## API

Публичные маршруты доступны без токена, защищённые требуют заголовок `Authorization: Bearer <accessToken>`. Полное описание запросов и ответов — в Swagger UI на `/docs`.

| Метод | Маршрут | Назначение | Авторизация |
| --- | --- | --- | --- |
| `GET` | `/` | Проверка работоспособности API | Нет |
| `POST` | `/auth/register` | Регистрация пользователя (роль по умолчанию `client`) | Нет |
| `POST` | `/auth/login` | Вход по логину и паролю (form-urlencoded), выдача JWT | Нет |
| `GET` | `/auth/me` | Профиль текущего пользователя | Bearer JWT |
| `GET` | `/tariffs/` | Список тарифов | Нет |
| `GET` | `/orders/` | Заказы: администратор видит все, клиент — только свои | Bearer JWT |
| `POST` | `/orders/` | Создать заказ (расчёт цены и назначение сотрудника) | Bearer JWT |
| `PATCH` | `/orders/{order_id}/status` | Сменить статус заказа | Bearer JWT, роль `admin` |
| `GET` | `/staff/` | Список сотрудников | Bearer JWT, роль `admin` |
| `GET` | `/users/` | Список пользователей | Bearer JWT, роль `admin` |

### Пример входа

```bash
curl -X POST http://localhost:8000/auth/login \
  -d 'username=admin&password=admin123'
```

Успешный ответ:

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "username": "admin",
  "full_name": "Администратор",
  "role": "admin"
}
```

### Регистрация

```bash
curl -X POST http://localhost:8000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"username":"client1","password":"pass123","full_name":"Иван Клиент"}'
```

### Профиль и список тарифов

```bash
curl http://localhost:8000/auth/me \
  -H 'Authorization: Bearer ACCESS_TOKEN'

curl http://localhost:8000/tariffs/
```

### Создание заказа и смена статуса

```bash
curl -X POST http://localhost:8000/orders/ \
  -H 'Authorization: Bearer ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"tariff_id":1,"area":40}'

curl -X PATCH http://localhost:8000/orders/1/status \
  -H 'Authorization: Bearer ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"status":"В работе"}'
```

## Обработка ошибок

Ошибки возвращаются в формате FastAPI:

```json
{ "detail": "Неверный логин или пароль" }
```

| Код | Когда возникает |
| --- | --- |
| `400` | Недопустимый статус заказа (разрешены только `Ожидает`, `В работе`, `Завершён`, `Отменён`) |
| `401` | Неверный логин/пароль, отсутствует или истёк токен, пользователь неактивен |
| `403` | Недостаточно прав (маршрут только для администратора) |
| `404` | Тариф или заказ не найден |
| `409` | Пользователь с таким логином уже существует |
| `422` | Ошибка валидации тела запроса (Pydantic) |

## Проверки и тестирование

```bash
# Автотесты (SQLite, Docker не нужен)
pip install -r requirements.txt
pytest -v
```

`tests/test_api.py` содержит 8 тестов: корневой маршрут, неверный вход, публичные тарифы, регистрация, создание заказа и расчёт цены, смена статуса, доступ к сотрудникам только для администратора, профиль по токену. При запуске тесты создают отдельную базу `test_cleaning.db`, пересоздают схему и наполняют демо-данными.

**Postman-коллекция:** `postman/CleaningAgency.postman_collection.json` (описание — в `postman/README.md`). 14 запросов в 6 папках: регистрация, вход, профиль, тарифы, заказы (создание, список, смена и проверка недопустимого статуса), сотрудники, пользователи, а также негативные кейсы (401 без токена и с неверным паролем, 404 для несуществующего тарифа). В каждом запросе есть Tests-проверки; токен, `tariffId` и `orderId` подставляются автоматически. Для прогона: Postman → Import → Run collection.

## Структура приложения

```text
backend/
├── .env.example                # Шаблон переменных окружения (сам .env не коммитится)
├── Dockerfile                  # Образ Python 3.12 + Uvicorn
├── docker-compose.yml          # PostgreSQL 16 + API
├── requirements.txt            # Зависимости Python
├── app/
│   ├── main.py                 # Создание FastAPI, CORS, подключение роутеров, seed при старте
│   ├── config.py               # Настройки из .env (pydantic-settings)
│   ├── database.py             # Engine, SessionLocal, get_db
│   ├── security.py             # JWT (создание/проверка), bcrypt-хэширование паролей
│   ├── dependencies.py         # get_current_user, get_current_admin
│   ├── seed.py                 # Демо-данные: администратор, тарифы, сотрудники
│   ├── models/models.py        # SQLAlchemy-модели User, Tariff, StaffMember, Order
│   ├── schemas/schemas.py      # Pydantic-схемы запросов и ответов
│   ├── crud/crud.py            # Операции с БД, расчёт цены заказа, назначение сотрудника
│   └── routers/                # auth, tariffs, orders, staff, users
├── tests/
│   ├── conftest.py
│   └── test_api.py             # pytest: 8 тестов
└── postman/
    ├── CleaningAgency.postman_collection.json
    └── README.md               # Сценарий и описание проверок коллекции
```

## Частые проблемы

**`connection refused` на `localhost:5432`.** База не запущена или порт занят. Проверьте `docker compose ps` и логи `docker compose logs db`; при необходимости поменяйте внешний порт в `docker-compose.yml`.

**Backend в Docker не видит базу.** Внутри контейнера хост базы — `db`, а не `localhost`. Это уже учтено в `docker-compose.yml` (переменная `DATABASE_URL` для сервиса `backend`); при ручном запуске контейнера задайте её сами.

**`401 Неверный или истёкший токен`.** Токен живёт `ACCESS_TOKEN_EXPIRE_MINUTES` минут. Выполните вход заново и подставьте новый `access_token`.

**`403 Требуются права администратора`.** Маршрут `/staff/`, `/users/` и смена статуса доступны только роли `admin`. Войдите как `admin` (или создайте администратора, передав `"role":"admin"` при регистрации).

**`409 Пользователь уже существует`.** Логин занят — используйте другой или войдите под существующим.

**Порт 8000 занят.** Остановите другой процесс или измените проброс порта в `docker-compose.yml` (`"8001:8000"`) и `PORT` в `.env`.

## Примечания по безопасности

- Не коммитьте `.env` с реальными секретами: в репозитории только шаблон `.env.example`. Для production используйте отдельные длинные случайные `SECRET_KEY` и пароли.
- Пароли пользователей хранятся только как bcrypt-хэши и не возвращаются API.
- JWT подписывается HS256; в production используйте HTTPS и короткое время жизни токена.
- `CORS_ORIGINS=*` удобен для локальной разработки; для production перечислите конкретные домены.
- Демо-доступ `admin / admin123` предназначен только для проверки и демонстрации.
