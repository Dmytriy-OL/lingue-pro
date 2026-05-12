from fastcrud import FastCRUD

from ..models.course_category import CourseCategory
from ..schemas.course_category import (
    CourseCategoryCreateInternal,
    CourseCategoryDelete,
    CourseCategoryRead,
    CourseCategoryUpdate,
    CourseCategoryUpdateInternal,
)

CRUDCourseCategory = FastCRUD[
    CourseCategory,
    CourseCategoryCreateInternal,
    CourseCategoryUpdate,
    CourseCategoryUpdateInternal,
    CourseCategoryDelete,
    CourseCategoryRead,
]
crud_course_categories = CRUDCourseCategory(CourseCategory)
