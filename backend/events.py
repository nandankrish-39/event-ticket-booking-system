import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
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



class AddSeatsRequest(BaseModel):
    seats: int = Field(
        ge=1, le=1000000, strict=True
    )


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


    @router.get("/search")
    def search_events(
        name: str | None = None,
        venue: str | None = None,
        category: str | None = None,
        min_price: Decimal | None = Query(
            default=None, ge=0,
            max_digits=10, decimal_places=2
        ),
        max_price: Decimal | None = Query(
            default=None, ge=0,
            max_digits=10, decimal_places=2
        ),
        start_date: AwareDatetime | None = None,
        end_date: AwareDatetime | None = None,
        user=Depends(current_user)
    ):
        conditions = ["julianday(date_time) > julianday(?)"]
        values = [datetime.now(timezone.utc).isoformat()]

        if min_price is not None and max_price is not None:
            if min_price > max_price:
                raise HTTPException(
                    422, "Invalid price range"
                )

        if start_date and end_date and start_date > end_date:
            raise HTTPException(422, "Invalid date range")

        for column, value in (
            ("name", name),
            ("venue", venue),
            ("category", category)
        ):
            if value:
                conditions.append(
                    f"instr(LOWER({column}), LOWER(?)) > 0"
                )
                values.append(value.strip())

        if min_price is not None:
            conditions.append("price_paise >= ?")
            values.append(int(min_price * 100))

        if max_price is not None:
            conditions.append("price_paise <= ?")
            values.append(int(max_price * 100))

        if start_date:
            conditions.append(
                "julianday(date_time) >= julianday(?)"
            )
            values.append(start_date.isoformat())

        if end_date:
            conditions.append(
                "julianday(date_time) <= julianday(?)"
            )
            values.append(end_date.isoformat())

        query = (
            "SELECT * FROM events WHERE "
            + " AND ".join(conditions)
            + " ORDER BY date_time ASC"
        )

        with closing(sqlite3.connect(database_path)) as db:
            db.row_factory = sqlite3.Row
            rows = db.execute(query, values).fetchall()

        return [serialize_event(row) for row in rows]

    @router.put("/{event_id}")
    def update_event(
        event_id: int,
        data: EventRequest,
        admin=Depends(require_admin)
    ):
        try:
            with closing(sqlite3.connect(database_path)) as db:
                db.row_factory = sqlite3.Row

                with db:
                    cursor = db.execute("""
                        UPDATE events SET
                            event_code = ?,
                            name = ?,
                            venue = ?,
                            category = ?,
                            date_time = ?,
                            price_paise = ?,
                            seats_available = ?
                        WHERE id = ?
                    """, (
                        data.event_code.upper(),
                        data.name,
                        data.venue,
                        data.category,
                        data.date_time.astimezone(
                            timezone.utc
                        ).isoformat(),
                        int(data.ticket_price * 100),
                        data.seats_available,
                        event_id
                    ))

                    if cursor.rowcount == 0:
                        raise HTTPException(
                            404, "Event not found"
                        )

                    event = db.execute(
                        "SELECT * FROM events WHERE id = ?",
                        (event_id,)
                    ).fetchone()

        except sqlite3.IntegrityError:
            raise HTTPException(
                409, "Event code already exists"
            )

        return serialize_event(event)

    @router.delete("/{event_id}", status_code=204)
    def delete_event(
        event_id: int,
        admin=Depends(require_admin)
    ):
        with closing(sqlite3.connect(database_path)) as db:
            with db:

                db.execute("BEGIN IMMEDIATE")

                existing = db.execute(
                    "SELECT 1 FROM bookings WHERE event_id = ? LIMIT 1",
                    (event_id,)
                ).fetchone()

                if existing:
                    raise HTTPException(
                        409, "Cannot delete an event with booking history"
                    )

                cursor = db.execute(
                    "DELETE FROM events WHERE id = ?",
                    (event_id,)
                )

                if cursor.rowcount == 0:
                    raise HTTPException(
                        404, "Event not found"
                    )

        return Response(status_code=204)

    @router.post("/{event_id}/add-seats")
    def add_seats(
        event_id: int,
        data: AddSeatsRequest,
        admin=Depends(require_admin)
    ):
        with closing(sqlite3.connect(database_path)) as db:
            db.row_factory = sqlite3.Row

            with db:
                cursor = db.execute("""
                    UPDATE events
                    SET seats_available = seats_available + ?
                    WHERE id = ?
                """, (data.seats, event_id))

                if cursor.rowcount == 0:
                    raise HTTPException(
                        404, "Event not found"
                    )

                event = db.execute(
                    "SELECT * FROM events WHERE id = ?",
                    (event_id,)
                ).fetchone()

        return serialize_event(event)

    return router
