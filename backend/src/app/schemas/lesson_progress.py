from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ..core.schemas import TimestampSchema
from ..models.enums import LessonProgressStatus


class LessonProgressBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    lesson_id: Annotated[int, Field(gt=0)]
    status: LessonProgressStatus = LessonProgressStatus.NOT_STARTED
    score: Annotated[int, Field(ge=0, le=100)] = 0
    started_at: datetime | None = None
    completed_at: datetime | None = None


class LessonProgressCreate(LessonProgressBase):
    pass


class LessonProgressCreateInternal(LessonProgressCreate):
    pass


class LessonProgressUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int | None, Field(default=None, gt=0)] = None
    lesson_id: Annotated[int | None, Field(default=None, gt=0)] = None
    status: LessonProgressStatus | None = None
    score: Annotated[int | None, Field(default=None, ge=0, le=100)] = None
    started_at: datetime | None = None
    completed_at: datetime | None = None


class LessonProgressUpdateInternal(LessonProgressUpdate):
    pass


class LessonProgressRead(LessonProgressBase, TimestampSchema):
    id: int
    model_config = ConfigDict(from_attributes=True)


class LessonProgressDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
