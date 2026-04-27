from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field

from ..core.db.enams import LanguageLevel, StudyGoal
from ..core.schemas import TimestampSchema


# --- Language (Довідник мов) ---

class LanguageBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    iso_code: Annotated[str, Field(min_length=2, max_length=2, examples=["EN"])]
    name_en: Annotated[str, Field(min_length=2, max_length=30, examples=["English"])]
    name_uk: Annotated[str, Field(min_length=2, max_length=30, examples=["Англійська"])]


class LanguageCreate(LanguageBase):
    """Схема для створення нової мови в довіднику"""
    pass


class LanguageUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    """Схема для оновлення назви або опису мови"""
    iso_code: Annotated[str | None, Field(default=None, min_length=2, max_length=2)] = None
    name_en: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None
    name_uk: Annotated[str | None, Field(default=None, min_length=2, max_length=30)] = None


class LanguageRead(LanguageBase):
    """Схема для відображення мови"""
    id: int
    model_config = ConfigDict(from_attributes=True)


# --- UserLanguage (Налаштування мови користувача) ---
class UserLanguageBase(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language_id: Annotated[int, Field(gt=0, description="ID мови з довідника languages")]
    level: Annotated[LanguageLevel, Field(description="Рівень володіння мовою", default=LanguageLevel.A1)]
    study_goal: Annotated[StudyGoal | None, Field(default=None)]
    preferred_hours_per_week: Annotated[int, Field(default=2, ge=1, le=40)]


# --- Create ---

class UserLanguageCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language_id: int = Field(gt=0)


class UserLanguageCreateInternal(UserLanguageBase):
    """Схема для FastCRUD (додаємо user_id автоматично)"""
    user_id: Annotated[int, Field(gt=0)]


# --- Update ---
class UserLanguageUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    """Схема для PATCH запиту"""
    level: Annotated[LanguageLevel | None, Field(default=None)] = None
    study_goal: Annotated[StudyGoal | None, Field(default=None)] = None
    preferred_hours_per_week: Annotated[int | None, Field(default=None, ge=1, le=40)] = None


class UserLanguageUpdateInternal(UserLanguageUpdate):
    pass


# --- Read ---
class UserLanguageRead(UserLanguageBase, TimestampSchema):
    """Схема для виводу даних"""
    model_config = ConfigDict(from_attributes=True)

    user_id: Annotated[int, Field(gt=0)]


# --- Delete ---
class UserLanguageDelete(BaseModel):
    model_config = ConfigDict(extra="forbid")

    pass
