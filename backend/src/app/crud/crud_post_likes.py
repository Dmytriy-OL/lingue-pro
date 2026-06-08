from typing import Any
from fastcrud import FastCRUD
from ..models.post_like import PostLike

CRUDPostLike = FastCRUD[PostLike, Any, Any, Any, Any, Any]
crud_post_likes = CRUDPostLike(PostLike)
