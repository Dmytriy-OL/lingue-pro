from typing import Optional
from pydantic import BaseModel
from ..core.schemas import PersistentDeletion, TimestampSchema, UUIDSchema


class CertificateBase(BaseModel):
    title: str
    description: Optional[str] = None
    year_of_receipt: Optional[int] = None


class Certificate(TimestampSchema, CertificateBase, UUIDSchema, PersistentDeletion):
    title: str
    description: Optional[str] = None
    year_of_receipt: Optional[int] = None


class CertificateCreateInternal(CertificateBase):
    teacher_id: int
    certificate_file: str


class CertificateUpdate(BaseModel):
    pass


class CertificateUpdateInternal(CertificateUpdate):
    pass


class CertificateRead(CertificateBase):
    id: int
    certificate_file: str


class CertificateDelete(BaseModel):
    pass
