# Клининговое агентство API

REST API для мобильного приложения, которое цифровизирует процессы клинингового агентства:
тарифы на уборку, заказы с адресом и клиентом, назначение исполнителей, статусы и расписание по датам.
Проект выполнен в рамках **МДК.05.02 «Разработка приложений»**.

## 🚀 Живая демонстрация (GitHub Pages)

Проект публикуется на бесплатном хостинге GitHub Pages — открывается из любого браузера без запуска сервера:

- **Страница проекта (лендинг):** https://hansolodartvaiderson.github.io/cleaning-agency-api/
- **Мобильный клиент (демо интерфейса):** https://hansolodartvaiderson.github.io/cleaning-agency-api/client/
- **Презентация к защите:** https://hansolodartvaiderson.github.io/cleaning-agency-api/presentation/presentation.html

## ☁️ Запустить сервер одним кликом (GitHub Codespaces)

> ### ▶️ НАЖМИТЕ СЮДА, ЧТОБЫ ЗАПУСТИТЬ СЕРВЕР:
>
> [**☁️ Запустить сервер — GitHub Codespaces**](https://github.com/HanSoloDartVaiderSon/cleaning-agency-api/codespaces)
>
> Один клик → GitHub создаст облачный сервер, сам поднимет PostgreSQL и API → вкладка с сайтом откроется сама.

Живой сервер с базой данных запускается **прямо на GitHub, без установки программ на ПК**:

1. Нажмите кнопку выше (или откройте репозиторий → зелёная **`Code`** → вкладка **`Codespaces`** → **`Create codespace on main`**).
2. GitHub создаст облачную среду, сам соберёт и запустит проект (PostgreSQL + API). **Подождите 1–3 минуты.**
3. Когда сервер запустится, вкладка с сайтом откроется автоматически. При необходимости откройте порт `8000` → **Open in Browser**.
4. Вход: **login `admin` / password `admin123`**.

> Это облачный сервер GitHub — адрес открывается на любом устройстве, в любой сети. Конфиг лежит в `.devcontainer/` и запускается автоматически.

## Для чего это нужно

Агентству нужен единый инструмент, чтобы вести прайс-лист, принимать заказы и распределять
работу между клинерами без бумажных журналов и перезвонов. Приложение даёт оператору и клинеру
одну точку: тарифы, создание заказа с адресом и датой, отслеживание статуса
(новый → в работе → выполнен/отменён) и расписание заказов по дням.

## Какие проблемы решает

- разрозненные тарифы и цены — теперь один прайс-лист в БД;
- потеря заказов и адресов — заказы хранятся централизованно;
- нет единого статуса выполнения — понятный конвейер `new → in_progress → done`;
- сложно увидеть нагрузку на дату — фильтрация заказов по дате;
- отсутствие разграничения прав — роли оператора и администратора, JWT-авторизация.

## Стек

| Слой | Технология |
|------|-----------|
| Язык | Python 3.12, TypeScript-подобная типизация через Pydantic |
| Веб-фреймворк | FastAPI 0.115 + Uvicorn |
| База данных | PostgreSQL 16 (Docker), ORM SQLAlchemy 2 |
| Валидация | Pydantic v2 (аналог Zod в эталоне) |
| Авторизация | JWT (access + refresh), Passlib/bcrypt |
| Документация | Swagger / OpenAPI (интерактивная `/docs`) |
| Фронтенд | Мобильный клиент: один HTML-файл (JS + Fetch) |
| Проверки | pytest, HTTP-клиент httpx/TestClient |
| API-проверка | Коллекция Postman (`postman/`) |

## Требования

- **Python 3.12** и установленные зависимости из `requirements.txt`.
- **Docker Desktop** — для базы данных **PostgreSQL 16** (см. `docker-compose.yml`).
- Свободные порты `5432` (БД) и `8000` (или укажите свои в `.env`).

## Как поднять проект

> База данных (PostgreSQL) поднимается через **Docker**. Сам API можно
> запускать локально (см. ниже) или тоже в контейнере (`docker compose up`).

```bash
# 1. Клонируйте репозиторий
git clone https://github.com/HanSoloDartVaiderSon/cleaning-agency-api.git
cd cleaning-agency-api

# 2. Запустите PostgreSQL в Docker (порт 5432 на localhost)
docker compose up -d db
docker compose ps
# Дождитесь статуса healthy

# 3. Создайте виртуальное окружение и установите зависимости
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate
pip install -r requirements.txt

# 4. Настройте окружение: в репозитории уже лежит рабочий .env для localhost,
#    дополнительно ничего делать не нужно (можно скопировать .env.example в .env)

# 5. Инициализируйте БД и заполните демо-данными (тарифы + админ)
python -m app.seed

# 6. Запустите API
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
# или
python -m app.main
```

После запуска:

- **API:** <http://localhost:8000>
- **Swagger UI:** <http://localhost:8000/docs>
- **OpenAPI JSON:** <http://localhost:8000/openapi.json>
- **Мобильный клиент (демо):** <http://localhost:8000/client/>

По умолчанию создаётся администратор: **login `admin`, password `admin123`**
(обязательно смените в проде).

## Запуск с HTTPS (рекомендуется для показа с телефона)

Мобильные браузеры (Яндекс, Chrome, Edge) сами переключают `http` на `https`,
из-за чего по обычному `http://IP:8000` появляется ошибка «Сайт отправил недействительный ответ».
Чтобы ссылка открывалась без ошибок, запустите сервер по HTTPS (самоподписанный сертификат):

```bash
# 1. Сгенерируйте сертификат (openssl уже есть в Git for Windows)
openssl req -x509 -newkey rsa:2048 -keyout ssl\key.pem -out ssl\cert.pem -days 3650 -nodes -subj "/CN=192.168.1.70" -addext "subjectAltName=IP:192.168.1.70,IP:127.0.0.1,DNS:localhost"

# 2. Запустите uvicorn с ключами сертификата
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --ssl-keyfile ssl\key.pem --ssl-certfile ssl\cert.pem
```

Адреса после запуска:

- **Мобильный клиент (с телефона в той же Wi-Fi):** <https://192.168.1.70:8000/client/>
- **Swagger:** <https://192.168.1.70:8000/docs>
- **На этом ПК:** <https://localhost:8000/client/>
- **Запасной адрес по http (порт 8001):** <http://192.168.1.70:8001/client/>

⚠️ Сертификат самоподписанный, поэтому при первом открытии браузер покажет
«Подключение не защищено» — нажмите **«Дополнительно» → «Продолжить»** один раз.
Это не ошибка соединения: после подтверждения клиент откроется, автопереключение
`http→https` больше не мешает. Ссылка <https://192.168.1.70:8000/client/>
открывается на телефоне без каких-либо настроек браузера.

## Приложение для Android (APK)

Чтобы открывать клиент на телефоне без браузера и без ручного подтверждения сертификата,
скачайте готовое приложение (обёртка WebView):

- **Скачать APK (0,3 МБ):** <https://github.com/HanSoloDartVaiderSon/cleaning-agency-api/releases/download/v1.0.0/CleaningAgency-v1.0.0.apk>
- **Страница релиза:** <https://github.com/HanSoloDartVaiderSon/cleaning-agency-api/releases/tag/v1.0.0>

Как пользоваться:

1. Откройте ссылку на телефоне (Android 7.0+) и скачайте файл `CleaningAgency-v1.0.0.apk`.
2. Нажмите на скачанный файл — телефон спросит разрешение на установку из неизвестных источников, подтвердите.
3. Откройте приложение „Клининг Агентство“. Оно само откроет клиент по HTTPS
   (сертификат проекта вшит внутрь приложения — предупреждений нет),
   а если HTTPS недоступен — автоматически переключится на запасной HTTP-порт 8001.

Важно: телефон и ПК должны быть в одной Wi-Fi сети, ПК включён и сервер запущен (`start.cmd`).
Логин: **admin / admin123**.

Исходный код приложения лежит в репозитории (папка `android-app/` на ветке `main`),
собирается стандартным `gradle assembleRelease`.

## Запуск через Docker (весь стек)

Если Docker установлен, API и база PostgreSQL собираются и запускаются одной командой:

```bash
docker compose up --build -d
```

- `db` — PostgreSQL 16 (том `db_data`).
- `app` — FastAPI-приложение.

Данные сохраняются в именованных томах. Пароль админа по умолчанию
`admin123` (в проде переопределите через `SECRET_KEY`).

## Как запустить тесты

```bash
pytest -q
```

Тесты покрывают регистрацию, вход, конфликт логина, защиту маршрутов,
CRUD тарифов (с проверкой роли) и полный цикл заказа. `conftest.py` использует
отдельную временную БД, не трогая рабочую.

## Как проверить API в Postman

1. Запустите сервер: `python -m uvicorn app.main:app --port 8000`
2. В Postman: **Import** → выберите `postman/CleaningAgency.postman_collection.json`
3. Убедитесь, что переменная `baseUrl = http://localhost:8000/api/v1`
4. Выполняйте запросы по порядку (начните с «1. Здоровье», затем «2. Регистрация»).

## Конфигурация .env

В репозитории лежит **общий `.env` для локальной разработки (localhost)**,
публикуемый в Git по требованиям защиты проекта. Он сразу работает:
`docker compose up -d db` поднимает PostgreSQL, приложение подключается
к нему через `DATABASE_URL`. Шаблон всех переменных — в `.env.example`,
приложение читает их через `pydantic-settings` и валидирует при старте.

| Группа | Переменные | Назначение |
|--------|-----------|------------|
| Приложение | `APP_NAME`, `APP_ENV`, `DEBUG`, `API_V1_PREFIX`, `APPLICATION_PORT`, `APPLICATION_URL`, `ALLOWED_ORIGIN` | Режим, порт, префикс API, разрешённый origin |
| База данных (Docker) | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `DATABASE_URL` | PostgreSQL в Docker и строка подключения |
| Безопасность | `SECRET_KEY`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS` | Подпись JWT и время жизни токенов |
| Пагинация | `DEFAULT_PAGE`, `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE` | Настройки списков |

Генерация длинного случайного секрета для прода:

```bash
openssl rand -hex 32
```

## API

Полное описание запросов, ответов и схем — в Swagger UI на `/docs`.

| Метод | Маршрут | Назначение | Авторизация |
|-------|---------|-----------|-------------|
| `GET` | `/api/v1/health` | Проверка работоспособности и БД | Нет |
| `POST` | `/api/v1/auth/register` | Регистрация пользователя | Нет |
| `POST` | `/api/v1/auth/login` | Вход (form: username, password) | Нет |
| `POST` | `/api/v1/auth/refresh` | Обновить access-токен | Refresh cookie |
| `POST` | `/api/v1/auth/logout` | Выход | Cookie |
| `GET` | `/api/v1/auth/me` | Свой профиль | Access JWT |
| `GET` | `/api/v1/users/me` | Свой профиль | Access JWT |
| `PATCH` | `/api/v1/users/me` | Обновить профиль | Access JWT |
| `PATCH` | `/api/v1/users/me/password` | Сменить пароль | Access JWT |
| `GET` | `/api/v1/users` | Список пользователей (поиск) | Access JWT |
| `GET` | `/api/v1/tariffs` | Список тарифов | Нет |
| `GET` | `/api/v1/tariffs/:id` | Один тариф | Нет |
| `POST` | `/api/v1/tariffs` | Создать тариф | Admin |
| `PATCH` | `/api/v1/tariffs/:id` | Изменить тариф | Admin |
| `DELETE` | `/api/v1/tariffs/:id` | Удалить тариф | Admin |
| `GET` | `/api/v1/orders` | Список заказов (пагинация, `?date=`, `?status=`) | Access JWT |
| `POST` | `/api/v1/orders` | Создать заказ | Access JWT |
| `GET` | `/api/v1/orders/:id` | Один заказ | Access JWT |
| `PATCH` | `/api/v1/orders/:id` | Изменить заказ | Access JWT |
| `PATCH` | `/api/v1/orders/:id/status` | Сменить статус | Access JWT |
| `DELETE` | `/api/v1/orders/:id` | Удалить заказ | Access JWT |

### Пример регистрации

```bash
curl -i -X POST http://localhost:8000/api/v1/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "login": "alex_demo",
    "email": "alex_demo@example.com",
    "name": "Александр",
    "phone": "+7 900 123-45-67",
    "password": "Password123!"
  }'
```

Ответ содержит `accessToken`. Refresh-токен записывается в `HttpOnly`-cookie.

### Пример входа

```bash
curl -i -c cookies.txt \
  -X POST http://localhost:8000/api/v1/auth/login \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'username=alex_demo&password=Password123!'
```

### Создание заказа

```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H 'Authorization: Bearer ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "client_name": "Ирина",
    "client_phone": "+7 999 123-45-67",
    "address": "ул. Ленина, 12, кв. 34",
    "tariff_id": 1,
    "due_date": "2026-12-05"
  }'
```

Статусы заказа: `new` (новый), `in_progress` (в работе), `done` (выполнен), `cancelled` (отменён).

### Список заказов с фильтром по дате

```bash
curl 'http://localhost:8000/api/v1/orders?page=1&page_size=20&date=2026-12-05' \
  -H 'Authorization: Bearer ACCESS_TOKEN'
```

## Обработка ошибок

API использует стандартный формат FastAPI:

```json
{ "detail": "Тариф не найден" }
```

Коды: `400` — неверный ввод, `401` — нет/неверная авторизация, `403` — недостаточно прав,
`404` — ресурс отсутствует, `409` — конфликт данных (занятый логин/email), `422` — ошибки валидации Pydantic.

## Структура приложения

```
cleaning-agency-api/
├── .env.example            # шаблон переменных окружения
├── .env                    # общий конфиг для localhost (публикуется в Git)
├── docker-compose.yml      # PostgreSQL 16 + API в Docker
├── requirements.txt        # зависимости Python
├── app/
│   ├── main.py             # точка входа, Swagger, роутеры
│   ├── config.py           # конфигурация (pydantic-settings)
│   ├── database.py         # SQLAlchemy engine и сессия
│   ├── security.py         # хеширование паролей и JWT
│   ├── dependencies.py     # зависимости FastAPI (текущий пользователь, роли)
│   ├── seed.py             # инициализация БД и демо-данных
│   ├── models/models.py    # ORM: User, Tariff, Order
│   ├── schemas/schemas.py  # Pydantic DTO
│   ├── crud/crud.py        # операции с БД
│   └── routers/            # auth, orders, tariffs, users, utils
├── client/index.html       # мобильный клиент (демо)
├── postman/                # коллекция запросов Postman
└── tests/                  # pytest-тесты (test_api.py, conftest.py)
```

## Интересные кодовые решения

- Императивная роль-проверка через фабрику `require_role()` — единая точка разграничения прав.
- Access + refresh JWT: refresh-токен хранится в `HttpOnly`-cookie, access — в ответе и у клиента.
- Конфигурация через `pydantic-settings` с валидацией при старте (как Zod в NestJS-эталоне).
- Пагинация и фильтрация списков на уровне SQL-запроса, а не в памяти.
- ORM SQLAlchemy 2 поверх PostgreSQL в Docker; в тестах без внешних зависимостей переключается на временный SQLite.
- Мобильный клиент на чистом HTML/JS без сборки — удобно демонстрировать на защите. Оформление выполнено в стиле реального сервиса «Братья Чистовы» (Cleanbros): акцентный бирюзовый цвет `#23c6cf`, тёплый бежевый фон `#F4F0ED`, минималистичные скруглённые карточки.

## Лицензия

MIT