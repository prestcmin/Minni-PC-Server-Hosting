from backend.app.services.password_service import (
    hash_password,
    verify_password,
)


def test_password_is_hashed_and_verified():
    password = "correct-test-password"

    password_hash = hash_password(password)

    assert password_hash != password
    assert verify_password(password, password_hash) is True
    assert verify_password("wrong-password", password_hash) is False
