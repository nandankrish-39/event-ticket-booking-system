import os
from backend.main import create_app

app = create_app(
    database_path=os.getenv(
        "EVENTIX_DATABASE", "eventix.db"
    ),
    jwt_secret=os.environ["EVENTIX_JWT_SECRET"]
)
