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
