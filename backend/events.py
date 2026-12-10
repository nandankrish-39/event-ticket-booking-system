import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from backend.access import build_access_controls


class EventRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    event_code: str = Field(min_length=1, max_length=40)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=80)
    date_time: AwareDatetime
    ticket_price: Decimal = Field(
        ge=0, max_digits=10, decimal_places=2
    )
    seats_available: int = Field(ge=0, strict=True)


def serialize_event(row):
    event = dict(row)
    event["ticket_price"] = event.pop("price_paise") / 100
    return event


def create_event_router(database_path, jwt_secret):
    router = APIRouter(prefix="/api/events", tags=["Events"])

    current_user, require_admin = build_access_controls(
        database_path, jwt_secret
    )

    with closing(sqlite3.connect(database_path)) as db:
        with db:
            db.execute("""
                CREATE TABLE IF NOT EXISTS events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    event_code TEXT UNIQUE NOT NULL,
                    name TEXT NOT NULL,
                    venue TEXT NOT NULL,
                    category TEXT NOT NULL,
                    date_time TEXT NOT NULL,
                    price_paise INTEGER NOT NULL
                        CHECK(price_paise >= 0),
                    seats_available INTEGER NOT NULL
                        CHECK(seats_available >= 0)
                )
            """)

    @router.get("")
    def list_events(user=Depends(current_user)):
        now = datetime.now(timezone.utc).isoformat()

        with closing(sqlite3.connect(database_path)) as db:
            db.row_factory = sqlite3.Row
            rows = db.execute(
                """
                SELECT * FROM events
                WHERE date_time > ?
                ORDER BY date_time ASC
                """,
                (now,)
            ).fetchall()

        return [serialize_event(row) for row in rows]

    @router.post("", status_code=201)
    def create_event(data: EventRequest,
                     admin=Depends(require_admin)):
        try:
            with closing(sqlite3.connect(database_path)) as db:
                db.row_factory = sqlite3.Row

                with db:
                    cursor = db.execute("""
                        INSERT INTO events (
                            event_code, name, venue,
                            category, date_time,
                            price_paise, seats_available
                        )
                        VALUES (?, ?, ?, ?, ?, ?, ?)
                    """, (
                        data.event_code.upper(),
                        data.name,
                        data.venue,
                        data.category,
                        data.date_time.astimezone(
                            timezone.utc
                        ).isoformat(),
                        int(data.ticket_price * 100),
                        data.seats_available
                    ))

                    event = db.execute(
                        "SELECT * FROM events WHERE id = ?",
                        (cursor.lastrowid,)
                    ).fetchone()

        except sqlite3.IntegrityError:
            raise HTTPException(
                status_code=409,
                detail="Event code already exists"
            )

        return serialize_event(event)

    return router
