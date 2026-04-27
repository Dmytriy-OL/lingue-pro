from fastcrud import FastCRUD

from ..models.exercise import Exercise
from ..schemas.exercise import (
    ExerciseCreateInternal,
    ExerciseDelete,
    ExerciseRead,
    ExerciseUpdate,
    ExerciseUpdateInternal,
)

CRUDExercise = FastCRUD[
    Exercise,
    ExerciseCreateInternal,
    ExerciseUpdate,
    ExerciseUpdateInternal,
    ExerciseDelete,
    ExerciseRead,
]
crud_exercises = CRUDExercise(Exercise)
