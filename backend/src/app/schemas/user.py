from datetime import datetime, UTC
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from ..core.schemas import PersistentDeletion, TimestampSchema, UUIDSchema


class UserBase(BaseModel):
    name: Annotated[Optional[str], Field(min_length=2, max_length=30, default=None, examples=["User Userson"])] = None
    surname: Annotated[Optional[str], Field(min_length=2, max_length=30, default=None, examples=["Userson"])] = None
    email: Annotated[EmailStr, Field(examples=["user.userson@example.com"])]


class User(TimestampSchema, UserBase, UUIDSchema, PersistentDeletion):
    profile_image_url: Annotated[str, Field(default="https://www.profileimageurl.com")]
    hashed_password: str
    is_superuser: bool = False
    tier_id: int | None = None


class UserRead(BaseModel):
    id: int
    email: EmailStr

    name: Optional[str] = Field(None, min_length=2, max_length=30, examples=["Ivan"])
    surname: Optional[str] = Field(None, min_length=2, max_length=30, examples=["Ivanov"])

    profile_image_url: str
    tier_id: int | None = None
    total_xp: int = 0
    level: int = 1
    friendship_status: Optional[str] = None

    model_config = {"from_attributes": True}


class UserDashboardStatsRead(BaseModel):
    total_xp: int
    level: int
    xp_current_level: int
    xp_next_level: int
    xp_progress_percent: int
    completed_exercises: int
    total_attempts: int
    enrolled_courses: int
    completed_courses: int
    average_course_progress: int
    latest_course_id: int | None = None
    latest_course_title: str | None = None
    latest_course_progress: int = 0


class UserCreate(UserBase):
    model_config = ConfigDict(extra="forbid")

    pass


class UserCreateInternal(UserBase):
    hashed_password: Optional[str] = None
    verification_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    tier_id: int | None = None
    is_email_verified: bool = False
    registration_completed_at: Optional[datetime] = None
    profile_image_url: Optional[str] = None
    telegram_id: Optional[int] = None
    telegram_username: Optional[str] = None


class UserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Optional[str] = None
    surname: Optional[str] = None


class UserUpdateInternal(BaseModel):
    name: Optional[str] = None
    surname: Optional[str] = None
    is_email_verified: bool = False
    verification_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    registration_completed_at: Optional[datetime] = None
    telegram_id: Optional[int] = None
    telegram_username: Optional[str] = None


class NewPasswordBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    new_password: Annotated[str, Field(min_length=8, examples=["Userson2323"])]
    confirm_password: Annotated[str, Field(min_length=8, examples=["Userson2323"])]

    @field_validator("confirm_password")
    def passwords_match(cls, v: str, info):
        password = info.data.get("new_password")
        if password != v:
            raise ValueError("Passwords do not match")
        return v


class UserPasswordUpdate(NewPasswordBase):
    model_config = ConfigDict(extra="forbid")

    old_password: Annotated[str, Field(min_length=8, examples=["Userson2323"])]


class UserPasswordReset(NewPasswordBase):
    model_config = ConfigDict(extra="forbid")

    token: Annotated[str, Field(min_length=32, max_length=100)]


class UserTierUpdate(BaseModel):
    tier_id: int


class UserDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: Annotated[EmailStr, Field(examples=["user.userson@example.com"])]


class UserDeleteInternal(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_deleted: bool
    deleted_at: datetime
    verification_token: str


class UserRestoreDeleted(BaseModel):
    is_deleted: bool
