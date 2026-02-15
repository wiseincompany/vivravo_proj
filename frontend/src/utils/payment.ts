/**
 * PortOne 결제창 유틸리티 (V1/V2 호환)
 * - V2: channelKey 사용 (권장, PortOne 콘솔 [채널 관리]에서 확인)
 * - V1: pg 사용 (deprecated, "PG사코드.상점ID" 형식)
 * @see https://developers.portone.io/docs/ko/sdk/javascript-sdk/payrq
 */

// PortOne SDK 타입 선언
declare global {
  interface Window {
    IMP: {
      init: (merchantId: string) => void;
      request_pay: (
        params: PortOneRequestPayParams,
        callback: (response: PortOnePaymentResponse) => void
      ) => void;
    };
  }
}

/** PortOne 결제 요청 파라미터 (V2: channelKey, V1: pg) */
export interface PortOneRequestPayParams {
  /** V2 권장: 채널키. PortOne 콘솔 [결제 연동]-[채널 관리]에서 확인 */
  channelKey?: string;
  /** V1 deprecated: PG사코드.상점ID 형식. channelKey가 있으면 무시됨 */
  pg?: string;
  /** 결제수단 (card, trans, vbank, phone, kakaopay, naverpay 등) */
  pay_method: string;
  /** 가맹점 주문번호 (40Byte 이내, 매 결제마다 고유) */
  merchant_uid: string;
  /** 결제대상 제품명 (16byte 이내) */
  name: string;
  /** 결제금액 (숫자 타입) */
  amount: number;
  /** 결제통화 (KRW, USD, EUR, JPY) */
  currency?: string;
  /** 결제창 언어 (ko, en) */
  language?: string;
  /** 주문자명 */
  buyer_name?: string;
  /** 주문자 연락처 (일부 PG 필수) */
  buyer_tel?: string;
  /** 주문자 이메일 (일부 PG 필수) */
  buyer_email?: string;
  /** 주문자 주소 */
  buyer_addr?: string;
  /** 주문자 우편번호 */
  buyer_postcode?: string;
  /** 면세금액 */
  tax_free?: number;
  /** 부가세 (일부 PG) */
  vat_amount?: number;
  /** 사용자 정의 데이터 (결제응답 echo로 반환) */
  custom_data?: Record<string, unknown>;
  /** 가상계좌 입금기한 (YYYYMMDDhhmm) */
  vbank_due?: string;
  /** 모바일 결제완료 후 리다이렉트 URL */
  m_redirect_url?: string;
}

/** PortOne 결제 응답 */
export interface PortOnePaymentResponse {
  success: boolean;
  imp_uid?: string;
  merchant_uid?: string;
  error_msg?: string;
  error_code?: string;
  paid_amount?: number;
  apply_num?: string;
  pg_provider?: string;
  pg_tid?: string;
  card_name?: string;
  card_number?: string;
}

const PORTONE_MERCHANT_ID = import.meta.env.VITE_PORTONE_MERCHANT_ID || '';
/** V2 권장: 채널키. 설정 시 pg 대신 사용 */
const PORTONE_CHANNEL_KEY = import.meta.env.VITE_PORTONE_CHANNEL_KEY || '';
const PORTONE_PG_RAW = import.meta.env.VITE_PORTONE_PG || 'html5_inicis';
const PORTONE_PG_STORE_ID = import.meta.env.VITE_PORTONE_PG_STORE_ID || '';
const PORTONE_PG =
  PORTONE_PG_RAW.includes('.') ? PORTONE_PG_RAW : PORTONE_PG_STORE_ID ? `${PORTONE_PG_RAW}.${PORTONE_PG_STORE_ID}` : PORTONE_PG_RAW;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const isValidPortOneMerchantId = (merchantId: string): boolean => {
  // PortOne: V1 "imp_xxxxx", "impxxxxx", "iamport00m"(테스트) 등, V2 "store-xxxxxxxx-..."
  if (/^imp_[a-zA-Z0-9]+$/.test(merchantId)) return true;
  if (/^imp[a-zA-Z0-9]+$/.test(merchantId)) return true;
  if (/^iamport[a-zA-Z0-9]+$/.test(merchantId)) return true;
  if (/^store-[a-f0-9-]{36}$/i.test(merchantId)) return true;
  return false;
};

/**
 * PortOne V1 SDK 초기화
 * 가맹점 식별코드(imp_xxxxx)로 IMP 객체 초기화
 */
export const initPortOne = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (!window.IMP) {
    console.warn('PortOne V1 SDK is not loaded. Check script tag in index.html');
    return false;
  }
  if (!PORTONE_MERCHANT_ID) {
    console.warn('VITE_PORTONE_MERCHANT_ID is not configured');
    return false;
  }
  if (!isValidPortOneMerchantId(PORTONE_MERCHANT_ID)) {
    console.warn(
      `[PortOne] Invalid merchantId: "${PORTONE_MERCHANT_ID}". ` +
        'Use PortOne console value: "imp_..." or "store-..." format.'
    );
    return false;
  }
  window.IMP.init(PORTONE_MERCHANT_ID);
  return true;
};

/**
 * PortOne V1 결제창 호출 (범용)
 * @param params 결제 요청 파라미터
 * @param onSuccess 결제 성공 시 imp_uid, merchant_uid 전달
 * @param onFail 결제 실패 시 error_msg 전달
 */
export const requestPaymentV1 = (
  params: PortOneRequestPayParams,
  onSuccess?: (imp_uid: string, merchant_uid: string) => void | Promise<void>,
  onFail?: (errorMsg: string) => void
): void => {
  if (typeof window === 'undefined' || !window.IMP) {
    onFail?.('PortOne SDK is not loaded');
    return;
  }

  if (!PORTONE_MERCHANT_ID) {
    onFail?.('PortOne Merchant ID is not configured');
    return;
  }

  if (!isValidPortOneMerchantId(PORTONE_MERCHANT_ID)) {
    onFail?.(
      `PortOne Merchant ID가 올바르지 않습니다. (현재: "${PORTONE_MERCHANT_ID}") ` +
        'VITE_PORTONE_MERCHANT_ID에 PortOne 콘솔의 가맹점 식별코드(imp_... 또는 store-...)를 설정해주세요.'
    );
    return;
  }

  window.IMP.init(PORTONE_MERCHANT_ID);

  // 채널키 필수. pg는 SDK가 store 기본값(nice_v2 등)을 넣어 오류 나는 경우가 있으므로, 유효한 pg가 있으면 함께 넘겨 덮어씀
  if (!PORTONE_CHANNEL_KEY) {
    onFail?.(
      '결제 채널키가 필요합니다. PortOne 콘솔 [결제 연동] → [채널 관리]에서 채널키를 복사해 .env_local에 VITE_PORTONE_CHANNEL_KEY=채널키 로 넣은 뒤 개발 서버를 재시작해 주세요.'
    );
    return;
  }

  const pgRaw = String(PORTONE_PG_RAW).trim();
  // pg: "PG사코드.상점ID" 또는 단일 코드(nice_v2, inicis_v2 등) 모두 허용
  const hasValidPg = pgRaw.length > 0;

  const payParams: Record<string, unknown> = {
    pay_method: params.pay_method,
    merchant_uid: params.merchant_uid,
    name: params.name,
    amount: params.amount,
    currency: params.currency ?? 'KRW',
    language: params.language ?? 'ko',
    channelKey: PORTONE_CHANNEL_KEY,
    ...(params.buyer_name && { buyer_name: params.buyer_name }),
    ...(params.buyer_email && { buyer_email: params.buyer_email }),
    ...(params.buyer_tel && { buyer_tel: params.buyer_tel }),
  };
  // "등록된 PG 설정 정보가 없습니다" 방지: pg 전달 (VITE_PORTONE_PG: PG사코드 또는 PG사코드.상점ID)
  if (hasValidPg) {
    payParams.pg = PORTONE_PG;
  } else if (PORTONE_CHANNEL_KEY) {
    onFail?.(
      'PG 설정이 필요합니다. .env_local에 VITE_PORTONE_PG=PG사코드(예: inicis_v2, nice_v2 또는 PG사.상점ID)를 설정한 뒤 개발 서버를 재시작하세요.'
    );
    return;
  }

  window.IMP.request_pay(
    payParams as unknown as PortOneRequestPayParams,
    async (response) => {
      if (response.success && response.imp_uid && response.merchant_uid) {
        try {
          await onSuccess?.(response.imp_uid, response.merchant_uid);
        } catch (err) {
          console.error('Payment success callback error:', err);
          onFail?.(err instanceof Error ? err.message : '결제 완료 처리 중 오류가 발생했습니다.');
        }
      } else {
        const errorMsg = response.error_msg || response.error_code || '결제에 실패했습니다.';
        onFail?.(errorMsg);
      }
    }
  );
};

/**
 * 구독 플랜 타입
 */
export interface SubscriptionPlan {
  id: number;
  name: string;
  plan_type: 'monthly' | 'yearly';
  price: number;
  duration_months: number;
  description?: string;
  features?: string[];
}

/**
 * 구독 결제 요청 (V1 결제창)
 * 결제 성공 시 백엔드 /api/v1/payments/verify 호출하여 검증 및 구독 활성화
 */
export const requestPayment = async (
  plan: SubscriptionPlan,
  userInfo?: {
    email?: string;
    name?: string;
    phone?: string;
  }
): Promise<{
  success: boolean;
  imp_uid?: string;
  merchant_uid?: string;
  error?: string;
}> => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.IMP) {
      resolve({ success: false, error: 'PortOne SDK is not loaded' });
      return;
    }

    if (!PORTONE_MERCHANT_ID) {
      resolve({ success: false, error: 'PortOne Merchant ID is not configured' });
      return;
    }

    // initPortOne()은 SubscriptionPage에서 호출하지만, 결제 호출 자체에서도 방어적으로 한 번 더 검증
    if (!isValidPortOneMerchantId(PORTONE_MERCHANT_ID)) {
      resolve({
        success: false,
        error:
          `PortOne Merchant ID가 올바르지 않습니다. (현재: "${PORTONE_MERCHANT_ID}") ` +
          'VITE_PORTONE_MERCHANT_ID에 PortOne 콘솔의 가맹점 식별코드(imp_... 또는 store-...)를 설정해주세요.',
      });
      return;
    }

    const timestamp = Date.now();
    const merchant_uid = `subscription_${plan.plan_type}_${timestamp}`;

    requestPaymentV1(
      {
        pay_method: 'card',
        merchant_uid,
        name: `${plan.name} 구독`,
        amount: plan.price,
        buyer_email: userInfo?.email,
        buyer_name: userInfo?.name,
        buyer_tel: userInfo?.phone,
      },
      async (imp_uid, merchant_uid_result) => {
        try {
          const token = localStorage.getItem('access_token');
          if (!token) {
            resolve({ success: false, error: '로그인이 필요합니다.' });
            return;
          }

          const queryParams = new URLSearchParams({
            imp_uid,
            merchant_uid: merchant_uid_result,
          });

          const verifyResponse = await fetch(
            `${API_BASE_URL}/payments/verify?${queryParams.toString()}`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (!verifyResponse.ok) {
            const errorData = await verifyResponse.json().catch(() => ({}));
            const detail = Array.isArray(errorData.detail)
              ? errorData.detail[0]?.msg ?? errorData.detail
              : typeof errorData.detail === 'string'
                ? errorData.detail
                : '결제 검증에 실패했습니다.';
            resolve({ success: false, error: detail });
            return;
          }

          await verifyResponse.json();
          resolve({ success: true, imp_uid, merchant_uid: merchant_uid_result });
        } catch (error) {
          console.error('Payment verification error:', error);
          resolve({
            success: false,
            error: error instanceof Error ? error.message : '결제 검증에 실패했습니다.',
          });
        }
      },
      (errorMsg) => resolve({ success: false, error: errorMsg })
    );
  });
};
