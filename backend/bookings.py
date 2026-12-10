import sqlite3
from contextlib import closing, contextmanager
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from backend.access import build_access_controls


class BookingRequest(BaseModel):
    tickets: int = Field(ge=1, strict=True)


def utc_now():
    return datetime.now(timezone.utc)


def serialize_booking(row):
    booking = dict(row)
    booking["total_price"] = booking.pop("total_paise") / 100
    return booking


@contextmanager
def transaction(database_path):
    with closing(
        sqlite3.connect(database_path, timeout=10)
    ) as db:
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON")

        with db:
            db.execute("BEGIN IMMEDIATE")
            yield db


def create_booking_router(database_path, jwt_secret):
    router = APIRouter(prefix="/api", tags=["Bookings"])

    current_user, _ = build_access_controls(
        database_path, jwt_secret
    )

    with transaction(database_path) as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                event_id INTEGER NOT NULL,
                tickets INTEGER NOT NULL CHECK(tickets >= 1),
                total_paise INTEGER NOT NULL CHECK(total_paise >= 0),
                booked_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'confirmed'
                    CHECK(status IN ('confirmed', 'cancelled')),
                FOREIGN KEY(user_id) REFERENCES users(id),
                FOREIGN KEY(event_id) REFERENCES events(id)
            )
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_booking_user
            ON bookings(user_id)
        """)

    @router.post("/events/{event_id}/book", status_code=201)
    def book_tickets(
        event_id: int,
        data: BookingRequest,
        user=Depends(current_user)
    ):
        with transaction(database_path) as db:
            event = db.execute(
                "SELECT * FROM events WHERE id = ?",
                (event_id,)
            ).fetchone()

            if event is None:
                raise HTTPException(404, "Event not found")

            now = utc_now()

            if datetime.fromisoformat(event["date_time"]) <= now:
                raise HTTPException(409, "Event has already started")

            if data.tickets > event["seats_available"]:
                raise HTTPException(409, "Not enough seats available")

            total = event["price_paise"] * data.tickets

            if total > 9223372036854775807:
                raise HTTPException(422, "Booking amount exceeds limit")

            db.execute("""
                UPDATE events
                SET seats_available = seats_available - ?
                WHERE id = ?
            """, (data.tickets, event_id))

            cursor = db.execute("""
                INSERT INTO bookings (
                    user_id, event_id, tickets,
                    total_paise, booked_at, status
                )
                VALUES (?, ?, ?, ?, ?, 'confirmed')
            """, (
                user["id"],
                event_id,
                data.tickets,
                total,
                now.isoformat()
            ))

            booking = db.execute(
                "SELECT * FROM bookings WHERE id = ?",
                (cursor.lastrowid,)
            ).fetchone()

            return serialize_booking(booking)

    @router.get("/bookings/me")
    def my_bookings(user=Depends(current_user)):
        with closing(sqlite3.connect(database_path)) as db:
            db.row_factory = sqlite3.Row

            rows = db.execute("""
                SELECT bookings.*,
                       events.name AS event_name,
                       events.venue AS venue,
                       events.date_time AS event_date
                FROM bookings
                JOIN events ON bookings.event_id = events.id
                WHERE bookings.user_id = ?
                ORDER BY bookings.id DESC
            """, (user["id"],)).fetchall()

        return [serialize_booking(row) for row in rows]

    @router.post("/bookings/{booking_id}/cancel")
    def cancel_booking(
        booking_id: int,
        user=Depends(current_user)
    ):
        with transaction(database_path) as db:
            booking = db.execute("""
                SELECT bookings.*, events.date_time
                FROM bookings
                JOIN events ON bookings.event_id = events.id
                WHERE bookings.id = ?
            """, (booking_id,)).fetchone()

            if booking is None:
                raise HTTPException(404, "Booking not found")

            if booking["user_id"] != user["id"]:
                raise HTTPException(403, "Access denied")

            if booking["status"] == "cancelled":
                raise HTTPException(409, "Booking already cancelled")

            if datetime.fromisoformat(booking["date_time"]) <= utc_now():
                raise HTTPException(409, "Event has already started")

            db.execute("""
                UPDATE bookings SET status = 'cancelled'
                WHERE id = ?
            """, (booking_id,))

            db.execute("""
                UPDATE events
                SET seats_available = seats_available + ?
                WHERE id = ?
            """, (
                booking["tickets"],
                booking["event_id"]
            ))

            updated = db.execute(
                "SELECT * FROM bookings WHERE id = ?",
                (booking_id,)
            ).fetchone()

            return serialize_booking(updated)

    return router
