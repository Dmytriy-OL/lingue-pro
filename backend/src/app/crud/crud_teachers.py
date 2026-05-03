from fastcrud import FastCRUD

from ..models.teacher import Teacher
from ..schemas.teacher import TeacherCreateInternal, TeacherDelete, TeacherRead, TeacherUpdate, TeacherUpdateInternal

CRUDTeacher = FastCRUD[Teacher, TeacherCreateInternal, TeacherUpdate, TeacherUpdateInternal, TeacherDelete, TeacherRead]
crud_teachers = CRUDTeacher(Teacher)
