import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# Переопределяем БД на SQLite (файл), чтобы тесты работали без Docker
import app.database as database
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

TEST_DB_URL = "sqlite:///./test_cleaning.db"
test_engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestSession = sessionmaker(bind=test_engine)

database.engine = test_engine
database.SessionLocal = TestSession

from fastapi.testclient import TestClient  # noqa: E402
from app.database import Base  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import seed_db  # noqa: E402

# Пересоздаём схему с нуля и наполняем демо-данными (повторные запуски не должны падать)
Base.metadata.drop_all(bind=test_engine)
Base.metadata.create_all(bind=test_engine)
db = TestSession()
seed_db(db)
db.close()

client = TestClient(app)


def get_token() -> str:
    r = client.post("/auth/login", data={"username": "admin", "password": "admin123"})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def test_root():
    r = client.get("/")
    assert r.status_code == 200
    assert "message" in r.json()


def test_login_invalid():
    r = client.post("/auth/login", data={"username": "admin", "password": "wrong"})
    assert r.status_code == 401


def test_tariffs_public():
    r = client.get("/tariffs/")
    assert r.status_code == 200
    assert len(r.json()) >= 4


def test_create_user_and_register():
    r = client.post("/auth/register", json={
        "username": "newclient", "password": "pass123", "full_name": "Тест Клиент"
    })
    assert r.status_code == 201
    assert r.json()["role"] == "client"
    assert "access_token" in r.json()


def test_create_order_flow():
    token = get_token()
    tariff = client.get("/tariffs/").json()[0]
    r = client.post("/orders/", json={"tariff_id": tariff["id"], "area": 40},
                    headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 201
    order = r.json()
    assert order["status"] == "Ожидает"
    assert order["price"] > 0


def test_order_status_update():
    token = get_token()
    tariff = client.get("/tariffs/").json()[0]
    order = client.post("/orders/", json={"tariff_id": tariff["id"], "area": 30},
                        headers={"Authorization": f"Bearer {token}"}).json()
    r = client.patch(f"/orders/{order['id']}/status", json={"status": "В работе"},
                     headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["status"] == "В работе"


def test_staff_admin_only():
    # без токена — 401
    assert client.get("/staff/").status_code == 401
    token = get_token()
    r = client.get("/staff/", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert len(r.json()) >= 3


def test_me():
    token = get_token()
    r = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["username"] == "admin"