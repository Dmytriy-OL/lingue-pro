from datetime import datetime, UTC
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request, UploadFile, File
from fastcrud import PaginatedListResponse, compute_offset, paginated_response
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.deps.dependencies import get_current_user, get_optional_user
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import BadRequestException, ForbiddenException, NotFoundException
from ..core.services.r2_service import upload_file_to_r2
from ..crud.crud_posts import crud_posts
from ..crud.crud_users import crud_users
from ..crud.crud_teachers import crud_teachers
from ..crud.crud_post_tags import crud_post_tags
from ..models.post import Post
from ..models.post_like import PostLike
from ..models.post_comment import PostComment
from ..models.post_tag import PostTag
from ..schemas.post import PostCreate, PostCreateInternal, PostRead, PostAuthor
from ..schemas.post_comment import PostCommentCreate, PostCommentRead, PostCommentAuthor


router = APIRouter(prefix="/posts", tags=["posts"])


@router.post("", response_model=PostRead, status_code=201)
async def write_post(
    request: Request,
    post: PostCreate,
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    # Check permissions: only teachers and superusers can post
    is_teacher = current_user.get("account_type") == "teacher"
    is_superuser = current_user.get("is_superuser", False)

    if not is_teacher and not is_superuser:
        raise ForbiddenException("Only teachers and administrators can create posts")

    post_internal_dict = post.model_dump()
    
    # Extract tags out of the internal dict before creating the post model
    tags = post_internal_dict.pop("tags", [])
    
    if is_teacher:
        post_internal_dict["created_by_teacher_id"] = current_user["id"]
        post_internal_dict["created_by_user_id"] = None
    else:
        post_internal_dict["created_by_user_id"] = current_user["id"]
        post_internal_dict["created_by_teacher_id"] = None

    post_internal = PostCreateInternal(**post_internal_dict)
    created_post = await crud_posts.create(db=db, object=post_internal, schema_to_select=PostRead)

    if created_post is None:
        raise NotFoundException("Failed to create post")

    # Insert tags in post_tags table
    post_id = created_post["id"]
    added_tags = []
    for tag_name in tags:
        if tag_name.strip():
            cleaned_tag = tag_name.strip()
            if cleaned_tag not in added_tags:
                new_tag = PostTag(post_id=post_id, name=cleaned_tag)
                db.add(new_tag)
                added_tags.append(cleaned_tag)
    
    if added_tags:
        await db.commit()

    # Populate author info for the response
    created_post["author"] = PostAuthor(
        name=current_user.get("name"),
        surname=current_user.get("surname"),
        profile_image_url=current_user.get("profile_image_url"),
        account_type="admin" if is_superuser else current_user.get("account_type"),
    )
    
    created_post["likes_count"] = 0
    created_post["is_liked"] = False
    created_post["comments"] = []
    created_post["tags"] = added_tags

    return created_post


@router.get("", response_model=PaginatedListResponse[PostRead])
async def read_posts(
    request: Request,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    current_user: Annotated[dict | None, Depends(get_optional_user)] = None,
    page: int = 1,
    items_per_page: int = 10,
) -> dict:
    # Fetch posts, ordered by created_at desc
    stmt = (
        select(Post)
        .where(Post.is_deleted == False)
        .order_by(Post.created_at.desc())
        .offset(compute_offset(page, items_per_page))
        .limit(items_per_page)
    )
    result = await db.execute(stmt)
    posts = result.scalars().all()

    count_stmt = select(func.count()).select_from(Post).where(Post.is_deleted == False)
    total_count = await db.scalar(count_stmt)

    data = []
    for post in posts:
        post_dict = PostRead.model_validate(post).model_dump()
        
        # Resolve author
        author_info = None
        if post.created_by_user_id:
            user_obj = await crud_users.get(db=db, id=post.created_by_user_id, is_deleted=False)
            if user_obj:
                author_info = PostAuthor(
                    name=user_obj.get("name"),
                    surname=user_obj.get("surname"),
                    profile_image_url=user_obj.get("profile_image_url"),
                    account_type="admin" if user_obj.get("is_superuser") else "student"
                )
        elif post.created_by_teacher_id:
            teacher_obj = await crud_teachers.get(db=db, id=post.created_by_teacher_id, is_deleted=False)
            if teacher_obj:
                author_info = PostAuthor(
                    name=teacher_obj.get("name"),
                    surname=teacher_obj.get("surname"),
                    profile_image_url=teacher_obj.get("profile_image_url"),
                    account_type="teacher"
                )
                
        if not author_info:
            author_info = PostAuthor(
                name="Видалений",
                surname="Користувач",
                profile_image_url="https://profileimageurl.com",
                account_type="student"
            )
            
        post_dict["author"] = author_info

        # Resolve likes count
        likes_count_stmt = select(func.count()).select_from(PostLike).where(PostLike.post_id == post.id)
        likes_count = await db.scalar(likes_count_stmt) or 0
        post_dict["likes_count"] = likes_count

        # Resolve if current user liked it
        is_liked = False
        if current_user:
            is_teacher = current_user.get("account_type") == "teacher"
            is_liked_stmt = select(PostLike.id).where(PostLike.post_id == post.id)
            if is_teacher:
                is_liked_stmt = is_liked_stmt.where(PostLike.teacher_id == current_user["id"])
            else:
                is_liked_stmt = is_liked_stmt.where(PostLike.user_id == current_user["id"])
            is_liked = (await db.scalar(is_liked_stmt)) is not None
        post_dict["is_liked"] = is_liked

        # Resolve comments
        comments_stmt = select(PostComment).where(PostComment.post_id == post.id).order_by(PostComment.created_at.asc())
        comments = (await db.scalars(comments_stmt)).all()
        
        comments_list = []
        for comment in comments:
            comment_dict = {
                "id": comment.id,
                "post_id": comment.post_id,
                "created_by_user_id": comment.created_by_user_id,
                "created_by_teacher_id": comment.created_by_teacher_id,
                "text": comment.text,
                "created_at": comment.created_at,
                "author": None
            }
            
            c_author_info = None
            if comment.created_by_user_id:
                c_user_obj = await crud_users.get(db=db, id=comment.created_by_user_id, is_deleted=False)
                if c_user_obj:
                    c_author_info = PostCommentAuthor(
                        name=c_user_obj.get("name"),
                        surname=c_user_obj.get("surname"),
                        profile_image_url=c_user_obj.get("profile_image_url"),
                        account_type="admin" if c_user_obj.get("is_superuser") else "student"
                    )
            elif comment.created_by_teacher_id:
                c_teacher_obj = await crud_teachers.get(db=db, id=comment.created_by_teacher_id, is_deleted=False)
                if c_teacher_obj:
                    c_author_info = PostCommentAuthor(
                        name=c_teacher_obj.get("name"),
                        surname=c_teacher_obj.get("surname"),
                        profile_image_url=c_teacher_obj.get("profile_image_url"),
                        account_type="teacher"
                    )
                    
            if not c_author_info:
                c_author_info = PostCommentAuthor(
                    name="Видалений",
                    surname="Користувач",
                    profile_image_url="https://profileimageurl.com",
                    account_type="student"
                )
                
            comment_dict["author"] = c_author_info
            comments_list.append(comment_dict)
        post_dict["comments"] = comments_list

        # Resolve tags
        tags_stmt = select(PostTag.name).where(PostTag.post_id == post.id).order_by(PostTag.id.asc())
        tags = (await db.scalars(tags_stmt)).all()
        post_dict["tags"] = list(tags)

        data.append(post_dict)

    posts_data = {"data": data, "total_count": total_count}
    return paginated_response(crud_data=posts_data, page=page, items_per_page=items_per_page)


@router.delete("/{id}", response_model=dict[str, str])
async def erase_post(
    request: Request,
    id: int,
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_post = await db.scalar(select(Post).where(Post.id == id, Post.is_deleted == False))
    if db_post is None:
        raise NotFoundException("Post not found")

    is_teacher = current_user.get("account_type") == "teacher"
    is_superuser = current_user.get("is_superuser", False)

    # Check if the current user is the owner or superuser
    authorized = False
    if is_superuser:
        authorized = True
    elif is_teacher and db_post.created_by_teacher_id == current_user["id"]:
        authorized = True
    elif not is_teacher and db_post.created_by_user_id == current_user["id"]:
        authorized = True

    if not authorized:
        raise ForbiddenException("You are not authorized to delete this post")

    db_post.is_deleted = True
    db_post.deleted_at = datetime.now(UTC)
    await db.commit()

    return {"message": "Post deleted"}


@router.post("/{post_id}/media", status_code=200, response_model=dict[str, str])
async def upload_post_media(
    request: Request,
    post_id: int,
    db: Annotated[AsyncSession, Depends(async_get_db)],
    current_user: Annotated[dict, Depends(get_current_user)],
    file: UploadFile = File(...),
) -> dict[str, str]:
    # Check if the post exists
    db_post = await db.scalar(select(Post).where(Post.id == post_id, Post.is_deleted == False))
    if db_post is None:
        raise NotFoundException("Post not found")

    is_teacher = current_user.get("account_type") == "teacher"
    is_superuser = current_user.get("is_superuser", False)

    # Check authorization: only superuser or the author of the post can update its media
    authorized = False
    if is_superuser:
        authorized = True
    elif is_teacher and db_post.created_by_teacher_id == current_user["id"]:
        authorized = True
    elif not is_teacher and db_post.created_by_user_id == current_user["id"]:
        authorized = True

    if not authorized:
        raise ForbiddenException("You are not authorized to update media for this post")

    if not file.content_type:
        raise BadRequestException("File content type is required")

    allowed_types = ["image/", "video/", "audio/"]
    is_allowed = any(file.content_type.startswith(t) for t in allowed_types)
    if not is_allowed:
        raise BadRequestException(f"Invalid file type: '{file.content_type}'. Only images, videos, and audio are allowed.")

    file_url = await upload_file_to_r2(file, str(post_id), "post-media")

    db_post.media_url = file_url
    await db.commit()

    return {
        "message": "Post media uploaded successfully",
        "media_url": file_url,
    }


@router.post("/{id}/like", response_model=dict[str, Any])
async def toggle_like_post(
    id: int,
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    db_post = await db.scalar(select(Post).where(Post.id == id, Post.is_deleted == False))
    if db_post is None:
        raise NotFoundException("Post not found")

    is_teacher = current_user.get("account_type") == "teacher"
    
    # Check if liked already
    stmt = select(PostLike).where(PostLike.post_id == id)
    if is_teacher:
        stmt = stmt.where(PostLike.teacher_id == current_user["id"])
    else:
        stmt = stmt.where(PostLike.user_id == current_user["id"])
        
    like_obj = await db.scalar(stmt)
    
    if like_obj:
        # Unlike
        await db.delete(like_obj)
        await db.commit()
        liked = False
    else:
        # Like
        new_like = PostLike(
            post_id=id,
            user_id=None if is_teacher else current_user["id"],
            teacher_id=current_user["id"] if is_teacher else None,
        )
        db.add(new_like)
        await db.commit()
        liked = True

    # Get updated count
    likes_count_stmt = select(func.count()).select_from(PostLike).where(PostLike.post_id == id)
    likes_count = await db.scalar(likes_count_stmt) or 0

    return {
        "message": "Like status updated",
        "liked": liked,
        "likes_count": likes_count
    }


@router.post("/{id}/comments", response_model=PostCommentRead, status_code=201)
async def create_post_comment(
    id: int,
    comment: PostCommentCreate,
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    db_post = await db.scalar(select(Post).where(Post.id == id, Post.is_deleted == False))
    if db_post is None:
        raise NotFoundException("Post not found")

    is_teacher = current_user.get("account_type") == "teacher"
    is_superuser = current_user.get("is_superuser", False)

    new_comment = PostComment(
        post_id=id,
        created_by_user_id=None if is_teacher else current_user["id"],
        created_by_teacher_id=current_user["id"] if is_teacher else None,
        text=comment.text,
    )
    db.add(new_comment)
    await db.commit()
    await db.refresh(new_comment)

    # Populate author for read schema
    author_info = PostCommentAuthor(
        name=current_user.get("name"),
        surname=current_user.get("surname"),
        profile_image_url=current_user.get("profile_image_url"),
        account_type="admin" if is_superuser else current_user.get("account_type"),
    )

    return {
        "id": new_comment.id,
        "post_id": new_comment.post_id,
        "created_by_user_id": new_comment.created_by_user_id,
        "created_by_teacher_id": new_comment.created_by_teacher_id,
        "text": new_comment.text,
        "created_at": new_comment.created_at,
        "author": author_info
    }


@router.put("/{id}/tags", response_model=dict[str, Any])
async def update_post_tags(
    id: int,
    tags: list[str],
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    db_post = await db.scalar(select(Post).where(Post.id == id, Post.is_deleted == False))
    if db_post is None:
        raise NotFoundException("Post not found")

    is_teacher = current_user.get("account_type") == "teacher"
    is_superuser = current_user.get("is_superuser", False)

    # Check permission: only post owner or superuser can update tags
    authorized = False
    if is_superuser:
        authorized = True
    elif is_teacher and db_post.created_by_teacher_id == current_user["id"]:
        authorized = True
    elif not is_teacher and db_post.created_by_user_id == current_user["id"]:
        authorized = True

    if not authorized:
        raise ForbiddenException("You are not authorized to update tags for this post")

    # Clear old tags
    clear_stmt = select(PostTag).where(PostTag.post_id == id)
    old_tags = (await db.scalars(clear_stmt)).all()
    for ot in old_tags:
        await db.delete(ot)

    # Add new tags
    added_tags = []
    for tag_name in tags:
        if tag_name.strip():
            cleaned_tag = tag_name.strip()
            if cleaned_tag not in added_tags:
                new_tag = PostTag(post_id=id, name=cleaned_tag)
                db.add(new_tag)
                added_tags.append(cleaned_tag)

    await db.commit()

    return {
        "message": "Tags updated successfully",
        "tags": added_tags
    }
