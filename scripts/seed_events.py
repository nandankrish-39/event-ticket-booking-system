import os
import sqlite3
from pathlib import Path
from contextlib import closing
from datetime import datetime, timedelta, timezone

database = Path(os.getenv("EVENTIX_DATABASE", "eventix.db"))

if not database.is_file():
    raise SystemExit("EVENTIX database not found.")

events = [
    ("DEMO001", "Neon Nights Music Festival",
     "Bengaluru", "concert", 7, 499, 250),

    ("DEMO002", "Future Tech Summit",
     "Mysuru", "conference", 12, 299, 150),

    ("DEMO003", "Champions Arena",
     "Bengaluru", "sports", 16, 799, 500),

    ("DEMO004", "The Midnight Theatre",
     "Mysuru", "theatre", 20, 399, 120),

    ("DEMO005", "Electric Dreams",
     "Bengaluru", "concert", 25, 999, 300),

    ("DEMO006", "Innovation Expo",
     "Mandya", "conference", 30, 199, 200)
]

with closing(sqlite3.connect(database)) as db:
    with db:
        for code, name, venue, category, days, price, seats in events:
            date = datetime.now(timezone.utc) + timedelta(days=days)

            db.execute("""
                INSERT INTO events (
                    event_code, name, venue, category,
                    date_time, price_paise, seats_available
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(event_code) DO NOTHING
            """, (
                code, name, venue, category,
                date.isoformat(), price * 100, seats
            ))

print("EVENTIX: Demo events initialized successfully.")
