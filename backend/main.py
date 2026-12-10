from fastapi import FastAPI


def create_app(database_path: str, jwt_secret: str):
    return FastAPI(
        title="EVENTIX API",
        description="Event Ticket Booking System",
        version="1.0.0"
    )
