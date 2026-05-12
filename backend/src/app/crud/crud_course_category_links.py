from fastcrud import FastCRUD

from ..models.course_category_link import CourseCategoryLink
from ..schemas.course_category_link import (
    CourseCategoryLinkCreateInternal,
    CourseCategoryLinkDelete,
    CourseCategoryLinkRead,
    CourseCategoryLinkUpdate,
    CourseCategoryLinkUpdateInternal,
)

CRUDCourseCategoryLink = FastCRUD[
    CourseCategoryLink,
    CourseCategoryLinkCreateInternal,
    CourseCategoryLinkUpdate,
    CourseCategoryLinkUpdateInternal,
    CourseCategoryLinkDelete,
    CourseCategoryLinkRead,
]
crud_course_category_links = CRUDCourseCategoryLink(CourseCategoryLink)
