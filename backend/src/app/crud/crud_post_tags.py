from typing import Any
from fastcrud import FastCRUD
from ..models.post_tag import PostTag

CRUDPostTag = FastCRUD[PostTag, Any, Any, Any, Any, Any]
crud_post_tags = CRUDPostTag(PostTag)
