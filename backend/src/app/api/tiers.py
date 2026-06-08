from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from uuid import uuid4

from fastapi import APIRouter, Depends, Request
from fastcrud import PaginatedListResponse, compute_offset, paginated_response
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..api.deps.dependencies import get_current_superuser, get_current_user
from ..core.db.database import async_get_db
from ..core.exceptions.http_exceptions import DuplicateValueException, NotFoundException
from ..crud.crud_tier import crud_tiers
from ..crud.crud_users import crud_users
from ..models.enums import SubscriptionStatus
from ..models.user_tier_subscription import UserTierSubscription
from ..schemas.tier import TierCreate, TierCreateInternal, TierRead, TierUpdate
from ..schemas.user_tier_subscription import TierPurchaseRead, TierPurchaseRequest, UserTierSubscriptionRead

router = APIRouter(tags=["tiers"])


@router.post("/tier", dependencies=[Depends(get_current_superuser)], status_code=201)
async def write_tier(
    request: Request, tier: TierCreate, db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict[str, Any]:
    tier_internal_dict = tier.model_dump()
    db_tier = await crud_tiers.exists(db=db, name=tier_internal_dict["name"])
    if db_tier:
        raise DuplicateValueException("Tier Name not available")

    tier_internal = TierCreateInternal(**tier_internal_dict)
    created_tier = await crud_tiers.create(db=db, object=tier_internal, schema_to_select=TierRead)

    if created_tier is None:
        raise NotFoundException("Failed to create tier")

    return created_tier


@router.get("/tiers", response_model=PaginatedListResponse[TierRead])
async def read_tiers(
    request: Request, db: Annotated[AsyncSession, Depends(async_get_db)], page: int = 1, items_per_page: int = 10
) -> dict:
    tiers_data = await crud_tiers.get_multi(db=db, offset=compute_offset(page, items_per_page), limit=items_per_page)

    response: dict[str, Any] = paginated_response(crud_data=tiers_data, page=page, items_per_page=items_per_page)
    return response


@router.get("/tier/{name}", response_model=TierRead)
async def read_tier(request: Request, name: str, db: Annotated[AsyncSession, Depends(async_get_db)]) -> dict[str, Any]:
    db_tier = await crud_tiers.get(db=db, name=name, schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    return db_tier


@router.post("/tiers/{name}/purchase", response_model=TierPurchaseRead)
async def purchase_tier(
    request: Request,
    name: str,
    purchase: TierPurchaseRequest,
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> dict[str, Any]:
    db_tier = await crud_tiers.get(db=db, name=name, schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    now = datetime.now(UTC)
    expires_at = now + timedelta(days=30)
    subscription = UserTierSubscription(
        user_id=current_user["id"],
        tier_id=db_tier["id"],
        status=SubscriptionStatus.ACTIVE,
        payment_provider="mock",
        payment_reference=f"mock_{uuid4().hex}",
        amount=19.0 if db_tier["name"].lower() in {"pro", "premium"} else 0.0,
        currency="USD",
        started_at=now,
        expires_at=expires_at,
    )

    db.add(subscription)
    await crud_users.update(db=db, object={"tier_id": db_tier["id"]}, id=current_user["id"])
    await db.commit()
    await db.refresh(subscription)

    return {
        "message": f"Mock payment via {purchase.payment_method} completed",
        "subscription": UserTierSubscriptionRead(
            id=subscription.id,
            user_id=subscription.user_id,
            tier_id=subscription.tier_id,
            tier_name=db_tier["name"],
            status=subscription.status,
            payment_provider=subscription.payment_provider,
            payment_reference=subscription.payment_reference,
            amount=subscription.amount,
            currency=subscription.currency,
            started_at=subscription.started_at,
            expires_at=subscription.expires_at,
            created_at=subscription.created_at,
        ),
    }


@router.get("/tiers/me/subscription", response_model=UserTierSubscriptionRead | None)
async def read_my_tier_subscription(
    request: Request,
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> UserTierSubscriptionRead | None:
    user_tier = None
    if current_user.get("tier_id") is not None:
        user_tier = await crud_tiers.get(db=db, id=current_user["tier_id"], schema_to_select=TierRead)

    result = await db.execute(
        select(UserTierSubscription)
        .where(UserTierSubscription.user_id == current_user["id"])
        .order_by(desc(UserTierSubscription.created_at))
        .limit(1)
    )
    subscription = result.scalar_one_or_none()

    if user_tier and user_tier["name"].lower() in {"pro", "premium"}:
        if subscription and subscription.tier_id == current_user["tier_id"]:
            return UserTierSubscriptionRead(
                id=subscription.id,
                user_id=subscription.user_id,
                tier_id=subscription.tier_id,
                tier_name=user_tier["name"],
                status=subscription.status,
                payment_provider=subscription.payment_provider,
                payment_reference=subscription.payment_reference,
                amount=subscription.amount,
                currency=subscription.currency,
                started_at=subscription.started_at,
                expires_at=subscription.expires_at,
                created_at=subscription.created_at,
            )
        else:
            now_dt = datetime.now(UTC)
            return UserTierSubscriptionRead(
                id=0,
                user_id=current_user["id"],
                tier_id=user_tier["id"],
                tier_name=user_tier["name"],
                status=SubscriptionStatus.ACTIVE,
                payment_provider="admin",
                payment_reference=f"admin_{uuid4().hex}",
                amount=0.0,
                currency="USD",
                started_at=now_dt,
                expires_at=now_dt + timedelta(days=3650),
                created_at=now_dt,
            )

    if subscription is None or subscription.tier_id != current_user["tier_id"]:
        return None

    db_tier = await crud_tiers.get(db=db, id=subscription.tier_id, schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    return UserTierSubscriptionRead(
        id=subscription.id,
        user_id=subscription.user_id,
        tier_id=subscription.tier_id,
        tier_name=db_tier["name"],
        status=subscription.status,
        payment_provider=subscription.payment_provider,
        payment_reference=subscription.payment_reference,
        amount=subscription.amount,
        currency=subscription.currency,
        started_at=subscription.started_at,
        expires_at=subscription.expires_at,
        created_at=subscription.created_at,
    )


@router.post("/tiers/me/cancel", response_model=UserTierSubscriptionRead)
async def cancel_my_tier_subscription(
    request: Request,
    current_user: Annotated[dict, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(async_get_db)],
) -> Any:
    result = await db.execute(
        select(UserTierSubscription)
        .where(
            UserTierSubscription.user_id == current_user["id"],
            UserTierSubscription.status == SubscriptionStatus.ACTIVE,
        )
        .order_by(desc(UserTierSubscription.created_at))
        .limit(1)
    )
    subscription = result.scalar_one_or_none()
    if subscription is None:
        raise NotFoundException("No active subscription found")

    subscription.status = SubscriptionStatus.CANCELLED

    free_tier = await crud_tiers.get(db=db, name="free", schema_to_select=TierRead)
    if free_tier:
        await crud_users.update(db=db, object={"tier_id": free_tier["id"]}, id=current_user["id"])

    await db.commit()
    await db.refresh(subscription)

    db_tier = await crud_tiers.get(db=db, id=subscription.tier_id, schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    return UserTierSubscriptionRead(
        id=subscription.id,
        user_id=subscription.user_id,
        tier_id=subscription.tier_id,
        tier_name=db_tier["name"],
        status=subscription.status,
        payment_provider=subscription.payment_provider,
        payment_reference=subscription.payment_reference,
        amount=subscription.amount,
        currency=subscription.currency,
        started_at=subscription.started_at,
        expires_at=subscription.expires_at,
        created_at=subscription.created_at,
    )


@router.patch("/tier/{name}", dependencies=[Depends(get_current_superuser)])
async def patch_tier(
    request: Request, name: str, values: TierUpdate, db: Annotated[AsyncSession, Depends(async_get_db)]
) -> dict[str, str]:
    db_tier = await crud_tiers.get(db=db, name=name, schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    await crud_tiers.update(db=db, object=values, name=name)
    return {"message": "Tier updated"}


@router.delete("/tier/{name}", dependencies=[Depends(get_current_superuser)])
async def erase_tier(request: Request, name: str, db: Annotated[AsyncSession, Depends(async_get_db)]) -> dict[str, str]:
    db_tier = await crud_tiers.get(db=db, name=name, schema_to_select=TierRead)
    if db_tier is None:
        raise NotFoundException("Tier not found")

    await crud_tiers.delete(db=db, name=name)
    return {"message": "Tier deleted"}
