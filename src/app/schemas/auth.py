from typing import Annotated
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class RegisterUserIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: Annotated[EmailStr, Field(examples=["doliynik1@gmail.com"])]
    password: Annotated[str, Field(min_length=8, examples=["Str1ngst!"])]
    confirm_password: Annotated[str, Field(min_length=8, examples=["Str1ngst!"])]
    terms: bool

    @field_validator("confirm_password")
    def passwords_match(cls, v: str, info):
        password = info.data.get("password")
        if password != v:
            raise ValueError("Passwords do not match")
        return v

    @field_validator("terms")
    def must_accept_terms(cls, v: bool):
        if v is not True:
            raise ValueError("Terms must be accepted")
        return v


class CompleteRegistration(BaseModel):
    model_config = ConfigDict(extra="forbid")

    token: Annotated[str, Field(description="Email verification token sent to the user")]
    name: Annotated[str, Field(min_length=2, max_length=30, example="Ivan")]
    surname: Annotated[str, Field(min_length=2, max_length=30, example="Ivanov")]


class UserEmailResend(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: Annotated[EmailStr, Field(examples=["doliynik1@gmail.com"])]
