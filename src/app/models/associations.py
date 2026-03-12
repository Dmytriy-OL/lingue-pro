from sqlalchemy import Table, Column, ForeignKey, Enum
from ..core.db.database import Base
from ..core.db.enams import EnglishLevel

teacher_language = Table(
    "teacher_language",
    Base.metadata,
    Column("teacher_id", ForeignKey("teachers.id"), primary_key=True),
    Column("language_id", ForeignKey("languages.id"), primary_key=True),
    Column("proficiency_level", Enum(EnglishLevel), nullable=False)
)
