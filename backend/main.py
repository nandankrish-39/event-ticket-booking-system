import sqlite3
import jwt
from datetime import datetime, timedelta, timezone
from contextlib import closing

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field, field_validator
from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        email = value.strip().lower()
        parts = email.split("@")
        if (
            len(parts) != 2
            or not parts[0]
            or "." not in parts[1]
            or any(c.isspace() for c in email)
        ):
            raise ValueError("Invalid email address")
        return email


def create_app(database_path: str, jwt_secret: str):
    app = FastAPI(
        title="EVENTIX API",
        description="Event Ticket Booking System",
        version="1.0.0"
    )

    with closing(sqlite3.connect(database_path)) as db:
        with db:
            db.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'user'
                )
            """)

    @app.post("/api/auth/register", status_code=201)
    def register(data: RegisterRequest):
        hashed_password = password_hash.hash(data.password)

        try:
            with closing(sqlite3.connect(database_path)) as db:
                with db:
                    cursor = db.execute(
                        """
                        INSERT INTO users
                        (email, password_hash, role)
                        VALUES (?, ?, 'user')
                        """,
                        (data.email, hashed_password)
                    )
                    user_id = cursor.lastrowid

        except sqlite3.IntegrityError:
            raise HTTPException(
                status_code=409,
                detail="Email already registered"
            )

        return {
            "id": user_id,
            "email": data.email,
            "role": "user"
        }


    @app.post("/api/auth/login")
    def login(data: RegisterRequest):
        with closing(sqlite3.connect(database_path)) as db:
            db.row_factory = sqlite3.Row

            user = db.execute(
                "SELECT * FROM users WHERE email = ?",
                (data.email,)
            ).fetchone()

        if user is None or not password_hash.verify(
            data.password, user["password_hash"]
        ):
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password"
            )

        now = datetime.now(timezone.utc)

        token = jwt.encode(
            {
                "sub": str(user["id"]),
                "role": user["role"],
                "iat": now,
                "exp": now + timedelta(hours=1)
            },
            jwt_secret,
            algorithm="HS256"
        )

        return {
            "access_token": token,
            "token_type": "bearer",
            "role": user["role"]
        }

    return app
