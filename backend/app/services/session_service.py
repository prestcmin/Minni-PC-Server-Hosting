import hashlib
import secrets
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..models.database import User, UserSession, utc_now


def _hash_session_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def create_session(
    database: Session,
    user: User,
) -> str:
    raw_token = secrets.token_urlsafe(32)
    token_hash = _hash_session_token(raw_token)
    now = utc_now()

    user_session = UserSession(
        session_token_hash=token_hash,
        user_id=user.id,
        expires_at=now + timedelta(
            hours=settings.session_expire_hours
        ),
        created_at=now,
        last_seen_at=now,
    )

    user.last_login_at = now

    database.add(user_session)
    database.commit()

    return raw_token


def get_user_from_session(
    database: Session,
    raw_token: str | None,
) -> User | None:
    if not raw_token:
        return None

    token_hash = _hash_session_token(raw_token)
    now = utc_now()

    user_session = database.scalar(
        select(UserSession)
        .where(
            UserSession.session_token_hash == token_hash,
            UserSession.revoked_at.is_(None),
            UserSession.expires_at > now,
        )
    )

    if user_session is None:
        return None

    user = database.get(User, user_session.user_id)

    if user is None or not user.is_active:
        return None

    user_session.last_seen_at = now
    database.commit()

    return user


def revoke_session(
    database: Session,
    raw_token: str | None,
) -> bool:
    if not raw_token:
        return False

    token_hash = _hash_session_token(raw_token)

    user_session = database.scalar(
        select(UserSession)
        .where(
            UserSession.session_token_hash == token_hash,
            UserSession.revoked_at.is_(None),
        )
    )

    if user_session is None:
        return False

    user_session.revoked_at = utc_now()
    database.commit()

    return True
