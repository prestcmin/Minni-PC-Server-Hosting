from getpass import getpass

from sqlalchemy import select

from backend.app.database import SessionLocal
from backend.app.models.database import User
from backend.app.services.password_service import hash_password


MINIMUM_PASSWORD_LENGTH = 12


def create_admin() -> None:
    username = input("Admin username: ").strip()

    if not username:
        raise ValueError(
            "Username cannot be empty."
        )

    password = getpass("Admin password: ")

    if len(password) < MINIMUM_PASSWORD_LENGTH:
        raise ValueError(
            "Password must contain at least "
            f"{MINIMUM_PASSWORD_LENGTH} characters."
        )

    confirmation = getpass(
        "Confirm admin password: "
    )

    if password != confirmation:
        raise ValueError(
            "Passwords do not match."
        )

    database = SessionLocal()

    try:
        existing_user = database.scalar(
            select(User).where(
                User.username == username
            )
        )

        if existing_user is not None:
            raise ValueError(
                f"User '{username}' already exists."
            )

        admin = User(
            username=username,
            password_hash=hash_password(password),
            role="admin",
            is_active=True,
        )

        database.add(admin)
        database.commit()

        print(
            f"Administrator '{username}' created successfully."
        )

    finally:
        database.close()


if __name__ == "__main__":
    create_admin()
