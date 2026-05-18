from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ..core.schemas import TimestampSchema
from ..models.enums import ContentType, ExerciseType


class ExerciseBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[str, Field(min_length=2, max_length=120)]
    prompt: Annotated[str, Field(min_length=1)]
    exercise_type: ExerciseType
    content_type: ContentType = ContentType.TEXT
    audio_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    video_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    image_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    options_json: str | None = None
    correct_answer: str | None = None
    explanation: str | None = None
    time_limit_seconds: Annotated[int | None, Field(default=None, ge=1, le=7200)] = None
    points: Annotated[int, Field(ge=0, le=1000)] = 10
    position: Annotated[int, Field(ge=1, le=10000)] = 1


class ExerciseCreate(ExerciseBase):
    pass


class ExerciseCreateInternal(ExerciseBase):
    lesson_id: Annotated[int, Field(gt=0)]


class ExerciseUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lesson_id: Annotated[int | None, Field(default=None, gt=0)] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=120)] = None
    prompt: Annotated[str | None, Field(default=None, min_length=1)] = None
    exercise_type: ExerciseType | None = None
    content_type: ContentType | None = None
    audio_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    video_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    image_url: Annotated[str | None, Field(default=None, max_length=512)] = None
    options_json: str | None = None
    correct_answer: str | None = None
    explanation: str | None = None
    time_limit_seconds: Annotated[int | None, Field(default=None, ge=1, le=7200)] = None
    points: Annotated[int | None, Field(default=None, ge=0, le=1000)] = None
    position: Annotated[int | None, Field(default=None, ge=1, le=10000)] = None


class ExerciseUpdateInternal(ExerciseUpdate):
    pass


class ExerciseRead(ExerciseBase, TimestampSchema):
    id: int
    lesson_id: Annotated[int, Field(gt=0)]
    model_config = ConfigDict(from_attributes=True)


class ExerciseDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
