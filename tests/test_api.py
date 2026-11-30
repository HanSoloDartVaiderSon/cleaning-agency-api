"""Тесты API для мобильного приложения клинингового агентства.

Покрывают регистрацию, вход, создание заказов, тарифов и роль-контроль.
"""
import os
import sys

# stdlib path setup (без установки пакета)
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

client = TestClient(app)


def _register(login: str, role: str = "operator", email: str | None = None):
    return client.post(
        "/api/v1/auth/register",
        json={
            "login": login,
            "email": email or f"{login}@example.com",
            "name": f"Имя {login}",
            "phone": "+7 900 111-22-33",
            "password": "Password123!",
            "role": role,
        },
    )


def _auth_header(resp) -> dict:
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


def test_health():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_register_login():
    r = _register("testuser_health")
    assert r.status_code == 201
    assert "access_token" in r.json()

    login = client.post(
        "/api/v1/auth/login",
        data={"username": "testuser_health", "password": "Password123!"},
    )
    assert login.status_code == 200
    assert "access_token" in login.json()


def test_register_duplicate_login_conflict():
    _register("dupuser")
    r = _register("dupuser")
    assert r.status_code == 409


def test_me_requires_token():
    r = client.get("/api/v1/users/me")
    assert r.status_code == 401


def test_tariffs_list_and_create():
    # list public
    r = client.get("/api/v1/tariffs")
    assert r.status_code == 200
    assert isinstance(r.json(), list)

    # create requires admin
    reg = _register("nonadmin_tariff")
    operator_auth = _auth_header(reg)
    r = client.post("/api/v1/tariffs", json={
        "name": "Тест-тариф",
        "price_per_unit": 100,
        "duration_minutes": 30,
    }, headers=operator_auth)
    assert r.status_code == 403


def test_admin_can_create_tariff():
    reg = _register("admin_tariff", role="admin")
    auth = _auth_header(reg)
    r = client.post("/api/v1/tariffs", json={
        "name": "Тариф админа",
        "price_per_unit": 500,
        "unit_label": "офис",
        "duration_minutes": 120,
    }, headers=auth)
    assert r.status_code == 201
    assert r.json()["name"] == "Тариф админа"


def test_order_flow():
    reg = _register("orderuser")
    auth = _auth_header(reg)

    tariff = client.post("/api/v1/tariffs", json={
        "name": "Тариф для заказа",
        "price_per_unit": 2000,
        "duration_minutes": 120,
    }, headers=_auth_header(_register("orderadmin", role="admin")))

    created = client.post("/api/v1/orders", json={
        "client_name": "Мария",
        "client_phone": "+7 911 222-33-44",
        "address": "ул. Пушкина, д. 3, кв. 10",
        "tariff_id": tariff.json()["id"],
        "due_date": "2026-12-10",
    }, headers=auth)
    assert created.status_code == 201
    order_id = created.json()["id"]

    listed = client.get("/api/v1/orders", headers=auth)
    assert listed.status_code == 200
    assert listed.json()["total"] >= 1

    statused = client.patch(f"/api/v1/orders/{order_id}/status", json={"status": "in_progress"}, headers=auth)
    assert statused.status_code == 200
    assert statused.json()["status"] == "in_progress"


def test_orders_require_auth():
    r = client.get("/api/v1/orders")
    assert r.status_code == 401