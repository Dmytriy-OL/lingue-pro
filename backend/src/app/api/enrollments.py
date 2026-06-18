from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request
from fastcrud import PaginatedListResponse, compute_offset, paginated_response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..api.deps.dependencies import get_current_user
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import ForbiddenException, NotFoundException
from ..core.schemas import MessageOut
from ..models.course import Course
from ..models.course_enrollment import CourseEnrollment
from ..models.enums import CourseStatus, EnrollmentStatus
from ..models.lesson import Lesson
from ..models.exercise import Exercise
from ..models.exercise_attempt import ExerciseAttempt
from ..schemas.course import CourseEnrollmentRead, CourseRead

router = APIRouter(prefix="/courses", tags=["course enrollments"])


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

    # Calculate current progress from completed exercises
    course_exercises_res = await db.execute(
        select(Exercise.id)
        .join(Lesson, Lesson.id == Exercise.lesson_id)
        .where(Lesson.course_id == course_id)
    )
    all_course_exercise_ids = {r for r in course_exercises_res.scalars().all()}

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

    if all_course_exercise_ids:
        progress_percent = int((len(completed_exercise_ids & all_course_exercise_ids) / len(all_course_exercise_ids)) * 100)
    else:
        progress_percent = 100

    progress_percent = min(max(progress_percent, 0), 100)
    status = EnrollmentStatus.COMPLETED if progress_percent == 100 else EnrollmentStatus.ENROLLED

    if enrollment is None:
        db.add(
            CourseEnrollment(
                user_id=current_user["id"],
                course_id=course_id,
                status=status,
                progress_percent=progress_percent,
            )
        )
        await db.commit()
        return {"message": "Successfully enrolled in the course"}

    if enrollment.status == status and enrollment.progress_percent == progress_percent:
        if enrollment.status == EnrollmentStatus.ENROLLED:
            return {"message": "You are already enrolled in this course"}
        elif enrollment.status == EnrollmentStatus.COMPLETED:
            return {"message": "You have already completed this course"}

    enrollment.status = status
    enrollment.progress_percent = progress_percent
    await db.commit()
    return {"message": "Course enrollment updated"}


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
        .options(selectinload(CourseEnrollment.course).selectinload(Course.categories))
        .where(CourseEnrollment.user_id == current_user["id"])
        .where(CourseEnrollment.status != EnrollmentStatus.CANCELLED)
        .order_by(CourseEnrollment.created_at.desc(), CourseEnrollment.id.desc())
    )

    total_query = select(func.count()).select_from(base_query.order_by(None).subquery())
    total_count = (await db.execute(total_query)).scalar_one()

    query = base_query.offset(compute_offset(page, items_per_page)).limit(items_per_page)
    result = await db.execute(query)
    enrollments = result.scalars().all()

    if enrollments:
        course_ids = [e.course_id for e in enrollments]

        # Get total exercises count per course
        total_exercises_query = (
            select(Lesson.course_id, func.count(Exercise.id).label("total_count"))
            .join(Exercise, Exercise.lesson_id == Lesson.id)
            .where(Lesson.course_id.in_(course_ids))
            .group_by(Lesson.course_id)
        )
        total_res = await db.execute(total_exercises_query)
        total_map = {row.course_id: row.total_count for row in total_res.all()}

        # Get completed exercises count per course for the user
        completed_exercises_query = (
            select(Lesson.course_id, func.count(func.distinct(ExerciseAttempt.exercise_id)).label("completed_count"))
            .join(Exercise, Exercise.id == ExerciseAttempt.exercise_id)
            .join(Lesson, Lesson.id == Exercise.lesson_id)
            .where(
                Lesson.course_id.in_(course_ids),
                ExerciseAttempt.user_id == current_user["id"],
                ExerciseAttempt.is_correct.is_(True)
            )
            .group_by(Lesson.course_id)
        )
        completed_res = await db.execute(completed_exercises_query)
        completed_map = {row.course_id: row.completed_count for row in completed_res.all()}

        # Sync enrollment objects
        updated = False
        for enrollment in enrollments:
            total_count = total_map.get(enrollment.course_id, 0)
            completed_count = completed_map.get(enrollment.course_id, 0)

            if total_count > 0:
                calculated_progress = int((completed_count / total_count) * 100)
            else:
                calculated_progress = 100

            calculated_progress = min(max(calculated_progress, 0), 100)
            calculated_status = EnrollmentStatus.COMPLETED if calculated_progress == 100 else EnrollmentStatus.ENROLLED

            # Update DB and object if out of sync
            if enrollment.progress_percent != calculated_progress or enrollment.status != calculated_status:
                enrollment.progress_percent = calculated_progress
                enrollment.status = calculated_status
                updated = True

        if updated:
            await db.commit()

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
    if enrollment is None:
        raise NotFoundException("Enrollment not found")

    await db.delete(enrollment)
    await db.commit()
    return {"message": "Enrollment deleted"}
