from typing import Annotated, Optional
from pydantic import BaseModel, ConfigDict, Field
from ..core.schemas import TimestampSchema, UUIDSchema


class PriceBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    amount: Annotated[int, Field(
        ge=1,
        description="The cost of one hour of training in minimum units (for example, cents or whole dollars)",
        examples=[30]
    )]
    currency: Annotated[str, Field(
        min_length=3,
        max_length=3,
        description="ISO currency code",
        examples=["USD"]
    )] = "USD"


class PriceCreateInternal(PriceBase):
    teacher_id: Annotated[int, Field(description="Teacher ID in the database")]
    subject_id: Annotated[int, Field(description="Subject ID (languages of instruction)")]


class PriceUpdate(BaseModel):
    amount: Annotated[Optional[int], Field(None, ge=1)]
    currency: Annotated[Optional[str], Field(None, min_length=3, max_length=3)]


class PriceUpdateInternal(PriceUpdate):
    pass


class PriceRead(PriceBase, TimestampSchema):
    id: Annotated[int, Field(description="Unique price identifier")]
    teacher_id: int
    subject_id: int


class PriceDelete(BaseModel):
    id: int
