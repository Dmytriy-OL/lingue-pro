from typing import Annotated
from pydantic import BaseModel, Field
from fastapi import Query


class PaginationParams(BaseModel):
    page: Annotated[int, Field(1, ge=1, description="Page number")] = 1
    page_size: Annotated[int, Field(10, ge=1, le=100, description="Number of elements per page")] = 20


class TeacherFilters(BaseModel):
    subject_id: Annotated[int | None, Query(description="Filter by subject ID")] = None
    language_id: Annotated[int | None, Query(description="Filter by language ID")] = None
    max_price: Annotated[int | None, Query(description="Max price filter")] = None
    native_only: Annotated[bool, Query(description="Only native speakers")] = False



