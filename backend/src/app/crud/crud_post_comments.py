from typing import Any
from fastcrud import FastCRUD
from ..models.post_comment import PostComment

CRUDPostComment = FastCRUD[PostComment, Any, Any, Any, Any, Any]
crud_post_comments = CRUDPostComment(PostComment)
