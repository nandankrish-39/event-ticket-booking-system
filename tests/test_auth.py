from fastapi.testclient import TestClient
from backend.main import create_app


def test_user_registration(tmp_path):
    app = create_app(
        database_path=str(tmp_path / "test.db"),
        jwt_secret="test-only-secret"
    )

    with TestClient(app) as client:
        response = client.post(
            "/api/auth/register",
            json={
                "email": "user@example.com",
                "password": "SecurePass123!"
            }
        )

    assert response.status_code == 201
    assert response.json()["email"] == "user@example.com"
    assert response.json()["role"] == "user"
    assert "password" not in response.json()


def test_user_login(tmp_path):
    app = create_app(
        database_path=str(tmp_path / "test.db"),
        jwt_secret="eventix-test-secret-at-least-32-bytes"
    )

    credentials = {
        "email": "user@example.com",
        "password": "SecurePass123!"
    }

    with TestClient(app) as client:
        registered = client.post(
            "/api/auth/register",
            json=credentials
        )
        assert registered.status_code == 201

        response = client.post(
            "/api/auth/login",
            json=credentials
        )

    assert response.status_code == 200
    assert response.json()["access_token"]
    assert response.json()["token_type"] == "bearer"


def test_login_wrong_password(tmp_path):
    app = create_app(
        database_path=str(tmp_path / "test.db"),
        jwt_secret="eventix-test-secret-at-least-32-bytes"
    )

    with TestClient(app) as client:
        client.post(
            "/api/auth/register",
            json={
                "email": "user@example.com",
                "password": "SecurePass123!"
            }
        )

        response = client.post(
            "/api/auth/login",
            json={
                "email": "user@example.com",
                "password": "WrongPassword123!"
            }
        )

    assert response.status_code == 401
