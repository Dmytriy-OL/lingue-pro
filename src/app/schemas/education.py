from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, Field

from ..core.schemas import TimestampSchema, UUIDSchema


class EducationBase(BaseModel):
    university: Annotated[str, Field(max_length=255, examples=["Zhytomyr Polytechnic"])]
    degree: Annotated[str | None, Field(max_length=255, examples=["Bachelor"])] = None
    specialty: Annotated[str | None, Field(max_length=300, examples=["121.Computer Engineering"])] = None
    start_year: Annotated[int | None, Field(ge=1970, le=datetime.now().year, examples=[2022])] = None
    end_year: Annotated[int | None, Field(ge=1970, examples=[2026])] = None


class EducationCreateInternal(EducationBase):
    teacher_id: Annotated[int, Field(gt=0, description="Foreign key to the teacher", examples=[1])]
    diploma_file: Annotated[str | None, Field(max_length=500, description="URL to the uploaded diploma file",
                                              examples=["http:///lingue-pro"])] = None


class EducationUpdate(BaseModel):
    university: Annotated[str | None, Field(max_length=255, examples=["Zhytomyr Polytechnic"])] = None
    degree: Annotated[str | None, Field(max_length=255, examples=["Master"])] = None
    specialty: Annotated[str | None, Field(max_length=300, examples=["122.Engineering"])] = None
    start_year: Annotated[int | None, Field(ge=1970, le=datetime.now().year, examples=[2022])] = None
    end_year: Annotated[int | None, Field(ge=1970, examples=[2026])] = None


class EducationUpdateInternal(EducationUpdate):
    pass


class EducationRead(EducationBase, UUIDSchema, TimestampSchema):
    diploma_file: Annotated[str | None, Field(max_length=500, description="URL to the uploaded diploma file",
                                              examples=["http:///lingue-pro"])] = None


class EducationDelete(BaseModel):
    pass
