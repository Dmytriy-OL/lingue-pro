from fastcrud import FastCRUD

from ..models.lesson_progress import LessonProgress
from ..schemas.lesson_progress import (
    LessonProgressCreateInternal,
    LessonProgressDelete,
    LessonProgressRead,
    LessonProgressUpdate,
    LessonProgressUpdateInternal,
)

CRUDLessonProgress = FastCRUD[
    LessonProgress,
    LessonProgressCreateInternal,
    LessonProgressUpdate,
    LessonProgressUpdateInternal,
    LessonProgressDelete,
    LessonProgressRead,
]
crud_lesson_progress = CRUDLessonProgress(LessonProgress)
