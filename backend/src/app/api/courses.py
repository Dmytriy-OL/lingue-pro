from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, File, Request, UploadFile
from fastcrud import PaginatedListResponse, compute_offset, paginated_response
from sqlalchemy import Select, func, select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.deps.dependencies import get_current_superuser, get_current_user
from ..core.db.database import async_get_db
from ..core.db.enams import LanguageLevel, StudyGoal
from ..core.exceptions.http_exceptions import BadRequestException, ForbiddenException, NotFoundException
from ..core.schemas import MessageOut
from ..core.services.r2_service import upload_file_to_r2
from ..crud.crud_courses import crud_courses
from ..crud.crud_exercises import crud_exercises
from ..crud.crud_lessons import crud_lessons
from ..models.course import Course
from ..models.course_enrollment import CourseEnrollment
from ..models.exercise import Exercise
from ..models.enums import CourseStatus, EnrollmentStatus
from ..models.lesson import Lesson
from ..models.user_language import UserLanguage
from ..schemas.course import (
    CourseCreate,
    CourseCreateInternal,
    CourseDetailsRead,
    CourseEnrollmentRead,
    CourseRead,
    CourseUpdate,
    LessonWithExercisesRead,
)
from ..schemas.exercise import ExerciseCreate, ExerciseCreateInternal, ExerciseRead, ExerciseUpdate
from ..schemas.lesson import LessonCreate, LessonCreateInternal, LessonRead, LessonUpdate

router = APIRouter(prefix="/courses", tags=["courses"])


def _validate_media_file(file: UploadFile, expected_kind: str) -> None:
    if not file.content_type:
        raise BadRequestException("File content type is required")
    if not file.content_type.startswith(f"{expected_kind}/"):
        raise BadRequestException(f"Expected a {expected_kind} file, got '{file.content_type}'")


def _apply_course_filters(
    query: Select[tuple[Course]],
    *,
    language_id: int | None,
    level: LanguageLevel | None,
    study_goal: StudyGoal | None,
    is_premium: bool | None,
    title_contains: str | None,
) -> Select[tuple[Course]]:
    if language_id is not None:
        query = query.where(Course.language_id == language_id)
    if level is not None:
        query = query.where(Course.level == level)
    if study_goal is not None:
        query = query.where(Course.study_goal == study_goal)
    if is_premium is not None:
        query = query.where(Course.is_premium == is_premium)
    if title_contains:
        query = query.where(Course.title.ilike(f"%{title_contains.strip()}%"))
    return query


@router.post("", response_model=CourseRead, status_code=201, dependencies=[Depends(get_current_superuser)])
async def write_course(
    request: Request,
    course: CourseCreate,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    created_course = await crud_courses.create(
        db=db,
        object=CourseCreateInternal(**course.model_dump()),
        schema_to_select=CourseRead,
    )
    if created_course is None:
        raise NotFoundException("Failed to create course")
    return created_course


@router.get("", response_model=PaginatedListResponse[CourseRead])
async def read_courses(
    request: Request,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    page: int = 1,
    items_per_page: int = 10,
) -> dict[str, Any]:
    courses_data = await crud_courses.get_multi(
        db=db,
        offset=compute_offset(page, items_per_page),
        limit=items_per_page,
        schema_to_select=CourseRead,
    )
    return paginated_response(crud_data=courses_data, page=page, items_per_page=items_per_page)


@router.get("/catalog", response_model=PaginatedListResponse[CourseRead])
async def read_courses_catalog(
    request: Request,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    language_id: int | None = None,
    level: LanguageLevel | None = None,
    study_goal: StudyGoal | None = None,
    is_premium: bool | None = None,
    title_contains: str | None = None,
    sort_by: Literal["newest", "price_asc", "price_desc", "popular"] = "newest",
    page: int = 1,
    items_per_page: int = 10,
) -> dict[str, Any]:
    query = select(Course).where(Course.status == CourseStatus.PUBLISHED)
    query = _apply_course_filters(
        query,
        language_id=language_id,
        level=level,
        study_goal=study_goal,
        is_premium=is_premium,
        title_contains=title_contains,
    )

    if sort_by == "newest":
        query = query.order_by(Course.created_at.desc(), Course.id.desc())
    elif sort_by == "price_asc":
        query = query.order_by(Course.price.asc(), Course.created_at.desc(), Course.id.desc())
    elif sort_by == "price_desc":
        query = query.order_by(Course.price.desc(), Course.created_at.desc(), Course.id.desc())
    else:
        lesson_count_subquery = (
            select(Lesson.course_id, func.count(Lesson.id).label("lesson_count"))
            .group_by(Lesson.course_id)
            .subquery()
        )
        exercise_count_subquery = (
            select(Lesson.course_id, func.count(Exercise.id).label("exercise_count"))
            .join(Exercise, Exercise.lesson_id == Lesson.id)
            .group_by(Lesson.course_id)
            .subquery()
        )
        query = (
            query.outerjoin(lesson_count_subquery, lesson_count_subquery.c.course_id == Course.id)
            .outerjoin(exercise_count_subquery, exercise_count_subquery.c.course_id == Course.id)
            .order_by(
                (func.coalesce(lesson_count_subquery.c.lesson_count, 0) * 2
                 + func.coalesce(exercise_count_subquery.c.exercise_count, 0)).desc(),
                Course.created_at.desc(),
                Course.id.desc(),
            )
        )

    total_query = select(func.count()).select_from(query.order_by(None).subquery())
    total_count = (await db.execute(total_query)).scalar_one()

    query = query.offset(compute_offset(page, items_per_page)).limit(items_per_page)
    result = await db.execute(query)
    courses = result.scalars().all()
    return paginated_response(
        crud_data={
            "data": [CourseRead.model_validate(course) for course in courses],
            "total_count": total_count,
        },
        page=page,
        items_per_page=items_per_page,
    )


@router.get("/recommended", response_model=list[CourseRead])
async def read_recommended_courses(
    request: Request,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
    limit: int = 20,
) -> list[CourseRead]:
    if current_user.get("account_type") != "student":
        raise ForbiddenException("Only students can get course recommendations")

    safe_limit = min(max(limit, 1), 50)
    prefs_result = await db.execute(select(UserLanguage).where(UserLanguage.user_id == current_user["id"]))
    user_preferences = prefs_result.scalars().all()
    if not user_preferences:
        return []

    language_ids = {pref.language_id for pref in user_preferences}
    courses_result = await db.execute(
        select(Course)
        .where(Course.status == CourseStatus.PUBLISHED)
        .where(Course.language_id.in_(language_ids))
    )
    candidate_courses = courses_result.scalars().all()
    if not candidate_courses:
        return []

    def score_course(course: Course) -> int:
        best_score = 0
        for pref in user_preferences:
            if pref.language_id != course.language_id:
                continue
            score = 2  # language match
            if pref.level == course.level.value:
                score += 2
            if pref.study_goal and pref.study_goal == course.study_goal.value:
                score += 1
            if score > best_score:
                best_score = score
        return best_score

    sorted_courses = sorted(
        candidate_courses,
        key=lambda course: (score_course(course), course.created_at, course.id),
        reverse=True,
    )
    top_courses = sorted_courses[:safe_limit]
    return [CourseRead.model_validate(course) for course in top_courses]


@router.post("/{course_id}/enroll", response_model=MessageOut)
async def enroll_in_course(
    request: Request,
    course_id: int,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    if current_user.get("account_type") != "student":
        raise ForbiddenException("Only students can enroll in courses")

    course_result = await db.execute(
        select(Course)
        .where(Course.id == course_id)
        .where(Course.status == CourseStatus.PUBLISHED)
    )
    course = course_result.scalar_one_or_none()
    if course is None:
        raise NotFoundException("Course not found")

    enrollment_result = await db.execute(
        select(CourseEnrollment)
        .where(CourseEnrollment.user_id == current_user["id"])
        .where(CourseEnrollment.course_id == course_id)
    )
    enrollment = enrollment_result.scalar_one_or_none()

    if enrollment is None:
        db.add(
            CourseEnrollment(
                user_id=current_user["id"],
                course_id=course_id,
                status=EnrollmentStatus.ENROLLED,
                progress_percent=0,
            )
        )
        await db.commit()
        return {"message": "Successfully enrolled in the course"}

    if enrollment.status == EnrollmentStatus.ENROLLED:
        return {"message": "You are already enrolled in this course"}

    enrollment.status = EnrollmentStatus.ENROLLED
    await db.commit()
    return {"message": "Course enrollment reactivated"}


@router.get("/me/enrollments", response_model=PaginatedListResponse[CourseEnrollmentRead])
async def read_my_course_enrollments(
    request: Request,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
    page: int = 1,
    items_per_page: int = 10,
) -> dict[str, Any]:
    if current_user.get("account_type") != "student":
        raise ForbiddenException("Only students have course enrollments")

    base_query = (
        select(CourseEnrollment)
        .options(selectinload(CourseEnrollment.course))
        .where(CourseEnrollment.user_id == current_user["id"])
        .where(CourseEnrollment.status != EnrollmentStatus.CANCELLED)
        .order_by(CourseEnrollment.created_at.desc(), CourseEnrollment.id.desc())
    )

    total_query = select(func.count()).select_from(base_query.order_by(None).subquery())
    total_count = (await db.execute(total_query)).scalar_one()

    query = base_query.offset(compute_offset(page, items_per_page)).limit(items_per_page)
    result = await db.execute(query)
    enrollments = result.scalars().all()
    payload = [
        CourseEnrollmentRead(
            id=enrollment.id,
            user_id=enrollment.user_id,
            course_id=enrollment.course_id,
            status=enrollment.status,
            progress_percent=enrollment.progress_percent,
            created_at=enrollment.created_at,
            updated_at=enrollment.updated_at,
            course=CourseRead.model_validate(enrollment.course),
        )
        for enrollment in enrollments
    ]

    return paginated_response(
        crud_data={"data": payload, "total_count": total_count},
        page=page,
        items_per_page=items_per_page,
    )


@router.delete("/{course_id}/enroll", response_model=MessageOut)
async def cancel_course_enrollment(
    request: Request,
    course_id: int,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    if current_user.get("account_type") != "student":
        raise ForbiddenException("Only students can cancel enrollment")

    result = await db.execute(
        select(CourseEnrollment)
        .where(CourseEnrollment.user_id == current_user["id"])
        .where(CourseEnrollment.course_id == course_id)
    )
    enrollment = result.scalar_one_or_none()
    if enrollment is None or enrollment.status == EnrollmentStatus.CANCELLED:
        raise NotFoundException("Enrollment not found")

    enrollment.status = EnrollmentStatus.CANCELLED
    await db.commit()
    return {"message": "Enrollment cancelled"}


@router.get("/{course_id}/details", response_model=CourseDetailsRead)
async def read_course_details_for_student(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> CourseDetailsRead:
    result = await db.execute(
        select(Course)
        .options(selectinload(Course.lessons).selectinload(Lesson.exercises))
        .where(Course.id == course_id)
        .where(Course.status == CourseStatus.PUBLISHED)
    )
    course = result.scalar_one_or_none()
    if course is None:
        raise NotFoundException("Course not found")

    lessons = [
        LessonWithExercisesRead(
            **LessonRead.model_validate(lesson).model_dump(),
            exercises=[ExerciseRead.model_validate(exercise) for exercise in lesson.exercises],
        )
        for lesson in course.lessons
    ]
    return CourseDetailsRead(
        **CourseRead.model_validate(course).model_dump(),
        lessons=lessons,
    )


@router.get("/{course_id}", response_model=CourseRead)
async def read_course(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    db_course = await crud_courses.get(db=db, id=course_id, schema_to_select=CourseRead)
    if db_course is None:
        raise NotFoundException("Course not found")
    return db_course


@router.patch("/{course_id}", dependencies=[Depends(get_current_superuser)])
async def patch_course(
    request: Request,
    course_id: int,
    values: CourseUpdate,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_course = await crud_courses.get(db=db, id=course_id, schema_to_select=CourseRead)
    if db_course is None:
        raise NotFoundException("Course not found")
    await crud_courses.update(db=db, object=values, id=course_id)
    return {"message": "Course updated"}


@router.delete("/{course_id}", dependencies=[Depends(get_current_superuser)])
async def erase_course(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_course = await crud_courses.get(db=db, id=course_id, schema_to_select=CourseRead)
    if db_course is None:
        raise NotFoundException("Course not found")
    await crud_courses.db_delete(db=db, id=course_id)
    return {"message": "Course deleted from the database"}


@router.post("/{course_id}/lessons", response_model=LessonRead, status_code=201, dependencies=[Depends(get_current_superuser)])
async def write_lesson(
    request: Request,
    course_id: int,
    lesson: LessonCreate,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    db_course = await crud_courses.get(db=db, id=course_id, schema_to_select=CourseRead)
    if db_course is None:
        raise NotFoundException("Course not found")

    lesson_data = lesson.model_dump()
    lesson_data["course_id"] = course_id
    created_lesson = await crud_lessons.create(
        db=db,
        object=LessonCreateInternal(**lesson_data),
        schema_to_select=LessonRead,
    )
    if created_lesson is None:
        raise NotFoundException("Failed to create lesson")
    return created_lesson


@router.get("/{course_id}/lessons", response_model=PaginatedListResponse[LessonRead])
async def read_lessons(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    page: int = 1,
    items_per_page: int = 20,
) -> dict[str, Any]:
    db_course = await crud_courses.get(db=db, id=course_id, schema_to_select=CourseRead)
    if db_course is None:
        raise NotFoundException("Course not found")

    lessons_data = await crud_lessons.get_multi(
        db=db,
        offset=compute_offset(page, items_per_page),
        limit=items_per_page,
        course_id=course_id,
        schema_to_select=LessonRead,
    )
    return paginated_response(crud_data=lessons_data, page=page, items_per_page=items_per_page)


@router.patch("/lessons/{lesson_id}", dependencies=[Depends(get_current_superuser)])
async def patch_lesson(
    request: Request,
    lesson_id: int,
    values: LessonUpdate,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_lesson = await crud_lessons.get(db=db, id=lesson_id, schema_to_select=LessonRead)
    if db_lesson is None:
        raise NotFoundException("Lesson not found")
    await crud_lessons.update(db=db, object=values, id=lesson_id)
    return {"message": "Lesson updated"}


@router.delete("/lessons/{lesson_id}", dependencies=[Depends(get_current_superuser)])
async def erase_lesson(
    request: Request,
    lesson_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_lesson = await crud_lessons.get(db=db, id=lesson_id, schema_to_select=LessonRead)
    if db_lesson is None:
        raise NotFoundException("Lesson not found")
    await crud_lessons.db_delete(db=db, id=lesson_id)
    return {"message": "Lesson deleted from the database"}


@router.post("/lessons/{lesson_id}/media", dependencies=[Depends(get_current_superuser)])
async def upload_lesson_media(
    request: Request,
    lesson_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    video: UploadFile | None = File(default=None),
    audio: UploadFile | None = File(default=None),
) -> dict[str, str]:
    if video is None and audio is None:
        raise BadRequestException("Provide at least one file: video or audio")

    db_lesson = await crud_lessons.get(db=db, id=lesson_id, schema_to_select=LessonRead)
    if db_lesson is None:
        raise NotFoundException("Lesson not found")

    updated_values: dict[str, str] = {}
    owner_id = str(db_lesson["course_id"])

    if video is not None:
        _validate_media_file(video, "video")
        video_url = await upload_file_to_r2(video, owner_id, "lesson-video")
        updated_values["video_url"] = video_url

    if audio is not None:
        _validate_media_file(audio, "audio")
        audio_url = await upload_file_to_r2(audio, owner_id, "lesson-audio")
        updated_values["audio_url"] = audio_url

    await crud_lessons.update(db=db, object=updated_values, id=lesson_id)
    return {"message": "Lesson media uploaded"}


@router.post(
    "/lessons/{lesson_id}/exercises",
    response_model=ExerciseRead,
    status_code=201,
    dependencies=[Depends(get_current_superuser)],
)
async def write_exercise(
    request: Request,
    lesson_id: int,
    exercise: ExerciseCreate,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    db_lesson = await crud_lessons.get(db=db, id=lesson_id, schema_to_select=LessonRead)
    if db_lesson is None:
        raise NotFoundException("Lesson not found")

    exercise_data = exercise.model_dump()
    exercise_data["lesson_id"] = lesson_id
    created_exercise = await crud_exercises.create(
        db=db,
        object=ExerciseCreateInternal(**exercise_data),
        schema_to_select=ExerciseRead,
    )
    if created_exercise is None:
        raise NotFoundException("Failed to create exercise")
    return created_exercise


@router.get("/lessons/{lesson_id}/exercises", response_model=PaginatedListResponse[ExerciseRead])
async def read_exercises(
    request: Request,
    lesson_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    page: int = 1,
    items_per_page: int = 20,
) -> dict[str, Any]:
    db_lesson = await crud_lessons.get(db=db, id=lesson_id, schema_to_select=LessonRead)
    if db_lesson is None:
        raise NotFoundException("Lesson not found")

    exercises_data = await crud_exercises.get_multi(
        db=db,
        offset=compute_offset(page, items_per_page),
        limit=items_per_page,
        lesson_id=lesson_id,
        schema_to_select=ExerciseRead,
    )
    return paginated_response(crud_data=exercises_data, page=page, items_per_page=items_per_page)


@router.patch("/exercises/{exercise_id}", dependencies=[Depends(get_current_superuser)])
async def patch_exercise(
    request: Request,
    exercise_id: int,
    values: ExerciseUpdate,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_exercise = await crud_exercises.get(db=db, id=exercise_id, schema_to_select=ExerciseRead)
    if db_exercise is None:
        raise NotFoundException("Exercise not found")
    await crud_exercises.update(db=db, object=values, id=exercise_id)
    return {"message": "Exercise updated"}


@router.delete("/exercises/{exercise_id}", dependencies=[Depends(get_current_superuser)])
async def erase_exercise(
    request: Request,
    exercise_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_exercise = await crud_exercises.get(db=db, id=exercise_id, schema_to_select=ExerciseRead)
    if db_exercise is None:
        raise NotFoundException("Exercise not found")
    await crud_exercises.db_delete(db=db, id=exercise_id)
    return {"message": "Exercise deleted from the database"}


@router.post("/exercises/{exercise_id}/media", dependencies=[Depends(get_current_superuser)])
async def upload_exercise_media(
    request: Request,
    exercise_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    video: UploadFile | None = File(default=None),
    audio: UploadFile | None = File(default=None),
) -> dict[str, str]:
    if video is None and audio is None:
        raise BadRequestException("Provide at least one file: video or audio")

    db_exercise = await crud_exercises.get(db=db, id=exercise_id, schema_to_select=ExerciseRead)
    if db_exercise is None:
        raise NotFoundException("Exercise not found")

    updated_values: dict[str, str] = {}
    owner_id = str(db_exercise["lesson_id"])

    if video is not None:
        _validate_media_file(video, "video")
        video_url = await upload_file_to_r2(video, owner_id, "exercise-video")
        updated_values["video_url"] = video_url

    if audio is not None:
        _validate_media_file(audio, "audio")
        audio_url = await upload_file_to_r2(audio, owner_id, "exercise-audio")
        updated_values["audio_url"] = audio_url

    await crud_exercises.update(db=db, object=updated_values, id=exercise_id)
    return {"message": "Exercise media uploaded"}
