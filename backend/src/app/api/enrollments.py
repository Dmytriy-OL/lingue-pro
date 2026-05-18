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
