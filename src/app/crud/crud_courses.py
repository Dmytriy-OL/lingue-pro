from fastcrud import FastCRUD

from ..models.course import Course
from ..schemas.course import CourseCreateInternal, CourseDelete, CourseRead, CourseUpdate, CourseUpdateInternal

CRUDCourse = FastCRUD[Course, CourseCreateInternal, CourseUpdate, CourseUpdateInternal, CourseDelete, CourseRead]
crud_courses = CRUDCourse(Course)
