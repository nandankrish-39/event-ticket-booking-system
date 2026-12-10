import os
import sqlite3
from pathlib import Path
from contextlib import closing

database = Path(os.getenv("EVENTIX_DATABASE", "eventix.db"))

if not database.is_file():
    raise SystemExit("Database not found.")

email = input("Enter registered admin email: ").strip().lower()

with closing(sqlite3.connect(database)) as db:
    user = db.execute(
        "SELECT id, role FROM users WHERE email = ?",
        (email,)
    ).fetchone()

    if not user:
        raise SystemExit("Register this account on EVENTIX first.")

    if user[1] == "admin":
        raise SystemExit("Account is already an administrator.")

    confirm = input(f"Promote {email} to admin? (yes/no): ")

    if confirm.strip().lower() != "yes":
        raise SystemExit("Operation cancelled.")

    with db:
        db.execute(
            "UPDATE users SET role = ? WHERE id = ?",
            ("admin", user[0])
        )

print("EVENTIX: Administrator access granted.")
