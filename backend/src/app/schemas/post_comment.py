from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class PostCommentAuthor(BaseModel):
    name: str | None = None
    surname: str | None = None
    profile_image_url: str | None = None
    account_type: str


class PostCommentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    post_id: int
    created_by_user_id: int | None = None
    created_by_teacher_id: int | None = None
    text: str
    created_at: datetime
    author: PostCommentAuthor | None = None


class PostCommentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(min_length=1, max_length=2000, examples=["Це мій коментар!"])
