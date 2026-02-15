const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
import { authFetch } from './contractsApi';

export interface Banner {
  id: number;
  title: string;
  description: string | null;
  image_url: string;
  link: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** 공개: 활성 배너 목록 (비로그인 포함) */
export const getBanners = async (): Promise<Banner[]> => {
  const res = await fetch(`${API_BASE}/banners`);
  if (!res.ok) throw new Error('배너를 불러올 수 없습니다.');
  return res.json();
};

/** 관리자: 배너 전체 목록 */
export const listBanners = async (): Promise<Banner[]> => {
  const res = await authFetch(`${API_BASE}/admin/banners`);
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || '배너 목록 조회 실패');
  }
  return res.json();
};

/** 관리자: 배너 등록 */
export const createBanner = async (body: {
  title: string;
  description?: string | null;
  image_url: string;
  link?: string | null;
  sort_order?: number;
  is_active?: boolean;
}): Promise<Banner> => {
  const res = await authFetch(`${API_BASE}/admin/banners`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || '배너 등록 실패');
  }
  return res.json();
};

/** 관리자: 배너 수정 */
export const updateBanner = async (
  id: number,
  body: Partial<{ title: string; description: string | null; image_url: string; link: string | null; sort_order: number; is_active: boolean }>
): Promise<Banner> => {
  const res = await authFetch(`${API_BASE}/admin/banners/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || '배너 수정 실패');
  }
  return res.json();
};

/** 관리자: 배너 삭제 */
export const deleteBanner = async (id: number): Promise<void> => {
  const res = await authFetch(`${API_BASE}/admin/banners/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || '배너 삭제 실패');
  }
};
