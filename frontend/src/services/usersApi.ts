import { authFetch } from './contractsApi';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface AdminUserListItem {
  id: number;
  email: string | null;
  username: string;
  role: string;
  is_active: boolean;
  is_adult_verified: boolean;
  has_active_subscription: boolean;
  social_provider: string | null;
  last_login_at: string | null;
  created_at: string;
}

export interface AdminUserListResponse {
  items: AdminUserListItem[];
  total: number;
}

export interface AdminUserUpdateBody {
  is_active?: boolean;
  role?: string;
}

const buildQuery = (params: Record<string, string | number | boolean | undefined>): string => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) search.set(k, String(v));
  });
  const q = search.toString();
  return q ? `?${q}` : '';
};

/**
 * 관리자 회원 목록 조회 (페이지네이션, 검색, 필터)
 */
export const getAdminUsers = async (params: {
  page?: number;
  page_size?: number;
  search?: string;
  role?: string;
  is_active?: boolean;
}): Promise<AdminUserListResponse> => {
  const query = buildQuery({
    page: params.page ?? 1,
    page_size: params.page_size ?? 20,
    search: params.search?.trim() || undefined,
    role: params.role || undefined,
    is_active: params.is_active,
  });
  const res = await authFetch(`${API_BASE}/admin/users${query}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '회원 목록을 불러오지 못했습니다.');
  }
  return res.json();
};

/**
 * 관리자 회원 단건 조회
 */
export const getAdminUser = async (userId: number): Promise<AdminUserListItem> => {
  const res = await authFetch(`${API_BASE}/admin/users/${userId}`);
  if (!res.ok) {
    if (res.status === 404) throw new Error('회원을 찾을 수 없습니다.');
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '회원 정보를 불러오지 못했습니다.');
  }
  return res.json();
};

/**
 * 관리자 회원 수정 (활성 여부, 역할)
 */
export const updateAdminUser = async (
  userId: number,
  body: AdminUserUpdateBody
): Promise<AdminUserListItem> => {
  const res = await authFetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '회원 수정에 실패했습니다.');
  }
  return res.json();
};
