from fastapi import (
    APIRouter,
    Cookie,
    Depends,
    HTTPException,
    Response,
)
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models.auth import (
    LoginRequest,
    LoginResponse,
    UserResponse,
)
from ..models.database import User
from ..services.password_service import verify_password
from ..services.session_service import (
    create_session,
    get_user_from_session,
    revoke_session,
)


router = APIRouter(
    prefix="/auth",
    tags=["authentication"],
)


def serialize_user(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        username=user.username,
        role=user.role,
        is_active=user.is_active,
    )


@router.post(
    "/login",
    response_model=LoginResponse,
)
def login(
    request: LoginRequest,
    response: Response,
    database: Session = Depends(get_db),
):
    user = database.scalar(
        select(User).where(
            User.username == request.username
        )
    )

    if (
        user is None
        or not user.is_active
        or not verify_password(
            request.password,
            user.password_hash,
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password.",
        )

    session_token = create_session(
        database,
        user,
    )

    response.set_cookie(
        key=settings.session_cookie_name,
        value=session_token,
        max_age=settings.session_expire_hours * 60 * 60,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite="lax",
    )

    return LoginResponse(
        success=True,
        user=serialize_user(user),
    )


@router.get(
    "/me",
    response_model=UserResponse,
)
def current_user(
    session_token: str | None = Cookie(
        default=None,
        alias=settings.session_cookie_name,
    ),
    database: Session = Depends(get_db),
):
    user = get_user_from_session(
        database,
        session_token,
    )

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
        )

    return serialize_user(user)


@router.post("/logout")
def logout(
    response: Response,
    session_token: str | None = Cookie(
        default=None,
        alias=settings.session_cookie_name,
    ),
    database: Session = Depends(get_db),
):
    revoke_session(
        database,
        session_token,
    )

    response.delete_cookie(
        key=settings.session_cookie_name,
        httponly=True,
        secure=settings.session_cookie_secure,
        samesite="lax",
    )

    return {
        "success": True,
        "message": "Logged out successfully.",
    }
