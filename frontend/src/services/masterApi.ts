import { authFetch } from './contractsApi';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface CategoryItem {
  id: number;
  name: string;
  parent_id: number | null;
  parent_name: string | null;
  sort_order: number;
  children_count: number;
}

export interface CategoryListResponse {
  items: CategoryItem[];
  total: number;
}

export const getCategories = async (
  page: number = 1,
  pageSize: number = 10
): Promise<CategoryListResponse> => {
  const res = await authFetch(
    `${API_BASE}/admin/master/categories?page=${page}&page_size=${pageSize}`
  );
  if (!res.ok) throw new Error('카테고리 목록을 불러오지 못했습니다.');
  return res.json();
};

export const getParentCategories = async (): Promise<CategoryItem[]> => {
  const res = await authFetch(`${API_BASE}/admin/master/categories/parents`);
  if (!res.ok) throw new Error('대분류 목록을 불러오지 못했습니다.');
  return res.json();
};

export const getCategoriesForSelect = async (
  page: number = 1,
  limit: number = 100
): Promise<CategoryListResponse> => {
  const res = await authFetch(
    `${API_BASE}/admin/master/categories?page=${page}&page_size=${limit}`
  );
  if (!res.ok) throw new Error('카테고리 목록을 불러오지 못했습니다.');
  return res.json();
};

export const createCategory = async (body: {
  name: string;
  parent_id?: number | null;
  sort_order?: number;
}): Promise<CategoryItem> => {
  const res = await authFetch(`${API_BASE}/admin/master/categories`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '카테고리 추가에 실패했습니다.');
  }
  return res.json();
};

export const updateCategory = async (
  categoryId: number,
  body: { name?: string; parent_id?: number | null; sort_order?: number }
): Promise<CategoryItem> => {
  const res = await authFetch(`${API_BASE}/admin/master/categories/${categoryId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '카테고리 수정에 실패했습니다.');
  }
  return res.json();
};

export const deleteCategory = async (categoryId: number): Promise<void> => {
  const res = await authFetch(`${API_BASE}/admin/master/categories/${categoryId}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '카테고리 삭제에 실패했습니다.');
  }
};

// === 언어 ===

export interface LanguageItem {
  id: number;
  code: string;
  name: string;
  sort_order: number;
}

export const getLanguages = async (): Promise<LanguageItem[]> => {
  const res = await authFetch(`${API_BASE}/admin/master/languages`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string | unknown[]; error?: string };
    const msg =
      typeof err.detail === 'string'
        ? err.detail
        : Array.isArray(err.detail)
          ? err.detail.map((e: { msg?: string }) => e?.msg).filter(Boolean).join(', ')
          : null;
    const fallback = res.status === 500 && err.error ? String(err.error) : `언어 목록을 불러오지 못했습니다. (${res.status})`;
    throw new Error(msg || fallback);
  }
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data as LanguageItem[];
};

export const createLanguage = async (body: { code: string; name: string; sort_order?: number }): Promise<LanguageItem> => {
  const res = await authFetch(`${API_BASE}/admin/master/languages`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '언어 추가에 실패했습니다.');
  }
  return res.json();
};

export const updateLanguage = async (
  languageId: number,
  body: { code?: string; name?: string; sort_order?: number }
): Promise<LanguageItem> => {
  const res = await authFetch(`${API_BASE}/admin/master/languages/${languageId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '언어 수정에 실패했습니다.');
  }
  return res.json();
};

export const deleteLanguage = async (languageId: number): Promise<void> => {
  const res = await authFetch(`${API_BASE}/admin/master/languages/${languageId}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '언어 삭제에 실패했습니다.');
  }
};

// === 변경이력 ===

export interface ChangeLogItem {
  id: number;
  entity_type: string;
  entity_id: number | null;
  action: string;
  field_name: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}

export const getChangeLogs = async (params: {
  entity_type?: string;
  page?: number;
  page_size?: number;
}): Promise<{ items: ChangeLogItem[]; total: number }> => {
  const sp = new URLSearchParams();
  if (params.entity_type) sp.set('entity_type', params.entity_type);
  if (params.page != null) sp.set('page', String(params.page));
  if (params.page_size != null) sp.set('page_size', String(params.page_size));
  const qs = sp.toString();
  const res = await authFetch(`${API_BASE}/admin/master/change-logs${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error('변경이력을 불러오지 못했습니다.');
  return res.json();
};
