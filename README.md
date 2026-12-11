# EVENTIX - Event Ticket Booking System

A responsive full-stack event ticket reservation platform
developed for the Incubyte Software Craftsperson Apprentice
assessment.

## Overview

EVENTIX enables customers to discover upcoming events,
reserve tickets, manage bookings and cancel reservations.
Administrators can create, update and delete eligible events
and manage seat availability.

## Features

### Customer

- Account registration and secure login
- Browse upcoming events
- Search by event name, venue and category
- Filter by date range and ticket price
- Interactive ticket quantity selection
- Automatic ticket price calculation
- Booking confirmation and digital booking references
- Booking history and cancellation
- Automatic seat restoration after cancellation
- Dark and light themes
- Responsive user interface

### Administrator

- Role-based administrator dashboard
- Create, update and delete eligible events
- Increase available seat inventory
- Event and inventory statistics

### Security and Reliability

- Argon2 password hashing
- JWT-based authentication
- Role-based authorization
- Booking ownership validation
- Transaction-based seat inventory management
- Concurrent booking protection
- Duplicate cancellation prevention
- Server-side input validation

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, HTML5, CSS3 |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Database | SQLite |
| Authentication | JWT, Argon2 |
| Frontend Testing | Vitest, React Testing Library |
| Backend Testing | Pytest |
| Development | GitHub Codespaces |
| Version Control | Git and GitHub |

## Architecture

Customer / Administrator
        |
        v
React Frontend
        |
        v
FastAPI REST API
        |
        v
Authentication and Business Logic
        |
        v
SQLite Database

## Getting Started

### 1. Clone the Repository

    git clone https://github.com/nandankrish-39/event-ticket-booking-system.git
    cd event-ticket-booking-system

### 2. Configure the Backend

    python -m venv .venv
    source .venv/bin/activate

Install dependencies from the repository's requirements
file if available:

    python -m pip install -r requirements.txt

Alternatively, install the required packages directly:

    python -m pip install fastapi uvicorn "pwdlib[argon2]" PyJWT pytest pytest-cov httpx

Create a local JWT secret:

    python -c "import secrets; print('EVENTIX_JWT_SECRET='+secrets.token_hex(32))" > .env

Only create this file for a new installation. Do not overwrite
the secret of an existing running installation.

Start the backend:

    set -a
    source .env
    set +a
    python -m uvicorn backend.asgi:app --host 127.0.0.1 --port 8000

API documentation:

http://127.0.0.1:8000/docs

### 3. Configure the Frontend

Open another terminal:

    cd frontend
    npm ci
    npm run dev

Open:

http://localhost:5173

### 4. Initialize Demo Events

From the repository root, after backend initialization:

    python scripts/seed_events.py

The demo events are fictional and intended for testing.
The seed script uses the default eventix.db database.

### 5. Administrator Access

Register a separate account through the website.

From the repository root:

    python scripts/create_admin.py

Enter the registered email and confirm administrator promotion.
Log out and log in again to access the administrator dashboard.

Administrator credentials are not hardcoded or committed.

## REST API

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/events | Authenticated |
| GET | /api/events/search | Authenticated |
| POST | /api/events | Admin |
| PUT | /api/events/{id} | Admin |
| DELETE | /api/events/{id} | Admin |
| POST | /api/events/{id}/add-seats | Admin |
| POST | /api/events/{id}/book | Authenticated |
| GET | /api/bookings/me | Authenticated |
| POST | /api/bookings/{id}/cancel | Booking owner |

## Testing

### Backend

    source .venv/bin/activate
    python -m pytest -q --cov=backend --cov-report=term-missing

### Frontend

    cd frontend
    npm ci
    npm test -- --coverage

### Production Build

    cd frontend
    npm run build

## Test Results

Verified development test results:

| Metric | Result |
|---|---:|
| Backend tests passed | 26 |
| Frontend tests passed | 27 |
| Combined tests passed | 53 |
| Backend coverage | 92% |
| Frontend statement coverage | 82.08% |
| Frontend branch coverage | 80.21% |
| Frontend function coverage | 76.63% |
| Frontend line coverage | 83.66% |
| API client coverage | 100% |

Frontend integration tests simulate API responses.
Backend tests exercise the API and isolated SQLite databases,
including concurrent booking and authorization scenarios.

## Development Methodology

The project follows Test-Driven Development for major
functional workflows.

1. Red: Define requirements using failing tests.
2. Green: Implement functionality to satisfy the tests.
3. Refactor: Improve maintainability while retaining
   passing tests.

The Git commit history records the development process,
including test-first implementation stages.

## Limitations and Design Decisions

- Ticket reservations do not involve real online payments.
- Digital tickets use booking references rather than
  externally validated QR codes.
- Authentication tokens are held in frontend memory.
  Refreshing the page requires signing in again.
- Events with booking history are protected from deletion.
- The administration interface manages upcoming events.
- SQLite is used for lightweight local development.

## My AI Usage

### Tools Used

ChatGPT was used as an AI-assisted software development tool.

### How AI Was Used

AI assistance contributed substantially to:

- Application architecture and technology selection
- Backend and frontend implementation
- Test-driven development workflows
- User interface design
- Debugging and troubleshooting
- Security and concurrency testing
- Documentation and Git commands

AI-generated code and commands were executed in GitHub
Codespaces, with terminal results supplied back to ChatGPT
for iterative development.

### Reflection

AI assistance accelerated implementation and debugging.
However, generated code requires independent review,
testing and an understanding of its behavior.

The development process used automated test results
to validate implementation rather than relying solely
on AI-generated explanations.

AI-assisted commits include co-author attribution.
The ChatGPT attribution email is a descriptive placeholder,
not a verified GitHub account.

The complete AI conversation history must accompany the
final submission in the prompts/ directory.

## Developer

Nandan N M

Developed for the Incubyte Software Craftsperson
Apprentice assessment.

## Application Screenshots

### 01 Homepage

![01 Homepage](screenshots/01-homepage.png)

### 02 Login

![02 Login](screenshots/02-login.png)

### 03 Registration

![03 Registration](screenshots/03-registration.png)

### 04 Events

![04 Events](screenshots/04-events.png)

### 05 Advanced Filters

![05 Advanced Filters](screenshots/05-advanced-filters.png)

### 06 Ticket Checkout

![06 Ticket Checkout](screenshots/06-ticket-checkout.png)

### 07 Booking Confirmation

![07 Booking Confirmation](screenshots/07-booking-confirmation.png)

### 08 My Bookings

![08 My Bookings](screenshots/08-my-bookings.png)

### 09 Cancellation

![09 Cancellation](screenshots/09-cancellation.png)

### 10 Light Mode

![10 Light Mode](screenshots/10-light-mode.png)

### 11 Admin Dashboard

![11 Admin Dashboard](screenshots/11-admin-dashboard.png)

### 12 Admin Create Event

![12 Admin Create Event](screenshots/12-admin-create-event.png)


## EVENTIX 2.0 — Live Arena Edition

### New Features
- Zentry-inspired cinematic homepage.
- Polar Night, Frost White and Aurora Green theme.
- Animated stadium lighting, lasers and cinematic transitions.
- Simulated UPI, card and net banking checkout.
- No real payments or banking credentials required.
- Existing authentication, booking and admin functionality preserved.

### Demo Payment Screenshots

#### UPI Payment
![Demo UPI](screenshots/06a-demo-upi.png)

#### Card Payment
![Demo Card](screenshots/06b-demo-card.png)

#### Net Banking
![Demo Net Banking](screenshots/06c-demo-net-banking.png)

### Verification
- 29 frontend tests passed.
- Production build successful.
- 15 application screenshots captured.
- Booking reduces available seats.
- Cancellation restores available seats.

### Additional AI Usage
ChatGPT assisted with cinematic UI development,
demo checkout implementation, test updates and
browser screenshot automation.
