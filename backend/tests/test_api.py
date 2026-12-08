from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.routes import servers
from backend.app.services.auth_dependencies import (get_current_user,require_admin)

client = TestClient(app)

class FakeAdmin:
    id = 1
    username = "test-admin"
    role = "admin"
    is_active = True

import pytest


@pytest.fixture
def authenticated_client():
    previous_current_user = (
        app.dependency_overrides.get(
            get_current_user
        )
    )
    previous_require_admin = (
        app.dependency_overrides.get(
            require_admin
        )
    )

    app.dependency_overrides[
        get_current_user
    ] = lambda: FakeAdmin()

    app.dependency_overrides[
        require_admin
    ] = lambda: FakeAdmin()

    with TestClient(app) as test_client:
        yield test_client

    if previous_current_user is None:
        app.dependency_overrides.pop(
            get_current_user,
            None,
        )
    else:
        app.dependency_overrides[
            get_current_user
        ] = previous_current_user

    if previous_require_admin is None:
        app.dependency_overrides.pop(
            require_admin,
            None,
        )
    else:
        app.dependency_overrides[
            require_admin
        ] = previous_require_admin

def fake_successful_ansible(*args, **kwargs):
    class FakeResult:
        success = True
        return_code = 0
        stdout = ""
        stderr = ""

    return FakeResult()


def fake_failed_ansible(*args, **kwargs):
    class FakeResult:
        success = False
        return_code = 2
        stdout = ""
        stderr = "Ansible failed"

    return FakeResult()


def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_invalid_game_is_rejected(authenticated_client):
    response = authenticated_client.post(
        "/servers/terraria-01/deploy",
        json={
            "game": "invalid-game",
            "action": "deploy",
            "server_name": "terraria-01",
            "port_number": 7777,
        },
    )

    assert response.status_code == 422


def test_invalid_server_name_is_rejected(authenticated_client):
    response = authenticated_client.post(
        "/servers/terraria-01/deploy",
        json={
            "game": "terraria",
            "action": "deploy",
            "server_name": "invalid server name",
            "port_number": 7777,
        },
    )

    assert response.status_code == 422


def test_deploy_endpoint(monkeypatch,authenticated_client):
    monkeypatch.setattr(
        servers,
        "run_ansible",
        fake_successful_ansible,
    )

    response = authenticated_client.post(
        "/servers/terraria-01/deploy",
        json={
            "game": "terraria",
            "action": "deploy",
            "server_name": "terraria-01",
            "port_number": 7777,
        },
    )

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["action"] == "deploy"


def test_failed_ansible_operation(monkeypatch,authenticated_client):
    monkeypatch.setattr(
        servers,
        "run_ansible",
        fake_failed_ansible,
    )

    response = authenticated_client.post(
        "/servers/terraria-01/deploy",
        json={
            "game": "terraria",
            "action": "deploy",
            "server_name": "terraria-01",
            "port_number": 7777,
        },
    )

    assert response.status_code == 500
