from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ..core.schemas import TimestampSchema


class CourseUnitBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int, Field(gt=0)]
    title: Annotated[str, Field(min_length=2, max_length=120)]
    description: str | None = None
    position: Annotated[int, Field(ge=1, le=10000)] = 1


class CourseUnitCreate(CourseUnitBase):
    pass


class CourseUnitCreateInternal(CourseUnitCreate):
    pass


class CourseUnitUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int | None, Field(default=None, gt=0)] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=120)] = None
    description: str | None = None
    position: Annotated[int | None, Field(default=None, ge=1, le=10000)] = None


class CourseUnitUpdateInternal(CourseUnitUpdate):
    pass


class CourseUnitRead(CourseUnitBase, TimestampSchema):
    id: int
    model_config = ConfigDict(from_attributes=True)


class CourseUnitDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
