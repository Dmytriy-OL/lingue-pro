from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from ..core.db.enams import LanguageLevel, StudyGoal
from ..models.enums import ContentType, CourseStatus, ExerciseType, LessonProgressStatus


class UserAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    name: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None
    surname: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None
    password: Annotated[str, Field(min_length=8)]
    tier_id: int | None = None
    is_superuser: bool = False


class UserAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr | None = None
    name: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None
    surname: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None
    password: Annotated[str | None, Field(default=None, min_length=8)] = None
    tier_id: int | None = None
    is_superuser: bool | None = None
    is_email_verified: bool | None = None


class UserAdminInternal(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr | None = None
    name: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None
    surname: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None
    hashed_password: str | None = None
    tier_id: int | None = None
    is_superuser: bool | None = None
    is_email_verified: bool | None = None


class UserLanguageAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    language_id: Annotated[int, Field(gt=0)]
    level: LanguageLevel = LanguageLevel.A1
    study_goal: StudyGoal | None = None
    preferred_hours_per_week: Annotated[int, Field(ge=1, le=40, default=2)] = 2


class PostCreateAdmin(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[str, Field(min_length=2, max_length=30)]
    text: Annotated[str, Field(min_length=1, max_length=63206)]
    created_by_user_id: int | None = None
    created_by_teacher_id: int | None = None
    media_url: str | None = None


class CourseAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language_id: Annotated[
        int,
        Field(
            gt=0,
            title="Language",
            description="ID мови з розділу Languages. У списку Languages мова показана як: id — українська / English (ISO).",
            examples=[1],
        ),
    ]
    title: Annotated[str, Field(min_length=2, max_length=120)]
    description: Annotated[str, Field(min_length=1)]
    image_url: Annotated[str | None, Field(default=None, max_length=500)] = None
    level: LanguageLevel
    study_goal: StudyGoal
    status: CourseStatus = CourseStatus.DRAFT
    estimated_hours: Annotated[int, Field(ge=1, le=500)] = 10
    difficulty_score: Annotated[int, Field(ge=1, le=5)] = 1
    price: Annotated[float, Field(ge=0)] = 0.0
    is_premium: bool = False


class CourseAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language_id: Annotated[
        int | None,
        Field(
            default=None,
            gt=0,
            title="Language",
            description="ID мови з розділу Languages. У списку Languages мова показана як: id — українська / English (ISO).",
            examples=[1],
        ),
    ] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=120)] = None
    description: Annotated[str | None, Field(default=None, min_length=1)] = None
    image_url: Annotated[str | None, Field(default=None, max_length=500)] = None
    level: LanguageLevel | None = None
    study_goal: StudyGoal | None = None
    status: CourseStatus | None = None
    estimated_hours: Annotated[int | None, Field(default=None, ge=1, le=500)] = None
    difficulty_score: Annotated[int | None, Field(default=None, ge=1, le=5)] = None
    price: Annotated[float | None, Field(default=None, ge=0)] = None
    is_premium: bool | None = None


class CourseCategoryAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, Field(min_length=2, max_length=80)]
    slug: Annotated[str, Field(min_length=2, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    description: str | None = None


class CourseCategoryAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str | None, Field(default=None, min_length=2, max_length=80)] = None
    slug: Annotated[
        str | None,
        Field(default=None, min_length=2, max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$"),
    ] = None
    description: str | None = None


class CourseCategoryLinkAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int, Field(gt=0)]
    category_id: Annotated[int, Field(gt=0)]


class CourseCategoryLinkAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int | None, Field(default=None, gt=0)] = None
    category_id: Annotated[int | None, Field(default=None, gt=0)] = None


class CourseLearningOutcomeAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int, Field(gt=0)]
    title: Annotated[str, Field(min_length=2, max_length=160)]
    description: str | None = None
    position: Annotated[int, Field(ge=1, le=10000)] = 1


class CourseLearningOutcomeAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int | None, Field(default=None, gt=0)] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=160)] = None
    description: str | None = None
    position: Annotated[int | None, Field(default=None, ge=1, le=10000)] = None


class CourseFavoriteAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    course_id: Annotated[int, Field(gt=0)]


class CourseFavoriteAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass


class LessonAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int, Field(gt=0)]
    unit_id: Annotated[int | None, Field(default=None, gt=0)] = None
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


class LessonAdminUpdate(BaseModel):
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


class ExerciseAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lesson_id: Annotated[int, Field(gt=0)]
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


class ExerciseAdminUpdate(BaseModel):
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


class CourseUnitAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[
        int,
        Field(
            gt=0,
            title="Course ID",
            description="ID курсу з розділу Course.",
            examples=[1],
        ),
    ]
    title: Annotated[str, Field(min_length=2, max_length=120)]
    description: str | None = None
    position: Annotated[int, Field(ge=1, le=10000)] = 1


class CourseUnitAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    course_id: Annotated[int | None, Field(default=None, gt=0)] = None
    title: Annotated[str | None, Field(default=None, min_length=2, max_length=120)] = None
    description: str | None = None
    position: Annotated[int | None, Field(default=None, ge=1, le=10000)] = None


class LessonProgressAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    lesson_id: Annotated[int, Field(gt=0)]
    status: LessonProgressStatus = LessonProgressStatus.NOT_STARTED
    score: Annotated[int, Field(ge=0, le=100)] = 0


class LessonProgressAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int | None, Field(default=None, gt=0)] = None
    lesson_id: Annotated[int | None, Field(default=None, gt=0)] = None
    status: LessonProgressStatus | None = None
    score: Annotated[int | None, Field(default=None, ge=0, le=100)] = None


class ExerciseAttemptAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    exercise_id: Annotated[int, Field(gt=0)]
    answer: str | None = None
    is_correct: bool | None = None
    score: Annotated[int, Field(ge=0, le=1000)] = 0
    time_spent_seconds: Annotated[int | None, Field(default=None, ge=0, le=86400)] = None


class ExerciseAttemptAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int | None, Field(default=None, gt=0)] = None
    exercise_id: Annotated[int | None, Field(default=None, gt=0)] = None
    answer: str | None = None
    is_correct: bool | None = None
    score: Annotated[int | None, Field(default=None, ge=0, le=1000)] = None
    time_spent_seconds: Annotated[int | None, Field(default=None, ge=0, le=86400)] = None


class UserXpBalanceAdminCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int, Field(gt=0)]
    total_xp: Annotated[int, Field(ge=0)] = 0


class UserXpBalanceAdminUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    user_id: Annotated[int | None, Field(default=None, gt=0)] = None
    total_xp: Annotated[int | None, Field(default=None, ge=0)] = None

