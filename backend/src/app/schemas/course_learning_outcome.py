from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field


class CourseLearningOutcomeBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int, Field(gt=0)]
    title: Annotated[str, Field(min_length=2, max_length=160)]
    description: str | None = None
    position: Annotated[int, Field(ge=1, le=10000)] = 1


class CourseLearningOutcomeCreate(CourseLearningOutcomeBase):
    pass


class CourseLearningOutcomeCreateInternal(CourseLearningOutcomeCreate):
    pass


class CourseLearningOutcomeUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int | None, Field(default=None, gt=0)] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=160)] = None
    description: str | None = None
    position: Annotated[int | None, Field(default=None, ge=1, le=10000)] = None


class CourseLearningOutcomeUpdateInternal(CourseLearningOutcomeUpdate):
    pass


class CourseLearningOutcomeRead(CourseLearningOutcomeBase):
    id: int
    model_config = ConfigDict(from_attributes=True)


class CourseLearningOutcomeDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
