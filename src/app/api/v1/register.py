from datetime import datetime, timedelta, UTC
from typing import Annotated

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import settings
from ...core.db.database import async_get_db
from ...core.exceptions.http_exceptions import UnauthorizedException
from ...core.schemas import Token
from ...core.security import (get_password_hash, generate_email_verification_token, ACCESS_TOKEN_EXPIRE_MINUTES,
                              create_access_token, create_refresh_token, authenticate_user)
from ...core.utils.email import send_verification_email
from ...crud.crud_tier import crud_tiers
from ...crud.crud_users import crud_users
from ...crud.crud_pending_user import crud_pending_user
from ...schemas.responses import MessageOut
from ...schemas.auth import RegisterUserIn, CompleteRegistration
from ...schemas.user import UserCreateInternal
from ...schemas.pending_user import PendingUserCreateInternal, PendingUserUpdateInternal, PendingUserRead
from ...api.dependencies import rate_limiter_dependency

router = APIRouter(tags=["register"])


@router.post("/register", response_model=MessageOut, dependencies=[Depends(rate_limiter_dependency)])
async def register_user(
        form_data: Annotated[RegisterUserIn, Depends()],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    email_exists = await crud_users.exists(db=db, email=form_data.email)
    if email_exists:
        raise UnauthorizedException("Email already registered")

    existing = await crud_pending_user.get(db=db, email=form_data.email)
    verification_token = await generate_email_verification_token()

    if existing:
        update_schema = PendingUserUpdateInternal(
            hashed_password=get_password_hash(form_data.password),
            verification_token=verification_token,
            token_expires_at=datetime.now(UTC) + timedelta(hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS)
        )
        await crud_pending_user.update(
            db=db,
            object=update_schema.model_dump(exclude_unset=True),
            email=form_data.email
        )
    else:
        pending_user = PendingUserCreateInternal(
            email=form_data.email,
            hashed_password=get_password_hash(form_data.password),
            terms_accepted=form_data.terms,
            verification_token=verification_token,
            token_expires_at=datetime.now(UTC) + timedelta(hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS))
        await crud_pending_user.create(db=db, object=pending_user, schema_to_select=None)

    await send_verification_email(email=form_data.email, token=verification_token)
    return {"message": "User successfully registered! Check your email to confirm."}


@router.get("/verify-email")
async def verify_email(token: str, db: AsyncSession = Depends(async_get_db)):
    pending = await crud_pending_user.get(db, verification_token=token, token_expires_at__gt=datetime.now(UTC))
    if not pending:
        raise UnauthorizedException("Invalid or expired token")

    return {
        "message": "Token is valid, please complete your profile",
        "email": pending["email"],
        "terms_accepted": pending["terms_accepted"]
    }


@router.post("/complete-registration", response_model=Token)
async def complete_registration(
        response: Response,
        form_data: Annotated[CompleteRegistration, Depends()],
        db: AsyncSession = Depends(async_get_db)
):
    pending = await crud_pending_user.get(
        db,
        verification_token=form_data.token,
        token_expires_at__gt=datetime.now(UTC),
        return_as_model=True,
        schema_to_select=PendingUserRead
    )
    if not pending:
        raise UnauthorizedException("Invalid or expired token")

    username_exists = await crud_users.exists(db=db, username=form_data.username)
    if username_exists:
        raise UnauthorizedException("Username is already taken")

    default_tier = await crud_tiers.get(db=db, name="free")
    default_tier_id = default_tier["id"] if default_tier else None
    user = await crud_users.create(
        db=db,
        object=UserCreateInternal(
            email=pending.email,
            hashed_password=pending.hashed_password,
            name=form_data.name,
            surname=form_data.surname,
            username=form_data.username,
            tier_id=default_tier_id
        )
    )

    await crud_pending_user.delete(db=db, id=pending.id)
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = await create_access_token(data={"sub": user.email}, expires_delta=access_token_expires)

    refresh_token = await create_refresh_token(data={"sub": user.email})
    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60

    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="lax", max_age=max_age
    )

    return {"access_token": access_token, "token_type": "bearer"}
