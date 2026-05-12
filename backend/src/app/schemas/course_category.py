from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ..core.schemas import TimestampSchema


class CourseCategoryBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, Field(min_length=2, max_length=80)]
    slug: Annotated[str, Field(min_length=2, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    description: str | None = None


class CourseCategoryCreate(CourseCategoryBase):
    pass


class CourseCategoryCreateInternal(CourseCategoryCreate):
    pass


class CourseCategoryUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str | None, Field(default=None, min_length=2, max_length=80)] = None
    slug: Annotated[
        str | None,
        Field(default=None, min_length=2, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$"),
    ] = None
    description: str | None = None


class CourseCategoryUpdateInternal(CourseCategoryUpdate):
    pass


class CourseCategoryRead(CourseCategoryBase, TimestampSchema):
    id: int
    model_config = ConfigDict(from_attributes=True)


class CourseCategoryDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
