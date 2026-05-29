from datetime import datetime, UTC
from typing import Annotated, Any, Union

from fastapi import APIRouter, Depends, Request, UploadFile
from fastcrud import PaginatedListResponse, compute_offset, paginated_response
from sqlalchemy import and_, distinct, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from ..api.deps.dependencies import get_current_superuser, get_current_user, get_optional_user

from ..core.config import settings
from ..core.db.database import async_get_db
from ..core.db.enams import LanguageLevel, StudyGoal
from ..core.exceptions.http_exceptions import ForbiddenException, NotFoundException, \
    BadRequestException
from ..core.schemas import MessageOut
from ..core.security import blacklist_token, get_password_hash, oauth2_scheme, verify_password
from ..core.services.r2_service import upload_image_to_r2, delete_image_from_r2
from ..crud.crud_rate_limit import crud_rate_limits
from ..crud.crud_teachers import crud_teachers
from ..crud.crud_tier import crud_tiers
from ..crud.crud_user_friendship import crud_user_friendships, UserFriendshipCreate
from ..crud.crud_user_languages import crud_user_languages
from ..crud.crud_users import crud_users
from ..models.course import Course
from ..models.course_enrollment import CourseEnrollment
from ..models.enums import EnrollmentStatus
from ..models.exercise_attempt import ExerciseAttempt
from ..models.user import User
from ..models.user_friendship import UserFriendship
from ..models.user_xp_balance import UserXpBalance
from ..schemas.language import UserLanguageCreate, UserLanguageCreateInternal, UserLanguageUpdate
from ..schemas.teacher import TeacherRead
from ..schemas.tier import TierRead
from ..schemas.user import UserDashboardStatsRead, UserRead, UserTierUpdate, UserUpdate, UserPasswordUpdate, UserDelete, UserDeleteInternal
from ..schemas.user_friendship import FriendRead, FriendshipRead

router = APIRouter(prefix="/users", tags=["users"])


# ------------- search -------------

@router.get("/profiles/{username}", response_model=Union[UserRead, TeacherRead])
async def read_profile(
        username: str,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict[str, Any]:
    account = await crud_teachers.get(db=db, username=username, is_deleted=False)
    if account:
        return account

    account = await crud_users.get(db=db, username=username, is_deleted=False)
    if account:
        return account

    raise NotFoundException("Profile not found")


# ------------- user profile -------------


@router.get("/me/dashboard-stats", response_model=UserDashboardStatsRead)
async def read_my_dashboard_stats(
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> UserDashboardStatsRead:
    user_id = current_user["id"]
    xp_result = await db.execute(select(UserXpBalance.total_xp).where(UserXpBalance.user_id == user_id))
    total_xp = xp_result.scalar_one_or_none() or 0
    level_size = 100
    level = total_xp // level_size + 1
    xp_current_level = total_xp % level_size
    xp_progress_percent = min(100, round((xp_current_level / level_size) * 100))

    completed_result = await db.execute(
        select(func.count(distinct(ExerciseAttempt.exercise_id))).where(
            ExerciseAttempt.user_id == user_id,
            ExerciseAttempt.is_correct.is_(True),
        )
    )
    attempts_result = await db.execute(select(func.count(ExerciseAttempt.id)).where(ExerciseAttempt.user_id == user_id))
    enrolled_result = await db.execute(select(func.count(CourseEnrollment.id)).where(CourseEnrollment.user_id == user_id))
    completed_courses_result = await db.execute(
        select(func.count(CourseEnrollment.id)).where(
            CourseEnrollment.user_id == user_id,
            CourseEnrollment.status == EnrollmentStatus.COMPLETED,
        )
    )
    average_progress_result = await db.execute(
        select(func.coalesce(func.round(func.avg(CourseEnrollment.progress_percent)), 0)).where(CourseEnrollment.user_id == user_id)
    )
    latest_course_result = await db.execute(
        select(Course.id, Course.title, CourseEnrollment.progress_percent)
        .join(CourseEnrollment, CourseEnrollment.course_id == Course.id)
        .where(CourseEnrollment.user_id == user_id)
        .order_by(CourseEnrollment.updated_at.desc().nullslast(), CourseEnrollment.created_at.desc())
        .limit(1)
    )
    latest_course = latest_course_result.one_or_none()

    return UserDashboardStatsRead(
        total_xp=total_xp,
        level=level,
        xp_current_level=xp_current_level,
        xp_next_level=level_size,
        xp_progress_percent=xp_progress_percent,
        completed_exercises=completed_result.scalar_one() or 0,
        total_attempts=attempts_result.scalar_one() or 0,
        enrolled_courses=enrolled_result.scalar_one() or 0,
        completed_courses=completed_courses_result.scalar_one() or 0,
        average_course_progress=average_progress_result.scalar_one() or 0,
        latest_course_id=latest_course.id if latest_course else None,
        latest_course_title=latest_course.title if latest_course else None,
        latest_course_progress=latest_course.progress_percent if latest_course else 0,
    )


@router.get("/me", response_model=UserRead)
async def read_current_profile(current_user: Annotated[dict, Depends(get_current_user)], ) -> dict:
    return current_user


@router.get("/me/friends", response_model=list[FriendRead])
async def read_my_friends(
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> list[dict]:
    user_id = current_user["id"]
    stmt = (
        select(UserFriendship, User, func.coalesce(UserXpBalance.total_xp, 0).label("total_xp_val"))
        .join(User, User.id == UserFriendship.friend_id)
        .outerjoin(UserXpBalance, User.id == UserXpBalance.user_id)
        .where(UserFriendship.user_id == user_id, UserFriendship.status == "accepted", User.is_deleted == False)
        .order_by(UserFriendship.created_at.desc())
    )
    result = await db.execute(stmt)

    friends = []
    for friendship, friend, total_xp_val in result:
        friend_dict = UserRead.model_validate(friend).model_dump()
        friend_dict["total_xp"] = total_xp_val
        friend_dict["friendship_id"] = friendship.id
        friend_dict["friendship_status"] = friendship.status
        friend_dict["friends_since"] = friendship.created_at
        friends.append(friend_dict)
    return friends


@router.get("/me/friend-requests", response_model=list[FriendRead])
async def read_my_friend_requests(
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> list[dict]:
    user_id = current_user["id"]
    stmt = (
        select(UserFriendship, User, func.coalesce(UserXpBalance.total_xp, 0).label("total_xp_val"))
        .join(User, User.id == UserFriendship.user_id)
        .outerjoin(UserXpBalance, User.id == UserXpBalance.user_id)
        .where(UserFriendship.friend_id == user_id, UserFriendship.status == "pending", User.is_deleted == False)
        .order_by(UserFriendship.created_at.desc())
    )
    result = await db.execute(stmt)

    requests = []
    for friendship, requester, total_xp_val in result:
        req_dict = UserRead.model_validate(requester).model_dump()
        req_dict["total_xp"] = total_xp_val
        req_dict["friendship_id"] = friendship.id
        req_dict["friendship_status"] = "incoming"
        req_dict["friends_since"] = friendship.created_at
        requests.append(req_dict)
    return requests


@router.post("/{friend_id}/friends", response_model=FriendshipRead)
async def add_friend(
        friend_id: int,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> UserFriendship:
    user_id = current_user["id"]
    if user_id == friend_id:
        raise BadRequestException("You cannot add yourself as a friend")

    friend = await crud_users.get(db=db, id=friend_id, is_deleted=False)
    if friend is None:
        raise NotFoundException("User not found")

    # Check if a friendship record already exists where current_user is the requester
    my_request = await db.scalar(
        select(UserFriendship).where(
            UserFriendship.user_id == user_id,
            UserFriendship.friend_id == friend_id
        )
    )

    # Check if a friendship record already exists where the other user is the requester
    their_request = await db.scalar(
        select(UserFriendship).where(
            UserFriendship.user_id == friend_id,
            UserFriendship.friend_id == user_id
        )
    )

    # Case 1: They are already mutual friends (both records exist and status is accepted)
    if my_request and their_request and my_request.status == "accepted" and their_request.status == "accepted":
        return my_request

    # Case 2: Current user has already sent a pending request
    if my_request and my_request.status == "pending":
        return my_request

    # Case 3: The other user sent a pending request, and current user is accepting it!
    if their_request and their_request.status == "pending":
        # Accept their request
        their_request.status = "accepted"
        
        # Create my corresponding accepted record if it doesn't exist
        if not my_request:
            my_request = await crud_user_friendships.create(
                db=db,
                object=UserFriendshipCreate(user_id=user_id, friend_id=friend_id, status="accepted"),
            )
        else:
            my_request.status = "accepted"
            
        await db.commit()
        return my_request

    # Case 4: No previous requests exist. Create a new pending request from current user
    new_request = await crud_user_friendships.create(
        db=db,
        object=UserFriendshipCreate(user_id=user_id, friend_id=friend_id, status="pending"),
    )
    return new_request


@router.delete("/{friend_id}/friends", response_model=MessageOut)
async def remove_friend(
        friend_id: int,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, str]:
    user_id = current_user["id"]
    friendships = await db.execute(
        select(UserFriendship).where(
            or_(
                and_(UserFriendship.user_id == user_id, UserFriendship.friend_id == friend_id),
                and_(UserFriendship.user_id == friend_id, UserFriendship.friend_id == user_id),
            )
        )
    )
    rows = friendships.scalars().all()
    if not rows:
        raise NotFoundException("Friendship not found")

    for row in rows:
        await db.delete(row)
    await db.commit()
    return {"message": "Friend removed"}


@router.patch("/me", response_model=MessageOut)
async def update_my_profile(
        form_data: UserUpdate,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
):
    repo = crud_users if current_user["account_type"] == "student" else crud_teachers

    await repo.update(db=db, id=current_user["id"], object=form_data.model_dump(exclude_unset=True))
    return {"message": "Profile updated successfully"}


@router.post("/me/avatar", response_model=MessageOut)
async def upload_avatar(
        file: UploadFile,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)]
):
    image_url = await upload_image_to_r2(file, str(current_user["id"]))

    repo = crud_users if current_user["account_type"] == "student" else crud_teachers
    await repo.update(db=db, id=current_user["id"], object={"profile_image_url": image_url})

    return {"message": "Avatar uploaded successfully"}


@router.delete("/me/avatar", response_model=MessageOut)
async def delete_my_avatar(
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
):
    repo = crud_users if current_user["account_type"] == "student" else crud_teachers

    await delete_image_from_r2(str(current_user["id"]))

    await repo.update(
        db=db,
        id=current_user["id"],
        object={"profile_image_url": settings.DEFAULT_AVATAR_URL}
    )

    return {"message": "Avatar deleted"}


@router.post("/me/change-password", response_model=MessageOut)
async def change_my_password(
        form_data: UserPasswordUpdate,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)]
):
    repo = crud_users if current_user["account_type"] == "student" else crud_teachers

    db_account = await repo.get(db=db, id=current_user["id"])

    if not await verify_password(form_data.old_password, db_account.hashed_password):
        raise BadRequestException("Incorrect old password")

    await repo.update(
        db=db,
        id=current_user["id"],
        object={"hashed_password": get_password_hash(form_data.new_password)}
    )

    return {"message": "Password updated successfully"}


@router.delete("/me", response_model=MessageOut)
async def erase_current_user(
        form_data: UserDelete,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
        token: str = Depends(oauth2_scheme),
) -> dict[str, str]:
    if form_data.email != current_user["email"]:
        raise ForbiddenException("Incorrect email address")

    repo = crud_users if current_user["account_type"] == "student" else crud_teachers

    await delete_image_from_r2(str(current_user["id"]))

    deleted_user = UserDeleteInternal(
        is_deleted=True,
        deleted_at=datetime.now(UTC),
        verification_token=None,
    )
    await repo.update(db=db, id=current_user["id"], object=deleted_user)
    # await crud_users.delete(db=db, email=form_data.email)
    await blacklist_token(token=token, db=db)
    return {"message": "Account successfully deleted"}


# ------------- Choice of language and activities -------------
@router.post("/languages/wizard/start", response_model=MessageOut)
async def start_language_wizard(
        form_data: UserLanguageCreate,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
):
    if current_user["account_type"] != "student":
        raise ForbiddenException("Only students can set study goals")

    existing = await crud_user_languages.get(
        db, user_id=current_user["id"], language_id=form_data.language_id
    )

    if existing:
        return {"message": "Draft already exists"}

    new_draft = UserLanguageCreateInternal(
        user_id=current_user["id"],
        language_id=form_data.language_id,
        level=LanguageLevel.A1,
        study_goal=StudyGoal.HOBBY,
        preferred_hours_per_week=2
    )
    await crud_user_languages.create(db=db, object=new_draft)
    return {"message": "Step 1 complete: Language selected"}


@router.patch("/languages/wizard/{language_id}", response_model=MessageOut)
async def update_language_wizard_step(
        language_id: int,
        update_data: UserLanguageUpdate,
        current_user: Annotated[dict, Depends(get_current_user)],
        db: Annotated[AsyncSession, Depends(async_get_db)],
):
    if current_user["account_type"] != "student":
        raise ForbiddenException("Only students can set study goals")

    db_obj = await crud_user_languages.get(
        db,
        user_id=current_user["id"],
        language_id=language_id,
    )

    if not db_obj:
        raise NotFoundException("Language setup session not found")

    updated_data = update_data.model_dump(exclude_unset=True)
    await crud_user_languages.update(
        db=db,
        object=updated_data,
        user_id=current_user["id"],
        language_id=language_id,
    )

    return {"message": "Step updated successfully"}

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
        request: Request,
        db: Annotated[AsyncSession, Depends(async_get_db)],
        page: int = 1,
        items_per_page: int = 10,
        search: str | None = None,
) -> dict:
    filters = [User.is_deleted == False]
    if search:
        pattern = f"%{search.strip()}%"
        filters.append(
            or_(
                User.name.ilike(pattern),
                User.surname.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    stmt = (
        select(User, func.coalesce(UserXpBalance.total_xp, 0).label("total_xp_val"))
        .outerjoin(UserXpBalance, User.id == UserXpBalance.user_id)
        .where(*filters)
        .order_by(func.coalesce(UserXpBalance.total_xp, 0).desc())
    )

    count_stmt = select(func.count()).select_from(User).where(*filters)
    total_count = await db.scalar(count_stmt)

    stmt = stmt.offset(compute_offset(page, items_per_page)).limit(items_per_page)
    result = await db.execute(stmt)

    # Fetch friendship status if current user is logged in
    current_user = await get_optional_user(request, db)
    friendship_statuses = {}
    if current_user:
        user_id = current_user["id"]
        friendships_stmt = select(UserFriendship).where(
            or_(
                UserFriendship.user_id == user_id,
                UserFriendship.friend_id == user_id
            )
        )
        friendships_res = await db.execute(friendships_stmt)
        friendships = friendships_res.scalars().all()
        for f in friendships:
            if f.status == "accepted":
                other_id = f.friend_id if f.user_id == user_id else f.user_id
                friendship_statuses[other_id] = "accepted"
            elif f.status == "pending":
                if f.user_id == user_id:
                    friendship_statuses[f.friend_id] = "pending"
                else:
                    friendship_statuses[f.user_id] = "incoming"

    data = []
    for user_obj, total_xp_val in result:
        user_dict = UserRead.model_validate(user_obj).model_dump()
        user_dict["total_xp"] = total_xp_val
        user_dict["friendship_status"] = friendship_statuses.get(user_obj.id, "none")
        data.append(user_dict)

    users_data = {"data": data, "total_count": total_count}
    return paginated_response(crud_data=users_data, page=page, items_per_page=items_per_page)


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
