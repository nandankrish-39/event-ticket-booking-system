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


def event_data(code="EVT001"):
    return {
        "event_code": code,
        "name": "Neon Nights",
        "venue": "Bengaluru",
        "category": "concert",
        "date_time": "2099-12-26T18:00:00Z",
        "ticket_price": 499,
        "seats_available": 100
    }


def create_sample_event(client, headers, code="EVT001"):
    response = client.post(
        "/api/events",
        headers=headers,
        json=event_data(code)
    )
    assert response.status_code == 201
    return response.json()


def test_admin_creates_event(client):
    headers = login(client, "admin@example.com")
    event = create_sample_event(client, headers)

    assert event["event_code"] == "EVT001"
    assert event["seats_available"] == 100
    assert event["ticket_price"] == 499


def test_duplicate_event_code(client):
    headers = login(client, "admin@example.com")
    create_sample_event(client, headers)

    response = client.post(
        "/api/events",
        headers=headers,
        json=event_data()
    )

    assert response.status_code == 409


def test_search_events(client):
    headers = login(client, "admin@example.com")
    create_sample_event(client, headers)

    response = client.get(
        "/api/events/search",
        headers=headers,
        params={
            "name": "neon",
            "venue": "Bengaluru",
            "category": "concert",
            "min_price": 100,
            "max_price": 500
        }
    )

    assert response.status_code == 200
    assert len(response.json()) == 1


def test_update_event(client):
    headers = login(client, "admin@example.com")
    event = create_sample_event(client, headers)

    updated = event_data()
    updated["name"] = "Neon Nights Premium"

    response = client.put(
        f"/api/events/{event['id']}",
        headers=headers,
        json=updated
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Neon Nights Premium"


def test_update_duplicate_code(client):
    headers = login(client, "admin@example.com")
    first = create_sample_event(client, headers)
    create_sample_event(client, headers, "EVT002")

    response = client.put(
        f"/api/events/{first['id']}",
        headers=headers,
        json=event_data("EVT002")
    )

    assert response.status_code == 409


def test_delete_event(client):
    headers = login(client, "admin@example.com")
    event = create_sample_event(client, headers)

    response = client.delete(
        f"/api/events/{event['id']}",
        headers=headers
    )

    assert response.status_code == 204

    remaining = client.get(
        "/api/events",
        headers=headers
    )

    assert remaining.json() == []


def test_add_seats(client):
    headers = login(client, "admin@example.com")
    event = create_sample_event(client, headers)

    response = client.post(
        f"/api/events/{event['id']}/add-seats",
        headers=headers,
        json={"seats": 50}
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 150
