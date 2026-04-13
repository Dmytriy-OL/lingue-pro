import uuid as uuid_pkg
from datetime import datetime, UTC
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from ..core.schemas import PersistentDeletion, TimestampSchema, UUIDSchema


class TeacherBase(BaseModel):
    name: Annotated[str, Field(min_length=2, max_length=30, default=None, examples=["User Userson"])]
    surname: Annotated[str, Field(min_length=2, max_length=30, default=None, examples=["Userson"])]
    email: Annotated[EmailStr, Field(examples=["user.userson@example.com"])]


class Teacher(TimestampSchema, TeacherBase, UUIDSchema, PersistentDeletion):
    profile_image_url: Annotated[str, Field(default="https://www.profileimageurl.com")]
    hashed_password: str
    is_superuser: bool = False
    tier_id: int | None = None


class TeacherRead(TeacherBase):
    id: int
    uuid: uuid_pkg.UUID
    profile_image_url: str
    languages_spoken: list = []


class TeacherCreate(TeacherBase):
    pass


class TeacherCreateInternal(TeacherBase):
    hashed_password: str
    verification_token: str
    token_expires_at: datetime
    tier_id: int


class TeacherUpdate(BaseModel):
    name: str | None = None


class TeacherUpdateInternal(TeacherUpdate):
    updated_at: datetime


class TeacherDelete(BaseModel):
    pass
