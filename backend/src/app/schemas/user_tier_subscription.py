from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, Field

from ..models.enums import SubscriptionStatus


class TierPurchaseRequest(BaseModel):
    payment_method: Annotated[str, Field(default="mock_card", max_length=30)] = "mock_card"


class UserTierSubscriptionRead(BaseModel):
    id: int
    user_id: int
    tier_id: int
    tier_name: str
    status: SubscriptionStatus
    payment_provider: str
    payment_reference: str
    amount: float
    currency: str
    started_at: datetime
    expires_at: datetime
    created_at: datetime


class TierPurchaseRead(BaseModel):
    message: str
    subscription: UserTierSubscriptionRead
