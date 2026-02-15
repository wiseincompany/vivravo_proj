// Vite 프록시를 통해 /api로 시작하는 요청이 자동으로 백엔드로 전달됨
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface SubscriptionPlan {
  id: number;
  name: string;
  plan_type: 'monthly' | 'yearly';
  price: number;
  duration_months: number;
  description?: string;
  features?: string[];
}

export interface SubscriptionPlansResponse {
  plans: SubscriptionPlan[];
}

export interface MySubscriptionResponse {
  has_subscription: boolean;
  subscription?: {
    id: number;
    plan_type: string;
    status: string;
    started_at: string;
    expires_at: string;
    next_renewal_date?: string;
    auto_renew: boolean;
  };
}

/** 결제 내역 한 건 (결제 완료 여부 확인용) */
export interface PaymentHistoryItem {
  id: number;
  user_id: number;
  subscription_id: number | null;
  imp_uid: string;
  merchant_uid: string;
  amount: number;
  status: string;
  payment_method: string | null;
  pg_provider: string | null;
  card_name: string | null;
  paid_at: string | null;
  created_at: string;
}

/**
 * 구독 플랜 목록 조회
 */
export const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  try {
    const response = await fetch(`${API_BASE_URL}/subscriptions/plans`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch subscription plans');
    }

    const data: SubscriptionPlansResponse = await response.json();
    return data.plans;
  } catch (error: any) {
    console.error('Error fetching subscription plans:', error);
    throw error;
  }
};

/**
 * 내 구독 정보 조회
 */
export const getMySubscription = async (): Promise<MySubscriptionResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const response = await fetch(`${API_BASE_URL}/subscriptions/my-subscription`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch subscription');
    }

    const data: MySubscriptionResponse = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error fetching subscription:', error);
    throw error;
  }
};

/**
 * 내 결제 내역 조회 (결제 완료 여부 확인용)
 */
export const getMyPaymentHistory = async (): Promise<PaymentHistoryItem[]> => {
  const token = localStorage.getItem('access_token');
  if (!token) {
    throw new Error('No access token');
  }

  const response = await fetch(`${API_BASE_URL}/payments/my-history`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to fetch payment history');
  }

  const data: PaymentHistoryItem[] = await response.json();
  return data;
};
