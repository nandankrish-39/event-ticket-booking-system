import sqlite3
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from backend.main import create_app


@pytest.fixture
def environment(tmp_path):
    database = str(tmp_path / "security.db")
    app = create_app(database, "isolated-test-secret-not-for-production")

    with TestClient(app) as client:
        accounts = [
            "admin@example.com",
            "customer1@example.com",
            "customer2@example.com"
        ]

        password = "TestPassword123!"

        for email in accounts:
            response = client.post("/api/auth/register", json={
                "email": email,
                "password": password
            })
            assert response.status_code == 201, response.text

        with sqlite3.connect(database) as db:
            db.execute(
                "UPDATE users SET role = 'admin' WHERE email = ?",
                (accounts[0],)
            )

        headers = []

        for email in accounts:
            response = client.post("/api/auth/login", json={
                "email": email,
                "password": password
            })
            assert response.status_code == 200, response.text

            headers.append({
                "Authorization": "Bearer " +
                response.json()["access_token"]
            })

        event = {
            "event_code": "SEC001",
            "name": "Concurrency Test",
            "venue": "Bengaluru",
            "category": "concert",
            "date_time": (
                datetime.now(timezone.utc) +
                timedelta(days=30)
            ).isoformat(),
            "ticket_price": 499,
            "seats_available": 1
        }

        response = client.post(
            "/api/events",
            json=event,
            headers=headers[0]
        )

        assert response.status_code == 201, response.text

        yield app, headers, response.json()["id"], event


def test_last_seat_concurrency(environment):
    app, headers, event_id, _ = environment
    barrier = Barrier(2)

    def reserve(auth):
        with TestClient(app) as client:
            barrier.wait(timeout=10)
            return client.post(
                f"/api/events/{event_id}/book",
                headers=auth,
                json={"tickets": 1}
            )

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(reserve, headers[1:]))

    statuses = [response.status_code for response in results]

    assert statuses.count(201) == 1, statuses
    assert any(status in (400, 409) for status in statuses)

    with TestClient(app) as client:
        response = client.get("/api/events", headers=headers[1])
        assert response.status_code == 200

        event = next(
            event for event in response.json()
            if event["id"] == event_id
        )
        assert event["seats_available"] == 0


def test_access_and_booking_ownership(environment):
    app, headers, event_id, event = environment

    with TestClient(app) as client:
        response = client.post("/api/events", json=event)
        assert response.status_code == 401

        response = client.post(
            "/api/events",
            json=event,
            headers=headers[1]
        )
        assert response.status_code == 403

        booking = client.post(
            f"/api/events/{event_id}/book",
            headers=headers[1],
            json={"tickets": 1}
        )
        assert booking.status_code == 201, booking.text

        booking_id = booking.json()["id"]

        response = client.post(
            f"/api/bookings/{booking_id}/cancel",
            headers=headers[2]
        )
        assert response.status_code in (403, 404)

        response = client.post(
            f"/api/bookings/{booking_id}/cancel",
            headers=headers[1]
        )
        assert response.status_code == 200, response.text

        response = client.post(
            f"/api/bookings/{booking_id}/cancel",
            headers=headers[1]
        )
        assert response.status_code in (400, 409)

        response = client.get("/api/events", headers=headers[1])

        restored = next(
            item for item in response.json()
            if item["id"] == event_id
        )

        assert restored["seats_available"] == 1
