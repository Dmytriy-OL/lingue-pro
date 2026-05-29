from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from ..core.db.enams import LanguageLevel, StudyGoal
from ..core.schemas import TimestampSchema
from ..models.enums import CourseStatus, EnrollmentStatus
from .course_category import CourseCategoryRead
from .course_learning_outcome import CourseLearningOutcomeRead
from .exercise import ExerciseRead
from .lesson import LessonRead


class CourseBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language_id: Annotated[int, Field(gt=0)]
    title: Annotated[str, Field(min_length=2, max_length=120)]
    description: Annotated[str, Field(min_length=1)]
    image_url: Annotated[str | None, Field(default=None, max_length=500)] = None
    certificate_url: Annotated[str | None, Field(default=None, max_length=500)] = None
    level: LanguageLevel
    study_goal: StudyGoal
    status: CourseStatus = CourseStatus.DRAFT
    estimated_hours: Annotated[int, Field(ge=1, le=500)] = 10
    difficulty_score: Annotated[int, Field(ge=1, le=5)] = 1
    price: Annotated[float, Field(ge=0)] = 0.0
    is_premium: bool = False


class CourseCreate(CourseBase):
    pass


class CourseCreateInternal(CourseCreate):
    pass


class CourseUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language_id: Annotated[int | None, Field(default=None, gt=0)] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=120)] = None
    description: Annotated[str | None, Field(default=None, min_length=1)] = None
    image_url: Annotated[str | None, Field(default=None, max_length=500)] = None
    certificate_url: Annotated[str | None, Field(default=None, max_length=500)] = None
    level: LanguageLevel | None = None
    study_goal: StudyGoal | None = None
    status: CourseStatus | None = None
    estimated_hours: Annotated[int | None, Field(default=None, ge=1, le=500)] = None
    difficulty_score: Annotated[int | None, Field(default=None, ge=1, le=5)] = None
    price: Annotated[float | None, Field(default=None, ge=0)] = None
    is_premium: bool | None = None


class CourseUpdateInternal(CourseUpdate):
    pass


class CourseRead(CourseBase, TimestampSchema):
    id: int
    categories: list[CourseCategoryRead] = Field(default_factory=list)
    model_config = ConfigDict(from_attributes=True)


class LessonWithExercisesRead(LessonRead):
    exercises: list[ExerciseRead] = Field(default_factory=list)


class ExerciseWithProgressRead(ExerciseRead):
    is_completed: bool = False


class LessonWithExerciseProgressRead(LessonRead):
    exercises: list[ExerciseWithProgressRead] = Field(default_factory=list)


class CourseUnitWithLessonsRead(BaseModel):
    id: int
    course_id: int
    title: str
    description: str | None = None
    position: int
    is_locked: bool = False
    is_completed: bool = False
    lessons: list[LessonWithExerciseProgressRead] = Field(default_factory=list)
    model_config = ConfigDict(from_attributes=True)


class CourseDetailsRead(CourseRead):
    lessons: list[LessonWithExerciseProgressRead] = Field(default_factory=list)
    units: list[CourseUnitWithLessonsRead] = Field(default_factory=list)
    learning_outcomes: list[CourseLearningOutcomeRead] = Field(default_factory=list)
    user_total_xp: int = 0
    is_enrolled: bool = False
    progress_percent: int = 0
    enrollment_status: EnrollmentStatus | None = None



class CourseEnrollmentRead(TimestampSchema):
    id: int
    user_id: int
    course_id: int
    status: EnrollmentStatus
    progress_percent: Annotated[int, Field(ge=0, le=100)]
    course: CourseRead
    model_config = ConfigDict(from_attributes=True)


class CourseDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
