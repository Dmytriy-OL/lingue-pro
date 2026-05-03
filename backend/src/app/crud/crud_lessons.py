from fastcrud import FastCRUD

from ..models.lesson import Lesson
from ..schemas.lesson import LessonCreateInternal, LessonDelete, LessonRead, LessonUpdate, LessonUpdateInternal

CRUDLesson = FastCRUD[Lesson, LessonCreateInternal, LessonUpdate, LessonUpdateInternal, LessonDelete, LessonRead]
crud_lessons = CRUDLesson(Lesson)
