from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from .course import CourseRead


class CourseFavoriteCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    course_id: Annotated[int, Field(gt=0)]


class CourseFavoriteCreateInternal(CourseFavoriteCreate):
    pass


class CourseFavoriteUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass


class CourseFavoriteUpdateInternal(CourseFavoriteUpdate):
    pass


class CourseFavoriteRead(BaseModel):
    id: int
    user_id: int
    course_id: int
    created_at: datetime
    course: CourseRead | None = None
    model_config = ConfigDict(from_attributes=True)


class CourseFavoriteDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
