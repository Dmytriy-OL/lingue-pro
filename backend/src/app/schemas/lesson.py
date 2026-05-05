from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ..core.schemas import TimestampSchema
from ..models.enums import ContentType


class LessonBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[str, Field(min_length=2, max_length=120)]
    objective: Annotated[str, Field(min_length=1)]
    summary: Annotated[str | None, Field(default=None, max_length=500)] = None
    theory_text: str | None = None
    rules_text: str | None = None
    examples_text: str | None = None
    content_type: ContentType = ContentType.MIXED
    image_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    video_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    audio_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    transcript: str | None = None
    materials_json: str | None = None
    position: Annotated[int, Field(ge=1, le=10000)] = 1
    xp_reward: Annotated[int, Field(ge=0, le=1000)] = 30


class LessonCreate(LessonBase):
    pass


class LessonCreateInternal(LessonBase):
    course_id: Annotated[int, Field(gt=0)]
    unit_id: Annotated[int | None, Field(default=None, gt=0)] = None


class LessonUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int | None, Field(default=None, gt=0)] = None
    unit_id: Annotated[int | None, Field(default=None, gt=0)] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=120)] = None
    objective: Annotated[str | None, Field(default=None, min_length=1)] = None
    summary: Annotated[str | None, Field(default=None, max_length=500)] = None
    theory_text: str | None = None
    rules_text: str | None = None
    examples_text: str | None = None
    content_type: ContentType | None = None
    image_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    video_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    audio_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    transcript: str | None = None
    materials_json: str | None = None
    position: Annotated[int | None, Field(default=None, ge=1, le=10000)] = None
    xp_reward: Annotated[int | None, Field(default=None, ge=0, le=1000)] = None


class LessonUpdateInternal(LessonUpdate):
    pass


class LessonRead(LessonBase, TimestampSchema):
    id: int
    course_id: Annotated[int, Field(gt=0)]
    unit_id: Annotated[int | None, Field(default=None, gt=0)] = None
    model_config = ConfigDict(from_attributes=True)


class LessonDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
