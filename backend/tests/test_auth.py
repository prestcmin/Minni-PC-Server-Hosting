import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.database import Base, get_db
from backend.app.main import app
from backend.app.models.database import User, UserSession
from backend.app.services.password_service import hash_password


engine = create_engine(
    "sqlite+pysqlite:///:memory:",
    connect_args={
        "check_same_thread": False,
    },
    poolclass=StaticPool,
)

Base.metadata.create_all(engine)


def override_get_db():
    with Session(engine) as database:
        yield database

@pytest.fixture
def auth_client():
    previous_override = app.dependency_overrides.get(get_db)

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    if previous_override is None:
        app.dependency_overrides.pop(get_db, None)
    else:
        app.dependency_overrides[get_db] = previous_override

@pytest.fixture(autouse=True)
def reset_database():
    with Session(engine) as database:
        database.execute(delete(UserSession))
        database.execute(delete(User))
        database.commit()

        database.add(
            User(
                username="test-admin",
                password_hash=hash_password(
                    "correct-password"
                ),
                role="admin",
                is_active=True,
            )
        )

        database.commit()

def test_login_returns_user_and_sets_cookie(auth_client,):
    response = auth_client.post(
        "/auth/login",
        json={
            "username": "test-admin",
            "password": "correct-password",
        },
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["user"]["username"] == "test-admin"
    assert response.json()["user"]["role"] == "admin"
    assert "minni_pc_session" in response.cookies


def test_invalid_login_is_rejected(auth_client,):
    response = auth_client.post(
        "/auth/login",
        json={
            "username": "test-admin",
            "password": "wrong-password",
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == (
        "Invalid username or password."
    )


def test_current_user_requires_login(auth_client,):
    auth_client.cookies.clear()

    response = auth_client.get("/auth/me")

    assert response.status_code == 401


def test_current_user_returns_logged_in_user(auth_client,):
    login_response = auth_client.post(
        "/auth/login",
        json={
            "username": "test-admin",
            "password": "correct-password",
        },
    )

    assert login_response.status_code == 200

    response = auth_client.get("/auth/me")

    assert response.status_code == 200
    assert response.json()["username"] == "test-admin"


def test_logout_revokes_session(auth_client,):
    login_response = auth_client.post(
        "/auth/login",
        json={
            "username": "test-admin",
            "password": "correct-password",
        },
    )

    assert login_response.status_code == 200

    logout_response = auth_client.post("/auth/logout")

    assert logout_response.status_code == 200
    assert logout_response.json()["success"] is True

    auth_client.cookies.clear()

    current_user_response = auth_client.get("/auth/me")

    assert current_user_response.status_code == 401
