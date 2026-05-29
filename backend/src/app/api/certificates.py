from typing import Annotated, Any
from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..api.deps.dependencies import get_current_user
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import BadRequestException, NotFoundException
from ..models.course import Course
from ..models.course_enrollment import CourseEnrollment
from ..models.enums import EnrollmentStatus
from ..models.user import User
from ..models.user_certificate import UserCertificate
from ..schemas.user_certificate import UserCertificateRead

router = APIRouter(tags=["certificates"])


@router.get("/courses/{course_id}/certificate", response_model=UserCertificateRead)
async def get_course_certificate(
    course_id: int,
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> UserCertificateRead:
    # 1. Fetch the course
    course_res = await db.execute(select(Course).where(Course.id == course_id))
    course = course_res.scalar_one_or_none()
    if course is None:
        raise NotFoundException("Course not found")

    # 2. Fetch the enrollment
    enrollment_res = await db.execute(
        select(CourseEnrollment)
        .where(CourseEnrollment.user_id == current_user["id"])
        .where(CourseEnrollment.course_id == course_id)
    )
    enrollment = enrollment_res.scalar_one_or_none()
    if enrollment is None or enrollment.progress_percent < 100:
        raise BadRequestException("Ви ще не пройшли всі вправи курсу для отримання сертифікату")

    # 3. Check if certificate exists, generate if not
    cert_res = await db.execute(
        select(UserCertificate)
        .where(UserCertificate.user_id == current_user["id"])
        .where(UserCertificate.course_id == course_id)
    )
    cert = cert_res.scalar_one_or_none()
    if cert is None:
        cert = UserCertificate(user_id=current_user["id"], course_id=course_id)
        db.add(cert)
        await db.commit()
        await db.refresh(cert)

    # 4. Return serialized info
    user_res = await db.execute(select(User).where(User.id == current_user["id"]))
    user = user_res.scalar_one()
    user_name = f"{user.name or ''} {user.surname or ''}".strip() or user.email

    return UserCertificateRead(
        certificate_code=cert.certificate_code,
        awarded_at=cert.awarded_at,
        course_id=course.id,
        course_title=course.title,
        course_level=course.level.value,
        user_name=user_name,
        course_certificate_url=course.certificate_url,
    )


@router.get("/certificates/verify/{certificate_code}", response_model=UserCertificateRead)
async def verify_certificate(
    certificate_code: str,
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> UserCertificateRead:
    # Fetch certificate by code
    cert_res = await db.execute(
        select(UserCertificate)
        .options(
            selectinload(UserCertificate.user),
            selectinload(UserCertificate.course)
        )
        .where(UserCertificate.certificate_code == certificate_code)
    )
    cert = cert_res.scalar_one_or_none()
    if cert is None:
        raise NotFoundException("Сертифікат не знайдено")

    user_name = f"{cert.user.name or ''} {cert.user.surname or ''}".strip() or cert.user.email

    return UserCertificateRead(
        certificate_code=cert.certificate_code,
        awarded_at=cert.awarded_at,
        course_id=cert.course.id,
        course_title=cert.course.title,
        course_level=cert.course.level.value,
        user_name=user_name,
        course_certificate_url=cert.course.certificate_url,
    )


@router.get("/users/me/certificates", response_model=list[UserCertificateRead])
async def get_my_certificates(
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> list[UserCertificateRead]:
    cert_res = await db.execute(
        select(UserCertificate)
        .options(
            selectinload(UserCertificate.user),
            selectinload(UserCertificate.course)
        )
        .where(UserCertificate.user_id == current_user["id"])
        .order_by(UserCertificate.awarded_at.desc())
    )
    certs = cert_res.scalars().all()
    
    user_name = f"{current_user.get('name') or ''} {current_user.get('surname') or ''}".strip() or current_user.get("email", "")

    return [
        UserCertificateRead(
            certificate_code=cert.certificate_code,
            awarded_at=cert.awarded_at,
            course_id=cert.course.id,
            course_title=cert.course.title,
            course_level=cert.course.level.value,
            user_name=user_name,
            course_certificate_url=cert.course.certificate_url,
        )
        for cert in certs
    ]
