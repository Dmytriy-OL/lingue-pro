from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field


class CourseCategoryLinkBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int, Field(gt=0)]
    category_id: Annotated[int, Field(gt=0)]


class CourseCategoryLinkCreate(CourseCategoryLinkBase):
    pass


class CourseCategoryLinkCreateInternal(CourseCategoryLinkCreate):
    pass


class CourseCategoryLinkUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int | None, Field(default=None, gt=0)] = None
    category_id: Annotated[int | None, Field(default=None, gt=0)] = None


class CourseCategoryLinkUpdateInternal(CourseCategoryLinkUpdate):
    pass


class CourseCategoryLinkRead(CourseCategoryLinkBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class CourseCategoryLinkDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
