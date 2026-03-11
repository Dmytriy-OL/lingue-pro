from datetime import datetime, UTC
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from ..core.schemas import PersistentDeletion, TimestampSchema, UUIDSchema


class UserBase(BaseModel):
    name: Annotated[str | None, Field(min_length=2, max_length=30, default=None, examples=["User Userson"])]
    surname: Annotated[str | None, Field(min_length=2, max_length=30, default=None, examples=["Userson"])]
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
    is_email_verified: bool

    model_config = {"from_attributes": True}


class UserCreate(UserBase):
    model_config = ConfigDict(extra="forbid")

    pass


class UserCreateInternal(UserBase):
    hashed_password: str
    verification_token: str
    token_expires_at: datetime
    terms_accepted: bool = True
    tier_id: int | None = None


class UserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str | None, Field(min_length=2, max_length=30, examples=["User Userberg"], default=None)]
    email: Annotated[EmailStr | None, Field(examples=["user.userberg@example.com"], default=None)]
    profile_image_url: Annotated[
        str | None,
        Field(
            pattern=r"^(https?|ftp)://[^\s/$.?#].[^\s]*$", examples=["https://www.profileimageurl.com"], default=None
        ),
    ]


class UserUpdateInternal(BaseModel):
    name: Optional[str] = None
    surname: Optional[str] = None
    is_email_verified: bool = False
    verification_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    registration_completed: Optional[datetime] = None


class UserTierUpdate(BaseModel):
    tier_id: int


class UserDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_deleted: bool
    deleted_at: datetime


class UserRestoreDeleted(BaseModel):
    is_deleted: bool
