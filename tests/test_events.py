import sqlite3

import pytest
from fastapi.testclient import TestClient
from backend.main import create_app


@pytest.fixture
def client(tmp_path):
    database = str(tmp_path / "test.db")

    app = create_app(
        database_path=database,
        jwt_secret="eventix-test-secret-at-least-32-bytes"
    )

    with TestClient(app) as client:
        client.post(
            "/api/auth/register",
            json={
                "email": "admin@example.com",
                "password": "SecurePass123!"
            }
        )

        with sqlite3.connect(database) as db:
            db.execute(
                "UPDATE users SET role = ? WHERE email = ?",
                ("admin", "admin@example.com")
            )

        yield client


def login(client, email):
    response = client.post(
        "/api/auth/login",
        json={
            "email": email,
            "password": "SecurePass123!"
        }
    )

    assert response.status_code == 200

    return {
        "Authorization":
        "Bearer " + response.json()["access_token"]
    }


def test_events_require_authentication(client):
    response = client.get("/api/events")
    assert response.status_code == 401


def test_admin_can_view_events(client):
    headers = login(client, "admin@example.com")

    response = client.get(
        "/api/events",
        headers=headers
    )

    assert response.status_code == 200
    assert response.json() == []


def test_invalid_token_is_rejected(client):
    response = client.get(
        "/api/events",
        headers={"Authorization": "Bearer invalid-token"}
    )

    assert response.status_code == 401


def test_regular_user_cannot_create_event(client):
    client.post(
        "/api/auth/register",
        json={
            "email": "user@example.com",
            "password": "SecurePass123!"
        }
    )

    headers = login(client, "user@example.com")

    response = client.post(
        "/api/events",
        headers=headers,
        json={
            "event_code": "EVT001",
            "name": "Neon Nights",
            "venue": "Bengaluru",
            "category": "concert",
            "date_time": "2099-12-26T18:00:00Z",
            "ticket_price": 499,
            "seats_available": 100
        }
    )

    assert response.status_code == 403
