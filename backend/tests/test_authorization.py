from fastapi.testclient import TestClient

from backend.app.main import app


client = TestClient(app)


def test_servers_require_authentication():
    response = client.get("/servers")

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Authentication required."
    )
