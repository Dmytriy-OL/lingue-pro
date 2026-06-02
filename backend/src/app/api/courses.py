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
from ..crud.crud_exercise_attempts import crud_exercise_attempts
from ..crud.crud_exercises import crud_exercises
from ..crud.crud_lessons import crud_lessons
from ..models.course import Course
from ..models.course_category import CourseCategory
from ..models.course_favorite import CourseFavorite
from ..models.course_unit import CourseUnit
from ..models.exercise import Exercise
from ..models.exercise_attempt import ExerciseAttempt
from ..models.course_enrollment import CourseEnrollment
from ..models.user_certificate import UserCertificate
from ..models.enums import CourseStatus, EnrollmentStatus
from ..models.lesson import Lesson
from ..models.user_language import UserLanguage
from ..models.language import Language
from ..models.user_xp_balance import UserXpBalance
from ..schemas.course import (
    CourseCreate,
    CourseCreateInternal,
    CourseDetailsRead,
    CourseRead,
    CourseUpdate,
    CourseUnitWithLessonsRead,
    ExerciseWithProgressRead,
    LessonWithExerciseProgressRead,
)
from ..schemas.course_category import CourseCategoryRead
from ..schemas.course_favorite import CourseFavoriteRead
from ..schemas.exercise import ExerciseCreate, ExerciseCreateInternal, ExerciseRead, ExerciseUpdate
from ..schemas.exercise_attempt import ExerciseAttemptCreateInternal, ExerciseAttemptRead, ExerciseAttemptSubmit
from ..schemas.lesson import LessonCreate, LessonCreateInternal, LessonRead, LessonUpdate

router = APIRouter(prefix="/courses", tags=["courses"])


def _validate_media_file(file: UploadFile, expected_kind: str) -> None:
    if not file.content_type:
        raise BadRequestException("File content type is required")
    if not file.content_type.startswith(f"{expected_kind}/"):
        raise BadRequestException(f"Expected a {expected_kind} file, got '{file.content_type}'")


def _normalize_answer(value: str | None) -> str:
    return " ".join((value or "").strip().lower().replace(".", "").replace(",", "").replace("?", "").replace("!", "").split())


def _unit_exercise_ids(unit: CourseUnit) -> set[int]:
    return {exercise.id for lesson in unit.lessons for exercise in lesson.exercises}


def _apply_course_filters(
    query: Select[tuple[Course]],
    *,
    language_id: int | None,
    category_id: int | None,
    level: LanguageLevel | None,
    study_goal: StudyGoal | None,
    is_premium: bool | None,
    difficulty_score: int | None,
    title_contains: str | None,
) -> Select[tuple[Course]]:
    if language_id is not None:
        query = query.where(Course.language_id == language_id)
    if category_id is not None:
        query = query.join(Course.categories).where(CourseCategory.id == category_id)
    if level is not None:
        query = query.where(Course.level == level)
    if study_goal is not None:
        query = query.where(Course.study_goal == study_goal)
    if is_premium is not None:
        query = query.where(Course.is_premium == is_premium)
    if difficulty_score is not None:
        query = query.where(Course.difficulty_score == difficulty_score)
    if title_contains:
        query = query.where(Course.title.ilike(f"%{title_contains.strip()}%"))
    return query

# -------- Admin Endpoints --------

@router.get("/categories", response_model=list[CourseCategoryRead])
async def read_course_categories(
    request: Request,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> list[CourseCategoryRead]:
    result = await db.execute(select(CourseCategory).order_by(CourseCategory.name.asc(), CourseCategory.id.asc()))
    categories = result.scalars().all()
    return [CourseCategoryRead.model_validate(category) for category in categories]


@router.get("/languages")
async def read_course_languages(
    request: Request,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> list[dict[str, Any]]:
    # Get all languages
    languages_result = await db.execute(select(Language).order_by(Language.id.asc()))
    languages = languages_result.scalars().all()

    # Get course counts grouped by language_id
    courses_query = (
        select(Course.language_id, func.count(Course.id))
        .where(Course.status == CourseStatus.PUBLISHED)
        .group_by(Course.language_id)
    )
    courses_res = await db.execute(courses_query)
    course_counts = dict(courses_res.all())

    # Get student counts grouped by language_id
    students_query = (
        select(Course.language_id, func.count(CourseEnrollment.id.distinct()))
        .join(CourseEnrollment, CourseEnrollment.course_id == Course.id)
        .group_by(Course.language_id)
    )
    students_res = await db.execute(students_query)
    student_counts = dict(students_res.all())

    # Assemble response with actual database counts
    data = []
    for lang in languages:
        courses_count = course_counts.get(lang.id, 0)
        students_count = student_counts.get(lang.id, 0)

        data.append({
            "id": lang.id,
            "iso_code": lang.iso_code,
            "name_uk": lang.name_uk,
            "name_en": lang.name_en,
            "course_count": courses_count,
            "student_count": students_count
        })
    return data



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
    base_query = select(Course).options(selectinload(Course.categories)).order_by(Course.created_at.desc(), Course.id.desc())
    total_query = select(func.count()).select_from(base_query.order_by(None).subquery())
    total_count = (await db.execute(total_query)).scalar_one()

    query = base_query.offset(compute_offset(page, items_per_page)).limit(items_per_page)
    result = await db.execute(query)
    courses = result.scalars().all()
    return paginated_response(
        crud_data={"data": [CourseRead.model_validate(course) for course in courses], "total_count": total_count},
        page=page,
        items_per_page=items_per_page,
    )


@router.get("/catalog", response_model=PaginatedListResponse[CourseRead])
async def read_courses_catalog(
    request: Request,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    language_id: int | None = None,
    category_id: int | None = None,
    level: LanguageLevel | None = None,
    study_goal: StudyGoal | None = None,
    is_premium: bool | None = None,
    difficulty_score: int | None = None,
    title_contains: str | None = None,
    sort_by: Literal["newest", "price_asc", "price_desc", "popular"] = "newest",
    page: int = 1,
    items_per_page: int = 10,
) -> dict[str, Any]:
    query = select(Course).options(selectinload(Course.categories)).where(Course.status == CourseStatus.PUBLISHED)
    query = _apply_course_filters(
        query,
        language_id=language_id,
        category_id=category_id,
        level=level,
        study_goal=study_goal,
        is_premium=is_premium,
        difficulty_score=difficulty_score,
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
        .options(selectinload(Course.categories))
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


@router.get("/me/favorites", response_model=PaginatedListResponse[CourseFavoriteRead])
async def read_my_course_favorites(
    request: Request,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
    page: int = 1,
    items_per_page: int = 10,
) -> dict[str, Any]:
    if current_user.get("account_type") != "student":
        raise ForbiddenException("Only students have favorite courses")

    base_query = (
        select(CourseFavorite)
        .options(selectinload(CourseFavorite.course).selectinload(Course.categories))
        .where(CourseFavorite.user_id == current_user["id"])
        .order_by(CourseFavorite.created_at.desc(), CourseFavorite.id.desc())
    )

    total_query = select(func.count()).select_from(base_query.order_by(None).subquery())
    total_count = (await db.execute(total_query)).scalar_one()

    query = base_query.offset(compute_offset(page, items_per_page)).limit(items_per_page)
    result = await db.execute(query)
    favorites = result.scalars().all()
    payload = [
        CourseFavoriteRead(
            id=favorite.id,
            user_id=favorite.user_id,
            course_id=favorite.course_id,
            created_at=favorite.created_at,
            course=CourseRead.model_validate(favorite.course),
        )
        for favorite in favorites
    ]

    return paginated_response(
        crud_data={"data": payload, "total_count": total_count},
        page=page,
        items_per_page=items_per_page,
    )


@router.post("/{course_id}/favorite", response_model=MessageOut)
async def add_course_to_favorites(
    request: Request,
    course_id: int,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    if current_user.get("account_type") != "student":
        raise ForbiddenException("Only students can save favorite courses")

    course_result = await db.execute(
        select(Course)
        .where(Course.id == course_id)
        .where(Course.status == CourseStatus.PUBLISHED)
    )
    course = course_result.scalar_one_or_none()
    if course is None:
        raise NotFoundException("Course not found")

    favorite_result = await db.execute(
        select(CourseFavorite)
        .where(CourseFavorite.user_id == current_user["id"])
        .where(CourseFavorite.course_id == course_id)
    )
    favorite = favorite_result.scalar_one_or_none()
    if favorite is not None:
        return {"message": "Course is already saved"}

    db.add(CourseFavorite(user_id=current_user["id"], course_id=course_id))
    await db.commit()
    return {"message": "Course saved"}


@router.delete("/{course_id}/favorite", response_model=MessageOut)
async def remove_course_from_favorites(
    request: Request,
    course_id: int,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    if current_user.get("account_type") != "student":
        raise ForbiddenException("Only students can remove favorite courses")

    result = await db.execute(
        select(CourseFavorite)
        .where(CourseFavorite.user_id == current_user["id"])
        .where(CourseFavorite.course_id == course_id)
    )
    favorite = result.scalar_one_or_none()
    if favorite is None:
        raise NotFoundException("Favorite course not found")

    await db.delete(favorite)
    await db.commit()
    return {"message": "Course removed from favorites"}


@router.get("/{course_id}/details", response_model=CourseDetailsRead)
async def read_course_details_for_student(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    current_user: Annotated[dict, Depends(get_current_user)],
) -> CourseDetailsRead:
    result = await db.execute(
        select(Course)
        .options(
            selectinload(Course.lessons).selectinload(Lesson.exercises),
            selectinload(Course.categories),
            selectinload(Course.units)
            .selectinload(CourseUnit.lessons)
            .selectinload(Lesson.exercises),
            selectinload(Course.learning_outcomes),
        )
        .where(Course.id == course_id)
        .where(Course.status == CourseStatus.PUBLISHED)
    )
    course = result.scalar_one_or_none()
    if course is None:
        raise NotFoundException("Course not found")

    attempt_rows = await db.execute(
        select(ExerciseAttempt.exercise_id)
        .join(Exercise, Exercise.id == ExerciseAttempt.exercise_id)
        .join(Lesson, Lesson.id == Exercise.lesson_id)
        .where(Lesson.course_id == course_id)
        .where(ExerciseAttempt.user_id == current_user["id"])
        .where(ExerciseAttempt.is_correct.is_(True))
    )
    completed_exercise_ids = set(attempt_rows.scalars().all())
    xp_balance_result = await db.execute(select(UserXpBalance).where(UserXpBalance.user_id == current_user["id"]))
    xp_balance = xp_balance_result.scalar_one_or_none()

    enrollment_result = await db.execute(
        select(CourseEnrollment)
        .where(CourseEnrollment.user_id == current_user["id"])
        .where(CourseEnrollment.course_id == course_id)
    )
    enrollment = enrollment_result.scalar_one_or_none()
    is_enrolled = enrollment is not None and enrollment.status != EnrollmentStatus.CANCELLED
    progress_percent = enrollment.progress_percent if enrollment is not None else 0
    enrollment_status = enrollment.status if enrollment is not None else None

    previous_units_completed = True

    lessons = [
        LessonWithExerciseProgressRead(
            **LessonRead.model_validate(lesson).model_dump(),
            exercises=[
                ExerciseWithProgressRead(
                    **ExerciseRead.model_validate(exercise).model_dump(),
                    is_completed=exercise.id in completed_exercise_ids,
                )
                for exercise in lesson.exercises
            ],
        )
        for lesson in course.lessons
    ]
    units = []
    for unit in sorted(course.units, key=lambda course_unit: course_unit.position):
        unit_exercise_ids = _unit_exercise_ids(unit)
        unit_completed = bool(unit_exercise_ids) and unit_exercise_ids.issubset(completed_exercise_ids)
        units.append(
            CourseUnitWithLessonsRead(
            id=unit.id,
            course_id=unit.course_id,
            title=unit.title,
            description=unit.description,
            position=unit.position,
            is_locked=not previous_units_completed,
            is_completed=unit_completed,
            lessons=[
                LessonWithExerciseProgressRead(
                    **LessonRead.model_validate(lesson).model_dump(),
                    exercises=[
                        ExerciseWithProgressRead(
                            **ExerciseRead.model_validate(exercise).model_dump(),
                            is_completed=exercise.id in completed_exercise_ids,
                        )
                        for exercise in lesson.exercises
                    ],
                )
                for lesson in unit.lessons
            ],
            )
        )
        previous_units_completed = previous_units_completed and unit_completed

    return CourseDetailsRead(
        **CourseRead.model_validate(course).model_dump(),
        lessons=lessons,
        units=units,
        learning_outcomes=course.learning_outcomes,
        user_total_xp=xp_balance.total_xp if xp_balance is not None else 0,
        is_enrolled=is_enrolled,
        progress_percent=progress_percent,
        enrollment_status=enrollment_status,
    )


@router.post("/exercises/{exercise_id}/attempts", response_model=ExerciseAttemptRead)
async def submit_exercise_attempt(
    request: Request,
    exercise_id: int,
    values: ExerciseAttemptSubmit,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    current_user: Annotated[dict, Depends(get_current_user)],
) -> ExerciseAttemptRead:
    db_exercise = await crud_exercises.get(db=db, id=exercise_id, schema_to_select=ExerciseRead)
    if db_exercise is None:
        raise NotFoundException("Exercise not found")

    correct_answer = db_exercise.get("correct_answer")
    is_correct = bool(correct_answer and _normalize_answer(values.answer) == _normalize_answer(correct_answer))
    previous_correct_result = await db.execute(
        select(ExerciseAttempt.id)
        .where(ExerciseAttempt.user_id == current_user["id"])
        .where(ExerciseAttempt.exercise_id == exercise_id)
        .where(ExerciseAttempt.is_correct.is_(True))
        .limit(1)
    )
    already_completed = previous_correct_result.scalar_one_or_none() is not None
    awarded_xp = int(db_exercise.get("points") or 0) if is_correct and not already_completed else 0
    score = awarded_xp
    attempt = ExerciseAttemptCreateInternal(
        user_id=current_user["id"],
        exercise_id=exercise_id,
        answer=values.answer,
        is_correct=is_correct,
        score=score,
        time_spent_seconds=values.time_spent_seconds,
    )
    created_attempt = await crud_exercise_attempts.create(db=db, object=attempt, schema_to_select=ExerciseAttemptRead)
    if created_attempt is None:
        raise NotFoundException("Failed to create exercise attempt")
    xp_balance_result = await db.execute(select(UserXpBalance).where(UserXpBalance.user_id == current_user["id"]))
    xp_balance = xp_balance_result.scalar_one_or_none()
    if xp_balance is None:
        xp_balance = UserXpBalance(user_id=current_user["id"], total_xp=0)
        db.add(xp_balance)
        await db.flush()
    if awarded_xp > 0:
        xp_balance.total_xp += awarded_xp
        await db.commit()
        await db.refresh(xp_balance)

    # Calculate course progress and generate certificate if progress is 100%
    if is_correct:
        # Find the course associated with this exercise
        exercise_db_row = await db.execute(
            select(Exercise.lesson_id, Lesson.course_id)
            .join(Lesson, Lesson.id == Exercise.lesson_id)
            .where(Exercise.id == exercise_id)
        )
        exercise_info = exercise_db_row.first()
        if exercise_info is not None:
            course_id = exercise_info.course_id
            
            # Fetch all exercise IDs for this course
            course_exercises_res = await db.execute(
                select(Exercise.id)
                .join(Lesson, Lesson.id == Exercise.lesson_id)
                .where(Lesson.course_id == course_id)
            )
            all_course_exercise_ids = {r for r in course_exercises_res.scalars().all()}
            
            # Fetch completed exercise IDs for this user in this course
            completed_res = await db.execute(
                select(ExerciseAttempt.exercise_id)
                .join(Exercise, Exercise.id == ExerciseAttempt.exercise_id)
                .join(Lesson, Lesson.id == Exercise.lesson_id)
                .where(
                    Lesson.course_id == course_id,
                    ExerciseAttempt.user_id == current_user["id"],
                    ExerciseAttempt.is_correct.is_(True)
                )
            )
            completed_exercise_ids = {r for r in completed_res.scalars().all()}
            # Add the current correct exercise just in case the attempt transaction is not yet synced in the above SELECT
            completed_exercise_ids.add(exercise_id)
            
            # Calculate progress percent
            if all_course_exercise_ids:
                progress_percent = int((len(completed_exercise_ids & all_course_exercise_ids) / len(all_course_exercise_ids)) * 100)
            else:
                progress_percent = 100
            
            progress_percent = min(max(progress_percent, 0), 100)
            
            # Update CourseEnrollment
            enrollment_result = await db.execute(
                select(CourseEnrollment)
                .where(CourseEnrollment.user_id == current_user["id"])
                .where(CourseEnrollment.course_id == course_id)
            )
            enrollment = enrollment_result.scalar_one_or_none()
            if enrollment is not None:
                enrollment.progress_percent = progress_percent
                if progress_percent == 100:
                    enrollment.status = EnrollmentStatus.COMPLETED
                    
                    # Auto-generate UserCertificate if not already exists
                    cert_res = await db.execute(
                        select(UserCertificate)
                        .where(UserCertificate.user_id == current_user["id"])
                        .where(UserCertificate.course_id == course_id)
                    )
                    cert = cert_res.scalar_one_or_none()
                    if cert is None:
                        db.add(UserCertificate(user_id=current_user["id"], course_id=course_id))
                
                await db.commit()

    attempt_payload = ExerciseAttemptRead.model_validate(created_attempt).model_dump()
    return ExerciseAttemptRead(
        **attempt_payload,
        awarded_xp=awarded_xp,
        user_total_xp=xp_balance.total_xp,
    )


@router.post("/{course_id}/image", dependencies=[Depends(get_current_superuser)])
async def upload_course_image(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    image: UploadFile = File(...),
) -> dict[str, str]:
    _validate_media_file(image, "image")

    db_course = await crud_courses.get(db=db, id=course_id, schema_to_select=CourseRead)
    if db_course is None:
        raise NotFoundException("Course not found")

    image_url = await upload_file_to_r2(image, str(course_id), "course-images")
    await crud_courses.update(db=db, object={"image_url": image_url}, id=course_id)
    return {"message": "Course image uploaded", "image_url": image_url}


@router.post("/{course_id}/certificate-file", dependencies=[Depends(get_current_superuser)])
async def upload_course_certificate_file(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    file: UploadFile = File(...),
) -> dict[str, str]:
    if not file.content_type:
        raise BadRequestException("File content type is required")
    if not (file.content_type.startswith("image/") or file.content_type == "application/pdf"):
        raise BadRequestException("Expected an image or PDF file")

    result = await db.execute(select(Course).where(Course.id == course_id))
    db_course = result.scalar_one_or_none()
    if db_course is None:
        raise NotFoundException("Course not found")

    certificate_url = await upload_file_to_r2(file, str(course_id), "course-certificates")
    db_course.certificate_url = certificate_url
    await db.commit()
    return {"message": "Course certificate file uploaded", "certificate_url": certificate_url}


@router.get("/{course_id}", response_model=CourseRead)
async def read_course(
    request: Request,
    course_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    result = await db.execute(select(Course).options(selectinload(Course.categories)).where(Course.id == course_id))
    db_course = result.scalar_one_or_none()
    if db_course is None:
        raise NotFoundException("Course not found")
    return CourseRead.model_validate(db_course)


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
    image: UploadFile | None = File(default=None),
    video: UploadFile | None = File(default=None),
    audio: UploadFile | None = File(default=None),
) -> dict[str, str]:
    if image is None and video is None and audio is None:
        raise BadRequestException("Provide at least one file: image, video or audio")

    db_lesson = await crud_lessons.get(db=db, id=lesson_id, schema_to_select=LessonRead)
    if db_lesson is None:
        raise NotFoundException("Lesson not found")

    updated_values: dict[str, str] = {}
    owner_id = str(db_lesson["course_id"])

    if image is not None:
        _validate_media_file(image, "image")
        image_url = await upload_file_to_r2(image, owner_id, "lesson-image")
        updated_values["image_url"] = image_url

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
    image: UploadFile | None = File(default=None),
) -> dict[str, str]:
    if video is None and audio is None and image is None:
        raise BadRequestException("Provide at least one file: video, audio or image")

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

    if image is not None:
        _validate_media_file(image, "image")
        image_url = await upload_file_to_r2(image, owner_id, "exercise-image")
        updated_values["image_url"] = image_url

    await crud_exercises.update(db=db, object=updated_values, id=exercise_id)
    return {"message": "Exercise media uploaded"}
