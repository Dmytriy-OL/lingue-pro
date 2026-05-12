from fastcrud import FastCRUD

from ..models.course_learning_outcome import CourseLearningOutcome
from ..schemas.course_learning_outcome import (
    CourseLearningOutcomeCreateInternal,
    CourseLearningOutcomeDelete,
    CourseLearningOutcomeRead,
    CourseLearningOutcomeUpdate,
    CourseLearningOutcomeUpdateInternal,
)

CRUDCourseLearningOutcome = FastCRUD[
    CourseLearningOutcome,
    CourseLearningOutcomeCreateInternal,
    CourseLearningOutcomeUpdate,
    CourseLearningOutcomeUpdateInternal,
    CourseLearningOutcomeDelete,
    CourseLearningOutcomeRead,
]
crud_course_learning_outcomes = CRUDCourseLearningOutcome(CourseLearningOutcome)
