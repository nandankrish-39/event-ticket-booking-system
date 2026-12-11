import os
import secrets
import sqlite3
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:5173"
OUT = Path("screenshots")
OUT.mkdir(exist_ok=True)

suffix = secrets.token_hex(4)
customer = f"customer-{suffix}@example.com"
admin = f"admin-{suffix}@example.com"
password = secrets.token_urlsafe(18)

with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True,
        args=["--no-sandbox"]
    )

    page = browser.new_page(
        viewport={"width": 1440, "height": 1000},
        device_scale_factor=1
    )

    page.set_default_timeout(15000)

    def capture(name):
        page.wait_for_timeout(700)
        page.screenshot(
            path=str(OUT / f"{name}.png"),
            full_page=True,
            animations="disabled"
        )
        print(f"Captured: {name}.png")

    def login(email):
        page.get_by_role("button", name="Sign in", exact=True).click()
        page.get_by_label("Email address").fill(email)
        page.get_by_label("Password", exact=True).fill(password)

        with page.expect_response(
            lambda r: r.url.endswith("/api/auth/login")
        ) as response:
            page.get_by_role(
                "button", name="Sign in to EVENTIX"
            ).click()

        result = response.value
        assert result.ok, result.text()
        expect(page.get_by_text("Upcoming events", exact=True)).to_be_visible()
        return result.json()["access_token"]

    page.goto(BASE)
    capture("01-homepage")

    page.get_by_role("button", name="Sign in", exact=True).click()
    capture("02-login")

    page.get_by_role("button", name="Create account", exact=True).click()
    capture("03-registration")

    page.get_by_label("Email address").fill(customer)
    page.get_by_label("Password", exact=True).fill(password)

    with page.expect_response(
        lambda r: r.url.endswith("/api/auth/login")
    ) as response:
        page.get_by_role(
            "button", name="Register with EVENTIX"
        ).click()

    assert response.value.ok
    token = response.value.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    events_response = page.request.get(
        BASE + "/api/events", headers=headers
    )
    assert events_response.ok

    events = events_response.json()
    event = next(e for e in events if e["seats_available"] >= 2)

    page.get_by_role(
        "heading", name=event["name"], exact=True
    ).wait_for()

    capture("04-events")

    page.get_by_role("button", name="Advanced filters").click()
    page.get_by_label("Venue", exact=True).fill(event["venue"])
    capture("05-advanced-filters")

    page.get_by_role("button", name="Apply filters").click()
    page.get_by_role(
        "heading", name=event["name"], exact=True
    ).wait_for()

    page.get_by_role("button", name="Clear filters").click()

    card = page.get_by_role("article").filter(
        has=page.get_by_role(
            "heading", name=event["name"], exact=True
        )
    )

    card.get_by_role("button", name="Book now").click()

    page.get_by_role("button", name="Increase quantity").click()
    capture("06-ticket-checkout")

    page.get_by_role("button", name="Continue to demo payment").click()
    page.locator('input[name="demo-method"][value="upi"]').check()
    capture("06a-demo-upi")
    page.locator('input[name="demo-method"][value="card"]').check()
    capture("06b-demo-card")
    page.locator('input[name="demo-method"][value="bank"]').check()
    capture("06c-demo-net-banking")
    page.get_by_role("button", name="Confirm booking — demo payment").click()
    page.get_by_text("Booking confirmed!", exact=True).wait_for()
    capture("07-booking-confirmation")

    def available_seats():
        result = page.request.get(
            BASE + "/api/events", headers=headers
        )
        assert result.ok
        return next(
            e["seats_available"] for e in result.json()
            if e["id"] == event["id"]
        )

    assert available_seats() == event["seats_available"] - 2
    print("PASS: Booking reduces available seats")

    page.get_by_role("button", name="My Bookings").click()
    page.get_by_text(event["name"], exact=True).wait_for()
    capture("08-my-bookings")

    page.get_by_role("button", name="Cancel booking", exact=True).click()
    capture("09-cancellation")

    page.get_by_role("button", name="Confirm cancellation").click()
    page.get_by_text("cancelled", exact=True).wait_for()

    assert available_seats() == event["seats_available"]
    print("PASS: Cancellation restores available seats")

    page.get_by_role(
        "button", name="Explore events", exact=True
    ).click()

    page.get_by_role("button", name="Toggle theme").click()
    capture("10-light-mode")

    page.get_by_role("button", name="Toggle theme").click()
    page.get_by_role("button", name="Logout").click()

    result = page.request.post(
        BASE + "/api/auth/register",
        data={"email": admin, "password": password}
    )
    assert result.status == 201, result.text()

    database = Path(os.getenv("EVENTIX_DATABASE", "eventix.db"))
    assert database.is_file(), "Database not found"

    with sqlite3.connect(database) as db:
        cursor = db.execute(
            "UPDATE users SET role = 'admin' WHERE email = ?",
            (admin,)
        )
        assert cursor.rowcount == 1

    login(admin)

    page.get_by_role("button", name="Admin Dashboard").click()
    capture("11-admin-dashboard")

    page.get_by_role("button", name="New event").click()
    capture("12-admin-create-event")

    browser.close()

print("SUCCESS: Browser verification and screenshots completed.")
