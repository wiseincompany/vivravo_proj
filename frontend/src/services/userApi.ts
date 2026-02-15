import { authFetch } from './contractsApi';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/** 마이페이지 프로필 상세 (GET /users/me) */
export interface ProfileResponse {
  id: number;
  email: string | null;
  username: string;
  role: string;
  is_adult_verified: boolean;
  is_active: boolean;
  has_active_subscription: boolean;
  phone_number: string | null;
  birth_date: string | null; // YYYY-MM-DD
  gender: string | null;
}

/** 프로필 수정 요청 (PUT /users/me) */
export interface ProfileUpdateRequest {
  username?: string;
  profile_image_url?: string | null;
  phone_number?: string | null;
  birth_date?: string | null; // YYYY-MM-DD
  gender?: string | null;
}

export const getProfile = async (): Promise<ProfileResponse> => {
  const res = await authFetch(`${API_BASE}/users/me`);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(typeof data.detail === 'string' ? data.detail : '프로필 조회에 실패했습니다.');
  }
  return res.json();
};

export const updateProfile = async (body: ProfileUpdateRequest): Promise<ProfileResponse> => {
  const res = await authFetch(`${API_BASE}/users/me`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(typeof data.detail === 'string' ? data.detail : '프로필 수정에 실패했습니다.');
  }
  return res.json();
};

export interface AdultVerificationRequest {
  birth_date?: string; // YYYY-MM-DD
  verification_method?: string;
}

export interface AdultVerificationResponse {
  success: boolean;
  is_adult_verified: boolean;
  message?: string;
}

/**
 * 성인인증 (만 19세 이상 확인). 생년월일로 검증 후 인증 처리.
 * birth_date 미입력 시 회원 정보의 생년월일 사용.
 */
export const requestAdultVerification = async (
  body: AdultVerificationRequest = {}
): Promise<AdultVerificationResponse> => {
  const res = await authFetch(`${API_BASE}/users/adult-verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      birth_date: body.birth_date || undefined,
      verification_method: body.verification_method || 'birth_date',
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = typeof data.detail === 'string' ? data.detail : '성인 인증에 실패했습니다.';
    throw new Error(detail);
  }
  return res.json();
};
