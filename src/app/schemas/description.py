from typing import Annotated
from pydantic import BaseModel, Field
from ..core.schemas import TimestampSchema  # Залишаю, якщо ти використовуєш Mixins для БД


class DescriptionBase(BaseModel):
    title: Annotated[str, Field(max_length=255, examples=["Senior English Teacher"])]
    about_me: Annotated[str, Field(description="Detailed biography", examples=["I have been teaching for 10 years..."])]
    experience: Annotated[str, Field(description="Work experience details")]
    motivation: Annotated[str, Field(description="Why I teach")]


class DescriptionCreateInternal(DescriptionBase):
    teacher_id: Annotated[int, Field(gt=0, description="Foreign key to the teacher")]


class DescriptionUpdate(BaseModel):
    title: Annotated[str | None, Field(default=None, max_length=255)] = None
    about_me: Annotated[str | None, Field(default=None)] = None
    experience: Annotated[str | None, Field(default=None)] = None
    motivation: Annotated[str | None, Field(default=None)] = None


class DescriptionUpdateInternal(DescriptionUpdate):
    pass


class DescriptionRead(DescriptionBase, TimestampSchema):
    id: Annotated[int, Field(gt=0)]
    teacher_id: Annotated[int, Field(gt=0)]


class DescriptionDelete(BaseModel):
    pass
