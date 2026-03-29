from datetime import datetime, timedelta, UTC
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.deps.dependencies import rate_limiter_dependency
from ..core.config import settings
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import DuplicateValueException
from ..core.schemas import MessageOut
from ..core.security import get_password_hash, generate_email_verification_token
from ..core.utils.email import send_verification_email

from ..crud.crud_teachers import crud_teachers
from ..crud.crud_tier import crud_tiers
from ..crud.crud_users import crud_users

from ..schemas.auth import UserRegister, TeacherRegister
from ..schemas.teacher import TeacherCreateInternal, TeacherRead
from ..schemas.user import UserCreateInternal


router = APIRouter(tags=["register"])


@router.post("/register", response_model=MessageOut, status_code=201,
             dependencies=[Depends(rate_limiter_dependency)])
async def register_user(
        form_data: Annotated[UserRegister, Depends()],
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


@router.post("/register/teacher/step-1", response_model=TeacherRead, status_code=201,
             dependencies=[Depends(rate_limiter_dependency)])
async def register_teacher_step_1(
        form_data: TeacherRegister,
        db: Annotated[AsyncSession, Depends(async_get_db)],
):
    email_exists = await crud_users.exists(db=db, email=form_data.email)
    if email_exists:
        raise DuplicateValueException(detail="The email is already registered as a student")

    email_exists = await crud_teachers.exists(db=db, email=form_data.email)
    if email_exists:
        raise DuplicateValueException(detail="The email is already registered as a teacher")

    default_tier = await crud_tiers.get(db=db, name="free")
    default_tier_id = default_tier["id"] if default_tier else None

    create_teacher = TeacherCreateInternal(
        email=form_data.email,
        hashed_password=get_password_hash(form_data.password),
        tier_id=default_tier_id,
        registration_step=1
    )

    new_teacher = await crud_teachers.create(db=db, object=create_teacher, schema_to_select=None)
    return new_teacher
