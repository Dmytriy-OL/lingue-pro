from datetime import datetime
from typing import Annotated, List
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator
from ..core.db.enams import EnglishLevel


class RegisterIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, Field(min_length=2, max_length=50, examples=["Ivan"])]
    surname: Annotated[str, Field(min_length=2, max_length=50, examples=["Ivanov"])]
    email: Annotated[EmailStr, Field(examples=["doliynik1@gmail.com"])]
    password: Annotated[str, Field(min_length=8, examples=["Str1ngst!"])]
    accepted_terms: bool

    @field_validator("accepted_terms")
    def must_accept_terms(cls, v: bool):
        if v is not True:
            raise ValueError("Terms must be accepted")
        return v


class UserRegister(RegisterIn):
    pass


class TeacherRegister(RegisterIn):
    is_adult: bool

    @field_validator("is_adult")
    def must_accept_terms(cls, v: bool):
        if v is not True:
            raise ValueError("Terms must be accepted")
        return v


class LanguageProficiency(BaseModel):
    name: Annotated[str, Field(examples=["Poland"])]
    level: Annotated[
        EnglishLevel,
        Field(description="The level of language proficiency with Enum", examples=["B2"])
    ]


class CompleteRegistration(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, Field(min_length=2, max_length=30, examples=["Ivan"])]
    surname: Annotated[str, Field(min_length=2, max_length=30, examples=["Ivanov"])]


class RegistrationObject(CompleteRegistration):
    token: Annotated[str, Field(description="Email verification token sent to the user")]


class CompleteAboutMe(CompleteRegistration):
    country_of_birth_id: Annotated[int, Field(description="ID country birth person", examples=[1])]
    subject: Annotated[int, Field(description="Choose the language of instruction", examples=[2])]
    price: Annotated[int, Field(ge=5, le=100, description="Price one clock hour lesson in USD", examples=[30])]
    languages_spoken: Annotated[
        list[LanguageProficiency],
        Field(description="Language of level",
              examples=[[
                  {"name": "English", "level": "C1"},
                  {"name": "Ukrainian", "level": "Native"}
              ]])
    ]


class TeacherCertification(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[str | None, Field(description="Title certification", examples=["Professional English"])]
    description: Annotated[str | None, Field(description="Certificate description",
                                             examples=["Specialized course in teaching kids online"])] = None
    year_of_receipt: Annotated[
        int, Field(ge=2000, le=datetime.now().year, description="Period of starting education", examples=[2018])]


class UploadCertification(BaseModel):
    certifications: Annotated[
        List[TeacherCertification],
        Field(default=[], description="List Certification teacher")
    ]


class TeacherEducation(BaseModel):
    model_config = ConfigDict(extra="forbid")

    university: Annotated[
        str, Field(description="The name of the university", examples=["Zhytomyr Polytechnic"])]
    degree: Annotated[
        str | None,
        Field(description="The degree obtained (e.g., Bachelor, Master)", examples=["Bachelor"])
    ] = None
    specialty: Annotated[
        str | None,
        Field(description="Your major or specialty", examples=["121 Software Engineering"])
    ] = None
    start_year: Annotated[
        int | None,
        Field(ge=1970, le=datetime.now().year, description="Year when you started", examples=[2018])
    ] = None
    end_year: Annotated[
        int | None,
        Field(ge=1970, description="Year when you graduated (can be in the future)", examples=[2022])
    ] = None

    @model_validator(mode="after")
    def check_years_logic(self) -> "TeacherEducation":

        if self.start_year and self.end_year:
            if self.end_year < self.start_year:
                raise ValueError("Year of graduation cannot be earlier than year of start")
        return self


class UploadEducation(BaseModel):
    educations: Annotated[
        List[TeacherEducation],
        Field(default=[], description="List of teacher's education records")
    ]


class TeacherDescription(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "title": "Senior English Tutor & IELTS Specialist",
                "about_me": "Certified CELTA teacher with over 8 years of international experience...",
                "experience": "Taught at British Council and specialized in Business English for tech professionals.",
                "motivation": "Helping students break the language barrier and unlock global opportunities."
            }
        }
    )

    title: Annotated[
        str,
        Field(
            min_length=3,
            max_length=255,
            description="Professional headline of the English teacher",
            examples=["IELTS / TOEFL Preparation Expert"]
        )
    ]

    about_me: Annotated[
        str,
        Field(
            min_length=20,
            description="Detailed biography, certifications, and teaching approach",
            examples=["Dedicated ESL teacher focused on communicative language teaching."]
        )
    ]

    experience: Annotated[
        str,
        Field(
            min_length=10,
            description="Summary of teaching history and educational projects",
            examples=["8 years of experience teaching General and Business English."]
        )
    ]

    motivation: Annotated[
        str,
        Field(
            min_length=10,
            description="The teacher's philosophy and why they teach English",
            examples=["I strive to make English accessible and fun for every learner."]
        )
    ]


class UserEmailResend(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: Annotated[
        EmailStr,
        Field(
            description="User email to resend an email (password verification or recovery)",
            examples=["doliynik1@gmail.com"]
        )
    ]
