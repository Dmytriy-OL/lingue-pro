import json
import uuid as uuid_pkg
from typing import Annotated, List, Optional, Any
from datetime import datetime, timedelta, UTC

from fastapi import APIRouter, Depends, UploadFile, File, Form
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.config import settings
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import BadRequestException, NotFoundException
from ..core.schemas import MessageOut
from ..core.security import generate_email_verification_token
from ..core.services.r2_service import upload_image_to_r2, upload_file_to_r2
from ..core.utils.email import send_verification_email

from ..crud.crud_description import crud_descriptions
from ..crud.crud_prices import crud_prices
from ..crud.crud_educations import crud_educations
from ..crud.crud_teachers import crud_teachers
from ..crud.crud_certificates import crud_certificates

from ..models import Language, Teacher
from ..models.teacher_language import TeacherLanguage

from ..schemas.auth import CompleteAboutMe, UploadCertification, UploadEducation, TeacherDescription
from ..schemas.certificate import CertificateCreateInternal
from ..schemas.description import DescriptionCreateInternal
from ..schemas.education import EducationCreateInternal
from ..schemas.price import PriceCreateInternal
from ..schemas.teacher import TeacherRead

router = APIRouter(tags=["teacher"])


@router.patch("/register/teacher/step-2/{uuid}", response_model=TeacherRead)
async def register_teacher_step_2(
        uuid: uuid_pkg.UUID,
        form_data: CompleteAboutMe,
        db: AsyncSession = Depends(async_get_db)
) -> Any:
    teacher = await crud_teachers.get(
        db=db,
        uuid=uuid,
        return_as_model=True,
        schema_to_select=TeacherRead
    )

    if not teacher:
        raise NotFoundException("Teacher not found")

    update_data = {
        "name": form_data.name,
        "surname": form_data.surname,
        "country_of_birth_id": form_data.country_of_birth_id,
        "registration_step": 2
    }
    await crud_teachers.update(db=db, id=teacher.id, object=update_data, commit=False)

    price_data = PriceCreateInternal(
        teacher_id=teacher.id,
        subject_id=form_data.subject,
        amount=form_data.price,
    )
    await crud_prices.create(db=db, object=price_data, commit=False)

    await db.execute(
        delete(TeacherLanguage).where(TeacherLanguage.teacher_id == teacher.id)
    )

    lang_names = [l.name for l in form_data.languages_spoken]
    lang_stmt = select(Language).where(Language.name_en.in_(lang_names))
    lang_result = await db.execute(lang_stmt)
    db_languages = {l.name_en: l.id for l in lang_result.scalars().all()}

    for lang_item in form_data.languages_spoken:
        lang_id = db_languages.get(lang_item.name)
        if not lang_id:
            raise BadRequestException(f"Language '{lang_item.name}' not supported")

        tl = TeacherLanguage(
            teacher_id=teacher.id,
            language_id=lang_id,
            proficiency_level=lang_item.level
        )
        db.add(tl)

    try:
        await db.commit()
        return await crud_teachers.get(db=db, id=teacher.id, schema_to_select=TeacherRead)
    except Exception as e:
        await db.rollback()
        raise e


@router.patch("/register/teacher/step-3/{uuid}", response_model=TeacherRead, status_code=201)
async def register_teacher_step_3(
        uuid: uuid_pkg.UUID,
        db: Annotated[AsyncSession, Depends(async_get_db)],
        file: UploadFile = File(...)
):
    current_teacher = await crud_teachers.get(db=db, uuid=uuid)
    if not current_teacher:
        raise NotFoundException("Teacher not found")
    # TODO: Add other extensions to file (png, webp)
    image_url = await upload_image_to_r2(file, str(uuid))
    update_data = {
        "profile_image_url": image_url,
        "registration_step": 3,
    }
    await crud_teachers.update(db=db, id=current_teacher["id"], object=update_data)

    result = await crud_teachers.get(
        db=db,
        id=current_teacher["id"],
        schema_to_select=TeacherRead
    )
    return result


@router.patch("/register/teacher/step-4/{uuid}", response_model=TeacherRead, status_code=201)
async def register_teacher_step_4(
        uuid: uuid_pkg.UUID,
        db: Annotated[AsyncSession, Depends(async_get_db)],
        files: Optional[List[UploadFile]] = File(None),
        metadata: str = Form(...)
) -> Teacher:
    try:
        data_dict = json.loads(metadata)
        form_data = UploadCertification(certifications=data_dict)
    except (json.JSONDecodeError, Exception):
        raise BadRequestException(detail="Invalid JSON format in metadata field")

    current_teacher = await crud_teachers.get(db=db, uuid=uuid)
    if not current_teacher:
        raise NotFoundException("Teacher not found")

    if form_data.certifications:
        if len(files) != len(form_data.certifications):
            raise BadRequestException(detail="The number of files does not match the number of certificates")

        for i in range(len(files)):
            file_url = await upload_file_to_r2(files[i], str(uuid), "certification")

            cert_internal = CertificateCreateInternal(
                **form_data.certifications[i].model_dump(),
                teacher_id=current_teacher["id"],
                certificate_file=file_url
            )
            await crud_certificates.create(db=db, object=cert_internal, commit=False)

    await crud_teachers.update(
        db=db,
        id=current_teacher["id"],
        object={"registration_step": 4}
    )

    return await crud_teachers.get(db=db, id=current_teacher["id"], schema_to_select=TeacherRead)


@router.patch("/register/teacher/step-5/{uuid}", response_model=TeacherRead, status_code=201)
async def register_teacher_step_5(
        uuid: uuid_pkg.UUID,
        db: Annotated[AsyncSession, Depends(async_get_db)],
        files: Optional[List[UploadFile]] = File(None),
        metadata: str = Form(...)
) -> Teacher:
    try:
        data_dict = json.loads(metadata)
        form_data = UploadEducation(education=data_dict)
    except Exception:
        raise BadRequestException(detail="Invalid JSON format in metadata")

    current_teacher = await crud_teachers.get(db=db, uuid=uuid)
    if not current_teacher:
        raise NotFoundException("Teacher not found")

    if form_data.educations:
        if not files or len(files) != len(form_data.educations):
            raise BadRequestException(detail="Files count mismatch")

        for i in range(len(files)):
            file_url = await upload_file_to_r2(files[i], str(uuid), "education")

            educat_internal = EducationCreateInternal(
                **form_data.educations[i].model_dump(),
                teacher_id=current_teacher["id"],
                diploma_file=file_url
            )
            await crud_educations.create(db=db, object=educat_internal, commit=False)

    await crud_teachers.update(
        db=db,
        id=current_teacher["id"],
        object={"registration_step": 5}
    )
    return await crud_teachers.get(db=db, id=current_teacher["id"], schema_to_select=TeacherRead)


@router.patch("/register/teacher/step-6/{uuid}", response_model=MessageOut, status_code=201)
async def register_teacher_step_6(
        uuid: uuid_pkg.UUID,
        db: Annotated[AsyncSession, Depends(async_get_db)],
        form_data: TeacherDescription,
):
    current_teacher = await crud_teachers.get(db=db, uuid=uuid)
    if not current_teacher:
        raise NotFoundException("Teacher not found")

    new_description = DescriptionCreateInternal(
        **form_data.model_dump(),
        teacher_id=current_teacher["id"],
    )

    await crud_descriptions.create(db=db, object=new_description, commit=False)
    verification_token = await generate_email_verification_token()
    update_data = {
        "registration_step": 6,
        "verification_token": verification_token,
        "token_expires_at": datetime.now(UTC) + timedelta(
            hours=settings.EMAIL_VERIFICATION_EXPIRE_HOURS
        )
    }
    await crud_teachers.update(db=db, id=current_teacher["id"], object=update_data, schema_to_select=None)

    await send_verification_email(email=current_teacher["email"], token=verification_token)
    return {"message": "OK"}