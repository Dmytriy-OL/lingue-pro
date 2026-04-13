from datetime import datetime, timedelta, UTC
from typing import Annotated

from fastapi import APIRouter, Depends, Response
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.deps.dependencies import rate_limiter_dependency
from ..core.config import settings
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import BadRequestException, UnauthorizedException
from ..core.schemas import Token, MessageOut, RefreshRequest
from ..core.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    TokenType,
    authenticate_user,
    create_access_token,
    create_refresh_token,
    verify_token,
    generate_email_verification_token, get_password_hash
)
from ..core.utils.email import send_verification_email, password_change_letter
from ..crud.crud_teachers import crud_teachers
from ..crud.crud_users import crud_users
from ..schemas.auth import UserEmailResend
from ..schemas.user import UserPasswordReset

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=Token, dependencies=[Depends(rate_limiter_dependency)])
async def login_for_access_token(
        form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> Token:
    account = await authenticate_user(username_or_email=form_data.username, password=form_data.password, db=db)

    if not account:
        raise UnauthorizedException("Wrong email or password.")

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    token_data = {
        "sub": account["email"],
        "role": account["role"]
    }

    access_token = await create_access_token(data=token_data, expires_delta=access_token_expires)
    refresh_token = await create_refresh_token(data=token_data)

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer"
    )


@router.post("/refresh")
async def refresh_access_token(data: RefreshRequest, db: AsyncSession = Depends(async_get_db)) -> dict[str, str]:
    user_data = await verify_token(data.refresh_token, TokenType.REFRESH, db)
    if not user_data:
        raise UnauthorizedException("Invalid refresh token.")

    new_access_token = await create_access_token(data={"sub": user_data.username_or_email})

    return {
        "access_token": new_access_token,
        "refresh_token": data.refresh_token,
        "token_type": "bearer"
    }


@router.get("/verify-email", response_model=Token, status_code=200,
            dependencies=[Depends(rate_limiter_dependency)])
async def verify_email(response: Response, token: str, db: AsyncSession = Depends(async_get_db)):
    target = await crud_users.get(db, verification_token=token, token_expires_at__gt=datetime.now(UTC))
    current_crud = crud_users

    if not target:
        target = await crud_teachers.get(db, verification_token=token, token_expires_at__gt=datetime.now(UTC))
        current_crud = crud_teachers

    if not target:
        raise BadRequestException("Invalid or expired token")

    await current_crud.update(
        db=db,
        id=target["id"],
        object={
            "is_email_verified": True,
            "verification_token": None,
            "token_expires_at": None,
            "registration_completed_at": datetime.now(UTC)
        }
    )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = await create_access_token(data={"sub": target["email"]}, expires_delta=access_token_expires)

    refresh_token = await create_refresh_token(data={"sub": target["email"]})
    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60

    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="lax",
                        max_age=max_age)

    return {"access_token": access_token, "token_type": "bearer", "refresh_token": refresh_token}


@router.post("/resend-verification", response_model=MessageOut,
             dependencies=[Depends(rate_limiter_dependency)])
async def resend_verification_email(
        form_data: UserEmailResend,
        db: AsyncSession = Depends(async_get_db)
):
    target = await crud_users.get(db, email=form_data.email)
    current_crud = crud_users

    if not target:
        target = await crud_teachers.get(db, email=form_data.email)
        current_crud = crud_teachers

    if not target:
        raise BadRequestException("User not found")

    if target["is_email_verified"]:
        raise BadRequestException("Email already verified")

    new_token = await generate_email_verification_token()

    await current_crud.update(
        db=db,
        id=target["id"],
        object={
            "verification_token": new_token,
            "token_expires_at": datetime.now(UTC) + timedelta(
                hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS)
        }
    )

    await send_verification_email(email=form_data.email, token=new_token)

    return {"message": "OK"}


@router.post("/forgot-password", response_model=MessageOut)
async def forgot_password_request(
        email_data: UserEmailResend,
        db: Annotated[AsyncSession, Depends(async_get_db)]
):
    account = await crud_users.get(db=db, email=email_data.email) or \
              await crud_teachers.get(db=db, email=email_data.email)

    if not account:
        return {"message": "If this email exists, a reset link has been sent."}

    token = await generate_email_verification_token()

    repo = crud_users if hasattr(account, 'username') else crud_teachers
    await repo.update(db=db, id=account.id, object={
        "verification_token": token,
        "token_expires_at": datetime.now(UTC) + timedelta(minutes=settings.EMAIL_CHANGE_PASSWORD)
    })

    await password_change_letter(email=account.email, token=token)

    return {"message": "If this email exists, a reset link has been sent."}


@router.get("/forgot-password-verify", response_model=MessageOut)
async def verify_reset_token(token: str, db: AsyncSession = Depends(async_get_db)):
    account = await crud_users.get(db, verification_token=token) or \
              await crud_teachers.get(db, verification_token=token)

    if not account or account["token_expires_at"].replace(tzinfo=UTC) < datetime.now(UTC):
        raise BadRequestException("Invalid or expired token")

    return {"message": "ОК"}


@router.post("/created-password", response_model=Token)
async def created_new_password(
        response: Response,
        form_data: UserPasswordReset,
        db: AsyncSession = Depends(async_get_db)
):
    account = await crud_users.get(db, verification_token=form_data.token)
    repo = crud_users
    role = "student"

    if not account:
        account = await crud_teachers.get(db, verification_token=form_data.token)
        repo = crud_teachers
        role = "teacher"

    if not account or account["token_expires_at"].replace(tzinfo=UTC) < datetime.now(UTC):
        raise BadRequestException("Invalid or expired token")

    update_data = {
        "hashed_password": get_password_hash(form_data.new_password),
        "verification_token": None,
        "token_expires_at": None,
    }
    await repo.update(db=db, id=account["id"], object=update_data)
    token_payload = {"sub": account["email"], "role": role}

    access_token = await create_access_token(data=token_payload)
    refresh_token = await create_refresh_token(data=token_payload)

    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=max_age
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }
