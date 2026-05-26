from fastcrud import FastCRUD
from datetime import datetime

from ..models.user_tier_subscription import UserTierSubscription
from ..models.enums import SubscriptionStatus
from ..schemas.user_tier_subscription import UserTierSubscriptionRead
from pydantic import BaseModel


class UserTierSubscriptionCreateInternal(BaseModel):
    user_id: int
    tier_id: int
    status: SubscriptionStatus
    payment_provider: str
    payment_reference: str
    amount: float
    currency: str
    started_at: datetime
    expires_at: datetime


class UserTierSubscriptionUpdateInternal(BaseModel):
    status: SubscriptionStatus | None = None
    updated_at: datetime | None = None


class UserTierSubscriptionDelete(BaseModel):
    pass


CRUDUserTierSubscription = FastCRUD[
    UserTierSubscription,
    UserTierSubscriptionCreateInternal,
    UserTierSubscriptionUpdateInternal,
    UserTierSubscriptionUpdateInternal,
    UserTierSubscriptionDelete,
    UserTierSubscriptionRead,
]
crud_user_tier_subscriptions = CRUDUserTierSubscription(UserTierSubscription)
