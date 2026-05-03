from fastcrud import FastCRUD

from ..models.education import Education
from ..schemas.education import EducationCreateInternal, EducationRead, EducationUpdate, \
    EducationUpdateInternal, EducationDelete

CRUDEducation = FastCRUD[
    Education, EducationCreateInternal, EducationRead, EducationUpdate,
    EducationUpdateInternal, EducationDelete]

crud_educations = CRUDEducation(Education)
