from fastcrud import FastCRUD

from ..models.course_favorite import CourseFavorite
from ..schemas.course_favorite import (
    CourseFavoriteCreateInternal,
    CourseFavoriteDelete,
    CourseFavoriteRead,
    CourseFavoriteUpdate,
    CourseFavoriteUpdateInternal,
)

CRUDCourseFavorite = FastCRUD[
    CourseFavorite,
    CourseFavoriteCreateInternal,
    CourseFavoriteUpdate,
    CourseFavoriteUpdateInternal,
    CourseFavoriteDelete,
    CourseFavoriteRead,
]
crud_course_favorites = CRUDCourseFavorite(CourseFavorite)
