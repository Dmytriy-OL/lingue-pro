export interface Tier {
  id: number;
  name: string;
  created_at?: string;
}

export type SubscriptionStatus = "active" | "expired" | "cancelled";

export interface TierSubscription {
  id: number;
  user_id: number;
  tier_id: number;
  tier_name: string;
  status: SubscriptionStatus;
  payment_provider: string;
  payment_reference: string;
  amount: number;
  currency: string;
  started_at: string;
  expires_at: string;
  created_at: string;
}

export interface TierPurchaseResponse {
  message: string;
  subscription: TierSubscription;
}
