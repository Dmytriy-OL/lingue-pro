from fastcrud import FastCRUD

from ..models.certificate import Certificate
from ..schemas.certificate import CertificateCreateInternal, CertificateRead, CertificateUpdate, \
    CertificateUpdateInternal, CertificateDelete

CRUDCertificate = FastCRUD[
    Certificate, CertificateCreateInternal, CertificateUpdate, CertificateUpdateInternal,
    CertificateDelete, CertificateRead]

crud_certificates = CRUDCertificate(Certificate)
