from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, EmailStr, Field, ConfigDict


class PendingUserCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str | None, Field(min_length=2, max_length=30)] = None
    surname: Annotated[str | None, Field(min_length=2, max_length=30)] = None
    username: Annotated[str | None, Field(min_length=2, max_length=20)] = None
    email: EmailStr
    password: Annotated[str, Field(min_length=8)]
    terms_accepted: Literal[True]


class PendingUserCreateInternal(BaseModel):
    name: str | None = None
    surname: str | None = None
    username: str | None = None

    email: EmailStr
    hashed_password: str
    terms_accepted: bool

    verification_token: str
    token_expires_at: datetime


class PendingUserUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    surname: str | None = None
    username: str | None = None

    email: EmailStr | None = None
    hashed_password: str | None = None

    verification_token: str | None = None
    token_expires_at: datetime | None = None


class PendingUserUpdateInternal(PendingUserUpdate):
    pass


class PendingUserDelete(BaseModel):
    id: int


class PendingUserRead(BaseModel):
    id: int
    name: str | None
    surname: str | None
    username: str | None
    hashed_password: str
    email: EmailStr
    terms_accepted: bool
    created_at: datetime
