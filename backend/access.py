import sqlite3
from contextlib import closing

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer

bearer = HTTPBearer(auto_error=False)


def build_access_controls(database_path, jwt_secret):

    def unauthorized():
        return HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    def current_user(credentials=Depends(bearer)):
        if credentials is None:
            raise unauthorized()

        try:
            payload = jwt.decode(
                credentials.credentials,
                jwt_secret,
                algorithms=["HS256"],
                options={"require": ["sub", "exp", "iat"]}
            )
            user_id = int(payload["sub"])

        except (jwt.InvalidTokenError, ValueError, TypeError):
            raise unauthorized()

        with closing(sqlite3.connect(database_path)) as db:
            db.row_factory = sqlite3.Row
            user = db.execute(
                "SELECT id, email, role FROM users WHERE id = ?",
                (user_id,)
            ).fetchone()

        if user is None:
            raise unauthorized()

        return dict(user)

    def require_admin(user=Depends(current_user)):
        if user["role"] != "admin":
            raise HTTPException(
                status_code=403,
                detail="Administrator access required"
            )
        return user

    return current_user, require_admin
