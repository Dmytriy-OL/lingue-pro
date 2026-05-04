from fastcrud import FastCRUD

from ..models.course_unit import CourseUnit
from ..schemas.course_unit import CourseUnitCreateInternal, CourseUnitDelete, CourseUnitRead, CourseUnitUpdate, CourseUnitUpdateInternal

CRUDCourseUnit = FastCRUD[CourseUnit, CourseUnitCreateInternal, CourseUnitUpdate, CourseUnitUpdateInternal, CourseUnitDelete, CourseUnitRead]
crud_course_units = CRUDCourseUnit(CourseUnit)
