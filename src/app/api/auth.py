from datetime import datetime, timedelta, UTC
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.deps.dependencies import rate_limiter_dependency
from ..core.config import settings
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import BadRequestException, UnauthorizedException
from ..core.schemas import Token, MessageOut
from ..core.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    TokenType,
    authenticate_user,
    create_access_token,
    create_refresh_token,
    verify_token,
    generate_email_verification_token
)
from ..core.utils.email import send_verification_email
from ..crud.crud_users import crud_users
from ..schemas.auth import RegistrationUser, UserEmailResend
from ..schemas.user import UserUpdateInternal, UserRead

router = APIRouter(tags=["auth"])


@router.post("/login", response_model=Token, dependencies=[Depends(rate_limiter_dependency)])
async def login_for_access_token(
        response: Response,
        form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    user = await authenticate_user(username_or_email=form_data.username, password=form_data.password, db=db)
    if not user:
        raise UnauthorizedException("Wrong username, email or password.")

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = await create_access_token(data={"sub": user["email"]}, expires_delta=access_token_expires)

    refresh_token = await create_refresh_token(data={"sub": user["email"]})
    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60

    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="lax", max_age=max_age
    )

    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/refresh")
async def refresh_access_token(request: Request, db: AsyncSession = Depends(async_get_db)) -> dict[str, str]:
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise UnauthorizedException("Refresh token missing.")

    user_data = await verify_token(refresh_token, TokenType.REFRESH, db)
    if not user_data:
        raise UnauthorizedException("Invalid refresh token.")

    new_access_token = await create_access_token(data={"sub": user_data.username_or_email})
    return {"access_token": new_access_token, "token_type": "bearer"}


@router.get("/verify-email", response_model=MessageOut, status_code=200,
            dependencies=[Depends(rate_limiter_dependency)])
async def verify_email(token: str, db: AsyncSession = Depends(async_get_db)):
    user = await crud_users.get(db, verification_token=token, token_expires_at__gt=datetime.now(UTC))
    if not user:
        raise BadRequestException("Invalid or expired token")

    return {"message": "ОК"}


@router.post("/resend-verification", response_model=MessageOut,
             dependencies=[Depends(rate_limiter_dependency)])
async def resend_verification_email(
        form_data: Annotated[UserEmailResend, Depends()],
        db: AsyncSession = Depends(async_get_db)
):
    user = await crud_users.get(db=db, email=form_data.email)

    if not user:
        raise BadRequestException("User not found")

    if user["is_email_verified"]:
        raise BadRequestException("Email already verified")

    new_token = await generate_email_verification_token()

    update_data = UserUpdateInternal(
        verification_token=new_token,
        token_expires_at=datetime.now(UTC) + timedelta(
            hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS
        )
    )

    await crud_users.update(db=db, id=user["id"], object=update_data, schema_to_select=None)

    await send_verification_email(email=form_data.email, token=new_token)

    return {"message": "OK"}


# ------------- verification is complete -------------

@router.post("/complete-registration", response_model=Token, status_code=201,
             dependencies=[Depends(rate_limiter_dependency)])
async def complete_registration(
        response: Response,
        form_data: Annotated[RegistrationUser, Depends()],
        db: AsyncSession = Depends(async_get_db)
):
    user = await crud_users.get(
        db,
        verification_token=form_data.token,
        token_expires_at__gt=datetime.now(UTC),
        schema_to_select=UserRead,
        return_as_model=True
    )

    if not user:
        raise BadRequestException("Invalid or expired token")

    update_data = UserUpdateInternal(
        name=form_data.name,
        surname=form_data.surname,
        is_email_verified=True,
        verification_token=None,
        token_expires_at=None,
        registration_completed_at=datetime.now(UTC)
    )

    await crud_users.update(db=db, id=user.id, object=update_data, schema_to_select=None)

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = await create_access_token(data={"sub": user.email}, expires_delta=access_token_expires)

    refresh_token = await create_refresh_token(data={"sub": user.email})
    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60

    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="lax",
                        max_age=max_age)

    return {"access_token": access_token, "token_type": "bearer"}
