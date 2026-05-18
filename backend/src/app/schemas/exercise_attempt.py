from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ..core.schemas import TimestampSchema


class ExerciseAttemptBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    exercise_id: Annotated[int, Field(gt=0)]
    answer: str | None = None
    is_correct: bool | None = None
    score: Annotated[int, Field(ge=0, le=1000)] = 0
    time_spent_seconds: Annotated[int | None, Field(default=None, ge=0, le=86400)] = None


class ExerciseAttemptCreate(ExerciseAttemptBase):
    pass


class ExerciseAttemptSubmit(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answer: str | None = None
    time_spent_seconds: Annotated[int | None, Field(default=None, ge=0, le=86400)] = None


class ExerciseAttemptCreateInternal(ExerciseAttemptCreate):
    pass


class ExerciseAttemptUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int | None, Field(default=None, gt=0)] = None
    exercise_id: Annotated[int | None, Field(default=None, gt=0)] = None
    answer: str | None = None
    is_correct: bool | None = None
    score: Annotated[int | None, Field(default=None, ge=0, le=1000)] = None
    time_spent_seconds: Annotated[int | None, Field(default=None, ge=0, le=86400)] = None


class ExerciseAttemptUpdateInternal(ExerciseAttemptUpdate):
    pass


class ExerciseAttemptRead(ExerciseAttemptBase, TimestampSchema):
    id: int
    awarded_xp: int = 0
    user_total_xp: int = 0
    model_config = ConfigDict(from_attributes=True)


class ExerciseAttemptDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
