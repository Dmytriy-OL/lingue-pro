from datetime import UTC, datetime
from typing import Annotated, Any

from fastapi import Depends, HTTPException, Request
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from ...core.config import settings
from ...core.db.database import async_get_db
from ...core.exceptions.http_exceptions import ForbiddenException, RateLimitException, UnauthorizedException
from ...core.logger import logging
from ...core.security import TokenType, oauth2_scheme, verify_token
from ...core.utils.rate_limit import rate_limiter
from ...crud.crud_rate_limit import crud_rate_limits
from ...crud.crud_teachers import crud_teachers
from ...crud.crud_tier import crud_tiers
from ...crud.crud_users import crud_users
from ...models.enums import SubscriptionStatus
from ...models.user_tier_subscription import UserTierSubscription
from ...models.user_xp_balance import UserXpBalance
from ...schemas.rate_limit import RateLimitRead, sanitize_path
from ...schemas.tier import TierRead

logger = logging.getLogger(__name__)

DEFAULT_LIMIT = settings.DEFAULT_RATE_LIMIT_LIMIT
DEFAULT_PERIOD = settings.DEFAULT_RATE_LIMIT_PERIOD


async def get_current_user(
        token: Annotated[str, Depends(oauth2_scheme)],
        db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict[str, Any]:
    token_data = await verify_token(token, TokenType.ACCESS, db)
    if not token_data:
        raise UnauthorizedException("User not authenticated")

    identifier = token_data.username_or_email

    if "@" in identifier:
        user = await crud_users.get(db=db, email=identifier, is_deleted=False)
    else:
        user = await crud_users.get(db=db, username=identifier, is_deleted=False)

    if user:
        synced_tier_id = await sync_expired_user_tier(user=user, db=db)
        if synced_tier_id is not None:
            user["tier_id"] = synced_tier_id

        # Отримання XP користувача та розрахунок рівня
        xp_result = await db.execute(select(UserXpBalance.total_xp).where(UserXpBalance.user_id == user["id"]))
        total_xp = xp_result.scalar_one_or_none() or 0
        level = total_xp // 100 + 1

        return {**user, "account_type": "student", "total_xp": total_xp, "level": level}

    if "@" in identifier:
        teacher = await crud_teachers.get(db=db, email=identifier, is_deleted=False)
    else:
        teacher = await crud_teachers.get(db=db, username=identifier, is_deleted=False)

    if teacher:
        return {**teacher, "account_type": "teacher"}

    raise UnauthorizedException("User or Teacher not found")


async def sync_expired_user_tier(user: dict[str, Any], db: AsyncSession) -> int | None:
    result = await db.execute(
        select(UserTierSubscription)
        .where(
            UserTierSubscription.user_id == user["id"],
            UserTierSubscription.status == SubscriptionStatus.ACTIVE,
        )
        .order_by(desc(UserTierSubscription.expires_at))
        .limit(1)
    )
    subscription = result.scalar_one_or_none()
    if subscription is None or subscription.expires_at > datetime.now(UTC):
        return None

    subscription.status = SubscriptionStatus.EXPIRED
    free_tier = await crud_tiers.get(db=db, name="free", schema_to_select=TierRead)
    if free_tier:
        await crud_users.update(db=db, object={"tier_id": free_tier["id"]}, id=user["id"])
        await db.commit()
        return free_tier["id"]
    await db.commit()
    return None


async def get_current_teacher(current_user: Annotated[dict, Depends(get_current_user)]):
    if current_user["account_type"] != "teacher":
        raise ForbiddenException("For teachers only")
    return current_user


async def get_current_student(current_user: Annotated[dict, Depends(get_current_user)]):
    if current_user["account_type"] != "student":
        raise ForbiddenException("For students only")
    return current_user


async def get_optional_user(request: Request, db: AsyncSession = Depends(async_get_db)) -> dict | None:
    """Retrieve the current user if authenticated, otherwise return None."""
    token = request.headers.get("Authorization")
    if not token:
        return None

    try:
        token_type, _, token_value = token.partition(" ")
        if token_type.lower() != "bearer" or not token_value:
            return None

        token_data = await verify_token(token_value, TokenType.ACCESS, db)
        if token_data is None:
            return None

        return await get_current_user(token_value, db=db)

    except HTTPException as http_exc:
        if http_exc.status_code != 401:
            logger.error(f"Unexpected HTTPException in get_optional_user: {http_exc.detail}")
        return None

    except Exception as exc:
        logger.error(f"Unexpected error in get_optional_user: {exc}")
        return None


async def get_current_superuser(current_user: Annotated[dict, Depends(get_current_user)]) -> dict:
    if not current_user["is_superuser"]:
        raise ForbiddenException("You do not have enough privileges.")

    return current_user


async def rate_limiter_dependency(
        request: Request, db: Annotated[AsyncSession, Depends(async_get_db)],
        user: dict | None = Depends(get_optional_user)
) -> None:
    if hasattr(request.app.state, "initialization_complete"):
        await request.app.state.initialization_complete.wait()

    path = sanitize_path(request.url.path)
    if user:
        user_id = user["id"]
        tier = await crud_tiers.get(db, id=user["tier_id"], schema_to_select=TierRead)
        if tier:
            rate_limit = await crud_rate_limits.get(
                db=db, tier_id=tier["id"], path=path, schema_to_select=RateLimitRead
            )
            if rate_limit:
                limit, period = rate_limit["limit"], rate_limit["period"]
            else:
                logger.warning(
                    f"User {user_id} with tier '{tier['name']}' has no specific rate limit for path '{path}'. \
                        Applying default rate limit."
                )
                limit, period = DEFAULT_LIMIT, DEFAULT_PERIOD
        else:
            logger.warning(f"User {user_id} has no assigned tier. Applying default rate limit.")
            limit, period = DEFAULT_LIMIT, DEFAULT_PERIOD
    else:
        user_id = request.client.host if request.client else "unknown"
        limit, period = DEFAULT_LIMIT, DEFAULT_PERIOD

    is_limited = await rate_limiter.is_rate_limited(db=db, user_id=user_id, path=path, limit=limit, period=period)
    if is_limited:
        raise RateLimitException("Rate limit exceeded.")
