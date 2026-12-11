from pathlib import Path
from fastapi.staticfiles import StaticFiles
from backend.asgi import app

dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"

app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
