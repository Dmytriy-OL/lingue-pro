from datetime import datetime

from pydantic import BaseModel, EmailStr


class FriendRead(BaseModel):
    id: int
    email: EmailStr
    name: str | None = None
    surname: str | None = None
    profile_image_url: str
    tier_id: int | None = None
    total_xp: int = 0
    friendship_id: int
    friendship_status: str
    friends_since: datetime


class FriendshipRead(BaseModel):
    id: int
    user_id: int
    friend_id: int
    status: str
    created_at: datetime
