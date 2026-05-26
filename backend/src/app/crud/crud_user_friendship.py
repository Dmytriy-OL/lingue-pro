from fastcrud import FastCRUD
from pydantic import BaseModel, ConfigDict

from ..models.user_friendship import UserFriendship
from ..schemas.user_friendship import FriendshipRead


class UserFriendshipCreate(BaseModel):
    user_id: int
    friend_id: int
    status: str = "accepted"


class UserFriendshipUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: str | None = None


class UserFriendshipDelete(BaseModel):
    id: int


CRUDUserFriendship = FastCRUD[
    UserFriendship,
    UserFriendshipCreate,
    UserFriendshipUpdate,
    UserFriendshipUpdate,
    UserFriendshipDelete,
    FriendshipRead,
]
crud_user_friendships = CRUDUserFriendship(UserFriendship)
