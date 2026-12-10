import sqlite3

import pytest

from test_events import (
    client, login, create_sample_event, event_data
)


def setup_booking(client):
    headers = login(client, "admin@example.com")
    event = create_sample_event(client, headers)
    return headers, event["id"]


def book(client, headers, event_id, tickets=2):
    return client.post(
        f"/api/events/{event_id}/book",
        headers=headers,
        json={"tickets": tickets}
    )


def available_seats(client, headers):
    response = client.get(
        "/api/events", headers=headers
    )
    return response.json()[0]["seats_available"]


def test_book_tickets(client):
    headers, event_id = setup_booking(client)
    response = book(client, headers, event_id)

    assert response.status_code == 201
    booking = response.json()

    assert booking["tickets"] == 2
    assert booking["total_price"] == 998
    assert booking["status"] == "confirmed"
    assert booking["event_id"] == event_id
    assert booking["booked_at"]
    assert available_seats(client, headers) == 98

    history = client.get(
        "/api/bookings/me", headers=headers
    )

    assert history.status_code == 200
    assert len(history.json()) == 1
    assert history.json()[0]["id"] == booking["id"]


@pytest.mark.parametrize("tickets", [0, -1, 1.5, True])
def test_invalid_ticket_quantity(client, tickets):
    headers, event_id = setup_booking(client)

    response = book(
        client, headers, event_id, tickets
    )

    assert response.status_code == 422
    assert available_seats(client, headers) == 100


def test_prevent_overbooking(client):
    headers, event_id = setup_booking(client)

    response = book(
        client, headers, event_id, 101
    )

    assert response.status_code == 409
    assert available_seats(client, headers) == 100


def test_cannot_book_past_event(client):
    headers = login(client, "admin@example.com")

    data = event_data()
    data["date_time"] = "2000-01-01T10:00:00Z"

    event = client.post(
        "/api/events",
        headers=headers,
        json=data
    ).json()

    response = book(
        client, headers, event["id"]
    )

    assert response.status_code == 409


def test_cancel_booking(client):
    headers, event_id = setup_booking(client)

    response = book(client, headers, event_id)
    assert response.status_code == 201
    booking_id = response.json()["id"]

    url = f"/api/bookings/{booking_id}/cancel"

    cancelled = client.post(url, headers=headers)

    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert available_seats(client, headers) == 100

    repeated = client.post(url, headers=headers)

    assert repeated.status_code == 409
    assert available_seats(client, headers) == 100


def test_other_user_cannot_cancel(client):
    headers, event_id = setup_booking(client)

    response = book(client, headers, event_id)
    assert response.status_code == 201
    booking_id = response.json()["id"]

    client.post(
        "/api/auth/register",
        json={
            "email": "other@example.com",
            "password": "SecurePass123!"
        }
    )

    other = login(client, "other@example.com")

    history = client.get(
        "/api/bookings/me", headers=other
    )
    assert history.json() == []

    response = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=other
    )

    assert response.status_code == 403
    assert available_seats(client, headers) == 98


def test_cannot_cancel_after_event_starts(
    client, tmp_path
):
    headers, event_id = setup_booking(client)

    response = book(client, headers, event_id)
    assert response.status_code == 201
    booking_id = response.json()["id"]

    with sqlite3.connect(
        tmp_path / "test.db"
    ) as db:
        db.execute(
            "UPDATE events SET date_time = ? WHERE id = ?",
            ("2000-01-01T10:00:00+00:00", event_id)
        )

    response = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=headers
    )

    assert response.status_code == 409
