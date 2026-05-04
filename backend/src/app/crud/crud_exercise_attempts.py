from fastcrud import FastCRUD

from ..models.exercise_attempt import ExerciseAttempt
from ..schemas.exercise_attempt import (
    ExerciseAttemptCreateInternal,
    ExerciseAttemptDelete,
    ExerciseAttemptRead,
    ExerciseAttemptUpdate,
    ExerciseAttemptUpdateInternal,
)

CRUDExerciseAttempt = FastCRUD[
    ExerciseAttempt,
    ExerciseAttemptCreateInternal,
    ExerciseAttemptUpdate,
    ExerciseAttemptUpdateInternal,
    ExerciseAttemptDelete,
    ExerciseAttemptRead,
]
crud_exercise_attempts = CRUDExerciseAttempt(ExerciseAttempt)
