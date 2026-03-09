import uuid as uuid_pkg
from datetime import datetime, timedelta, UTC
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request, UploadFile, File
from fastapi import Response
from fastcrud import PaginatedListResponse, compute_offset, paginated_response
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.deps.dependencies import get_current_superuser, get_current_user, rate_limiter_dependency
from ..core.config import settings
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import ForbiddenException, NotFoundException, \
    BadRequestException
from ..core.schemas import MessageOut, Token
from ..core.security import blacklist_token, get_password_hash, oauth2_scheme, verify_password, \
    generate_email_verification_token, ACCESS_TOKEN_EXPIRE_MINUTES, create_access_token, create_refresh_token
from ..core.services.r2_service import upload_image_to_r2, delete_image_from_r2
from ..core.utils.email import password_change_letter
from ..crud.crud_rate_limit import crud_rate_limits
from ..crud.crud_tier import crud_tiers
from ..crud.crud_users import crud_users
from ..schemas.tier import TierRead
from ..schemas.user import UserRead, UserTierUpdate, UserUpdate, UserUpdateInternal, \
    UserPasswordUpdate, UserPasswordReset, UserDelete, UserDeleteInternal

router = APIRouter(tags=["users"])


# ------------- user profile -------------

@router.get("/user/me/", response_model=UserRead)
async def read_users_me(current_user: Annotated[dict, Depends(get_current_user)]) -> dict:
    return current_user


@router.get("/user/{username}", response_model=UserRead)
async def read_user(username: str, db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict[str, Any]:
    db_user = await crud_users.get(db=db, username=username, is_deleted=False, schema_to_select=UserRead)
    if db_user is None:
        raise NotFoundException("User not found")

    return db_user


@router.patch("/user/{uuid}", response_model=MessageOut)
async def patch_user(
        form_data: UserUpdate,
        uuid: uuid_pkg.UUID,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    db_user = await crud_users.get(db=db, uuid=uuid, schema_to_select=None)
    if db_user is None:
        raise NotFoundException("User not found")

    if db_user["uuid"] != current_user["uuid"]:
        raise ForbiddenException()

    await crud_users.update(db=db, id=db_user["id"], object=form_data.model_dump(exclude_unset=True))
    return {"message": "OK"}


@router.post("/user/{uuid}/avatar", response_model=MessageOut)
async def upload_avatar(
        uuid: uuid_pkg.UUID,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
        file: UploadFile = File(...),
):
    if uuid != current_user["uuid"]:
        raise ForbiddenException()

    image_url = await upload_image_to_r2(file, str(uuid))

    await crud_users.update(db=db, uuid=uuid, object={"profile_image_url": image_url})
    return {"message": "OK"}


@router.delete("/user/{uuid}/avatar", response_model=MessageOut)
async def delete_avatar(
        uuid: uuid_pkg.UUID,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
):
    if uuid != current_user["uuid"]:
        raise ForbiddenException()

    await delete_image_from_r2(str(uuid))
    await crud_users.update(db=db, uuid=uuid, object={"profile_image_url": "https://profileimageurl.com"})
    return {"message": "OK"}


@router.post("/user/{uuid}/change-password", response_model=MessageOut)
async def change_password(
        uuid: uuid_pkg.UUID,
        form_data: UserPasswordUpdate,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: AsyncSession = Depends(async_get_db)
):
    if uuid != current_user["uuid"]:
        raise ForbiddenException()

    if not await verify_password(form_data.old_password, current_user["hashed_password"]):
        raise BadRequestException("Incorrect old password")

    await crud_users.update(db=db, uuid=uuid, object={"hashed_password": get_password_hash(form_data.new_password)})
    return {"message": "OK"}


@router.post("/user/{uuid}/change-password/forgot-password", response_model=MessageOut,
             dependencies=[Depends(rate_limiter_dependency)])
async def forgot_password_email(
        uuid: uuid_pkg.UUID,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: AsyncSession = Depends(async_get_db)
):
    if uuid != current_user["uuid"]:
        raise ForbiddenException()

    token = await generate_email_verification_token()
    await crud_users.update(db=db, uuid=uuid, object={
        "verification_token": token,
        "token_expires_at": datetime.now(UTC) + timedelta(minutes=settings.EMAIL_CHANGE_PASSWORD)
    })
    await password_change_letter(email=current_user["email"], token=token)
    return {"message": "OK"}


@router.get("/forgot-password-verify", response_model=MessageOut)
async def verify_reset_token(token: str, db: AsyncSession = Depends(async_get_db)):
    user = await crud_users.get(db, verification_token=token, token_expires_at__gt=datetime.now(UTC))
    if not user:
        raise BadRequestException("Invalid or expired token")

    return {"message": "ОК"}


@router.post("/created-password", response_model=Token)
async def created_new_password(
        response: Response,
        form_data: UserPasswordReset,
        db: AsyncSession = Depends(async_get_db)
):
    user = await crud_users.get(db, verification_token=form_data.token, token_expires_at__gt=datetime.now(UTC))

    if not user:
        raise BadRequestException("Invalid or expired token")

    update_data = UserUpdateInternal(
        hashed_password=get_password_hash(form_data.new_password),
        verification_token=None,
        token_expires_at=None,
    )

    await crud_users.update(db=db, id=user["id"], object=update_data, schema_to_select=None)

    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = await create_access_token(data={"sub": user["email"]}, expires_delta=access_token_expires)

    refresh_token = await create_refresh_token(data={"sub": user["email"]})
    max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60

    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=True, samesite="lax",
                        max_age=max_age)

    return {"access_token": access_token, "token_type": "bearer"}


@router.delete("/user/{uuid}", response_model=MessageOut)
async def erase_user(
        uuid: uuid_pkg.UUID,
        form_data: UserDelete,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
        token: str = Depends(oauth2_scheme),
) -> dict[str, str]:
    if uuid != current_user["uuid"]:
        raise ForbiddenException()

    if form_data.email != current_user["email"]:
        raise ForbiddenException("Incorrect email address")

    await delete_image_from_r2(str(uuid))
    deleted_user = UserDeleteInternal(
        is_deleted=True,
        deleted_at=datetime.now(UTC)
    )
    await crud_users.update(db=db, uuid=uuid, object=deleted_user)
    # await crud_users.delete(db=db, email=form_data.email)
    await blacklist_token(token=token, db=db)
    return {"message": "OK"}


# ------------- admin panel -------------
@router.get("/user/{username}/tier")
async def read_user_tier(
        request: Request, username: str, db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict | None:
    db_user = await crud_users.get(db=db, username=username, schema_to_select=UserRead)
    if db_user is None:
        raise NotFoundException("User not found")

    if db_user["tier_id"] is None:
        return None

    db_tier = await crud_tiers.get(db=db, id=db_user["tier_id"], schema_to_select=TierRead)
    if not db_tier:
        raise NotFoundException("Tier not found")

    user_dict = dict(db_user)
    tier_dict = dict(db_tier)

    for key, value in tier_dict.items():
        user_dict[f"tier_{key}"] = value

    return user_dict


@router.get("/users", response_model=PaginatedListResponse[UserRead])
async def read_users(
        request: Request, db: Annotated[AsyncSession, Depends(async_get_db)], page: int = 1, items_per_page: int = 10
) -> dict:
    users_data = await crud_users.get_multi(
        db=db,
        offset=compute_offset(page, items_per_page),
        limit=items_per_page,
        is_deleted=False,
    )

    response: dict[str, Any] = paginated_response(crud_data=users_data, page=page, items_per_page=items_per_page)
    return response


@router.delete("/db_user/{username}", dependencies=[Depends(get_current_superuser)])
async def erase_db_user(
        request: Request,
        username: str,
        db: Annotated[AsyncSession, Depends(async_get_db)],
        token: str = Depends(oauth2_scheme),
) -> dict[str, str]:
    db_user = await crud_users.exists(db=db, username=username)
    if not db_user:
        raise NotFoundException("User not found")

    await crud_users.db_delete(db=db, username=username)
    await blacklist_token(token=token, db=db)
    return {"message": "User deleted from the database"}


@router.get("/user/{username}/rate_limits", dependencies=[Depends(get_current_superuser)])
async def read_user_rate_limits(
        request: Request, username: str, db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict[str, Any]:
    db_user = await crud_users.get(db=db, username=username, schema_to_select=UserRead)
    if db_user is None:
        raise NotFoundException("User not found")

    user_dict = dict(db_user)
    if db_user["tier_id"] is None:
        user_dict["tier_rate_limits"] = []
        return user_dict

    db_tier = await crud_tiers.get(db=db, id=db_user["tier_id"], schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    db_rate_limits = await crud_rate_limits.get_multi(db=db, tier_id=db_tier["id"])

    user_dict["tier_rate_limits"] = db_rate_limits["data"]

    return user_dict


@router.patch("/user/{username}/tier", dependencies=[Depends(get_current_superuser)])
async def patch_user_tier(
        request: Request, username: str, values: UserTierUpdate, db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict[str, str]:
    db_user = await crud_users.get(db=db, username=username, schema_to_select=UserRead)
    if db_user is None:
        raise NotFoundException("User not found")

    db_tier = await crud_tiers.get(db=db, id=values.tier_id, schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    await crud_users.update(db=db, object=values.model_dump(), username=username)
    return {"message": f"User {db_user['name']} Tier updated"}
