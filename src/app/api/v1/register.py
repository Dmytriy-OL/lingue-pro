from datetime import datetime, timedelta, UTC
from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession
from ...core.config import settings
from ...core.db.database import async_get_db
from ...core.exceptions.http_exceptions import BadRequestException, DuplicateValueException
from ...core.schemas import Token, MessageOut
from ...core.security import (get_password_hash, generate_email_verification_token, ACCESS_TOKEN_EXPIRE_MINUTES,
                              create_access_token, create_refresh_token)
from ...core.utils.email import send_verification_email
from ...crud.crud_tier import crud_tiers
from ...crud.crud_users import crud_users
from ...schemas.auth import RegisterUserIn, CompleteRegistration, UserEmailResend
from ...schemas.user import UserCreateInternal, UserUpdateInternal, UserRead
from ...api.dependencies import rate_limiter_dependency

router = APIRouter(tags=["register"])


@router.post("/register", response_model=MessageOut, status_code=201,
             dependencies=[Depends(rate_limiter_dependency)])
async def register_user(
        form_data: Annotated[RegisterUserIn, Depends()],
        db: Annotated[AsyncSession, Depends(async_get_db)],
):
    email_exists = await crud_users.exists(db=db, email=form_data.email)
    if email_exists:
        raise DuplicateValueException(detail="Email already registered")

    verification_token = await generate_email_verification_token()
    default_tier = await crud_tiers.get(db=db, name="free")
    default_tier_id = default_tier["id"] if default_tier else None

    create_user = UserCreateInternal(
        email=form_data.email,
        hashed_password=get_password_hash(form_data.password),
        verification_token=verification_token,
        token_expires_at=datetime.now(UTC) + timedelta(
            hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS),
        tier_id=default_tier_id
    )

    await crud_users.create(db=db, object=create_user, schema_to_select=None)
    await send_verification_email(email=form_data.email, token=verification_token)
    return {"message": "OK"}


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
    user = await crud_users.get(db=db, email=form_data.email, schema_to_select=UserRead, return_as_model=True)

    if not user:
        raise BadRequestException("User not found")

    if user.is_email_verified:
        raise BadRequestException("Email already verified")

    new_token = await generate_email_verification_token()

    update_data = UserUpdateInternal(
        verification_token=new_token,
        token_expires_at=datetime.now(UTC) + timedelta(
            hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS
        )
    )

    await crud_users.update(db=db, id=user.id, object=update_data, schema_to_select=None)

    await send_verification_email(email=form_data.email, token=new_token)

    return {"message": "OK"}


@router.post("/complete-registration", response_model=Token, status_code=201,
             dependencies=[Depends(rate_limiter_dependency)])
async def complete_registration(
        response: Response,
        form_data: Annotated[CompleteRegistration, Depends()],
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
        registration_completed=datetime.now(UTC)
    )

    await crud_users.update(db=db, id=user.id, object=update_data, schema_to_select=None)

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = await create_access_token(data={"sub": user.email}, expires_delta=access_token_expires)

    refresh_token = await create_refresh_token(data={"sub": user.email})
    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60

    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="lax",
                        max_age=max_age)

    return {"access_token": access_token, "token_type": "bearer"}
