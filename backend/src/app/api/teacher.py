import json
from typing import Annotated, List, Optional, Any

from fastapi import APIRouter, Depends, UploadFile, File, Form
from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession

from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import BadRequestException
from ..core.schemas import MessageOut
from ..core.services.r2_service import upload_file_to_r2

from ..crud.crud_description import crud_descriptions
from ..crud.crud_prices import crud_prices
from ..crud.crud_educations import crud_educations
from ..crud.crud_teachers import crud_teachers
from ..crud.crud_certificates import crud_certificates
from ..api.deps.dependencies import get_current_teacher

from ..models import Language, Teacher
from ..models.teacher_language import TeacherLanguage

from ..schemas.auth import CompleteAboutMe, UploadCertification, UploadEducation, TeacherDescription
from ..schemas.certificate import CertificateCreateInternal
from ..schemas.description import DescriptionCreateInternal
from ..schemas.education import EducationCreateInternal
from ..schemas.price import PriceCreateInternal
from ..schemas.teacher import TeacherRead

router = APIRouter(prefix="/teachers", tags=["teacher"])


@router.patch("/me/profile", response_model=TeacherRead)
async def update_teacher_professional_profile(
        form_data: CompleteAboutMe,
        current_teacher: Annotated[dict, Depends(get_current_teacher)],
        db: AsyncSession = Depends(async_get_db),
) -> Any:
    teacher_id = current_teacher["id"]

    price_data = PriceCreateInternal(
        teacher_id=teacher_id,
        subject_id=form_data.subject,
        amount=form_data.price,
    )
    await crud_prices.create(db=db, object=price_data, commit=False)

    await db.execute(
        delete(TeacherLanguage).where(TeacherLanguage.teacher_id == teacher_id)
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
            teacher_id=teacher_id,
            language_id=lang_id,
            proficiency_level=lang_item.level
        )
        db.add(tl)

    try:
        await db.commit()
        return await crud_teachers.get(db=db, id=teacher_id, schema_to_select=TeacherRead)
    except Exception as e:
        await db.rollback()
        raise e


@router.patch("/me/certificates", response_model=TeacherRead, status_code=200)
async def upload_teacher_certificates(
        current_teacher: Annotated[dict, Depends(get_current_teacher)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
        files: Optional[List[UploadFile]] = File(None),
        metadata: str = Form(...)
) -> Teacher:
    try:
        data_dict = json.loads(metadata)
        form_data = UploadCertification(certifications=data_dict)
    except (json.JSONDecodeError, Exception):
        raise BadRequestException(detail="Invalid JSON format in metadata field")

    if form_data.certifications:
        if len(files) != len(form_data.certifications):
            raise BadRequestException(detail="The number of files does not match the number of certificates")

        for i in range(len(files)):
            file_url = await upload_file_to_r2(files[i], str(current_teacher["id"]), "certification")

            cert_internal = CertificateCreateInternal(
                **form_data.certifications[i].model_dump(),
                teacher_id=current_teacher["id"],
                certificate_file=file_url
            )
            await crud_certificates.create(db=db, object=cert_internal, commit=False)

    await crud_teachers.update(
        db=db,
        id=current_teacher["id"],
    )

    return await crud_teachers.get(db=db, id=current_teacher["id"], schema_to_select=TeacherRead)


@router.patch("/me/education", response_model=TeacherRead, status_code=200)
async def add_teacher_education(
        current_teacher: Annotated[dict, Depends(get_current_teacher)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
        files: Optional[List[UploadFile]] = File(None),
        metadata: str = Form(...)
) -> Teacher:
    try:
        data_dict = json.loads(metadata)
        form_data = UploadEducation(education=data_dict)
    except Exception:
        raise BadRequestException(detail="Invalid JSON format in metadata")

    if form_data.educations:
        if not files or len(files) != len(form_data.educations):
            raise BadRequestException(detail="Files count mismatch")

        for i in range(len(files)):
            file_url = await upload_file_to_r2(files[i], str(current_teacher["id"]), "education")

            educat_internal = EducationCreateInternal(
                **form_data.educations[i].model_dump(),
                teacher_id=current_teacher["id"],
                diploma_file=file_url
            )
            await crud_educations.create(db=db, object=educat_internal, commit=False)

    await crud_teachers.update(
        db=db,
        id=current_teacher["id"],
    )
    return await crud_teachers.get(db=db, id=current_teacher["id"], schema_to_select=TeacherRead)


@router.put("/me/description", response_model=MessageOut, status_code=200)
async def update_teacher_bio(
        current_teacher: Annotated[dict, Depends(get_current_teacher)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
        form_data: TeacherDescription,
):
    new_description = DescriptionCreateInternal(
        **form_data.model_dump(),
        teacher_id=current_teacher["id"],
    )

    await crud_descriptions.create(db=db, object=new_description, commit=False)

    return {"message": "OK"}
