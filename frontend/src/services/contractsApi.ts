import { refreshAccessToken } from './authApi';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/**
 * 인증이 필요한 API 요청. 401 시 토큰 갱신 후 1회 재시도
 */
export const authFetch = async (url: string, options: RequestInit & { skipRetry?: boolean } = {}): Promise<Response> => {
  const { skipRetry, ...fetchOptions } = options;
  const isFormData = fetchOptions.body instanceof FormData;
  const baseHeaders = getAuthHeaders() as Record<string, string>;
  const headers = isFormData ? (baseHeaders.Authorization ? { Authorization: baseHeaders.Authorization } : {}) : baseHeaders;
  const mergedHeaders = { ...headers, ...(fetchOptions.headers as Record<string, string>) };
  const res = await fetch(url, {
    ...fetchOptions,
    headers: mergedHeaders,
  });

  if (res.status === 401 && !skipRetry) {
    try {
      await refreshAccessToken();
      const retryBase = getAuthHeaders() as Record<string, string>;
      const retryHeaders = isFormData ? (retryBase.Authorization ? { Authorization: retryBase.Authorization } : {}) : retryBase;
      return fetch(url, {
        ...fetchOptions,
        headers: { ...retryHeaders, ...(fetchOptions.headers as Record<string, string>) },
      });
    } catch {
      throw new Error('로그인이 만료되었습니다. 다시 로그인해주세요.');
    }
  }

  return res;
};

export interface Publisher {
  id: number;
  cp_name: string;
  imprint?: string;
  publisher_name_ko?: string;
  publisher_name_en?: string;
  business_number?: string;
  settlement_publisher_name?: string;
  invoice_email?: string;
  bank_name?: string;
  bank_account?: string;
  settlement_contact_name?: string;
  settlement_contact_phone?: string;
  settlement_contact_email?: string;
  contract_contact_name?: string;
  contract_contact_phone?: string;
  contract_contact_email?: string;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthorOption {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  bio?: string;
  is_active?: boolean;
  created_at?: string;
}

export interface ContractInfo {
  id: number;
  start_date: string;
  end_date: string;
  base_years?: number;
  extension_years?: number;
  status: string;
  contract_type?: string;
  platform_info?: string;
  launch_status?: string;
  launch_date?: string;
  /** 정산 (AL~AP): MG, RS(%), 수출(%), 2차판권(%), 기타 배분 */
  mg?: string;
  rs_percent?: string;
  export_percent?: string;
  secondary_rights_percent?: string;
  other_percent?: string;
  updated_at: string;
}

export interface WorkAuthorInput {
  author_id: number;
  role: string;
}

export interface WorkListItem {
  id: number;
  title_ko: string;
  format: string;
  format_label: string;
  publisher_name?: string;
  contract?: ContractInfo;
  authors?: string;
  updated_at: string;
}

export interface WorkDetail {
  id: number;
  title_ko: string;
  format: string;
  country: string;
  languages: string;
  genre?: string;
  category?: string;
  is_adult: boolean;
  publication_type?: string;
  total_volumes?: number;
  total_episodes?: number;
  subtitle?: string;
  logline?: string;
  description?: string;
  keywords?: string;
  first_publish_date?: string;
  isbn?: string;
  isbn_uci?: string;
  free_episodes?: number;
  shorts_consent: boolean;
  events_info?: string;
  publisher_id?: number;
  publisher?: Publisher;
  contract?: ContractInfo & { id: number };
  work_authors: Array<{ id: number; author_id: number; author_name?: string; role: string }>;
  original_publisher_match?: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkCreatePayload {
  title_ko: string;
  format: string;
  country: string;
  languages: string;
  genre?: string;
  category?: string;
  is_adult?: boolean;
  publication_type?: string;
  total_volumes?: number;
  total_episodes?: number;
  subtitle?: string;
  logline?: string;
  description?: string;
  keywords?: string;
  first_publish_date?: string;
  isbn?: string;
  isbn_uci?: string;
  free_episodes?: number;
  shorts_consent?: boolean;
  events_info?: string;
  original_publisher_match?: boolean;
  publisher_id?: number;
  work_authors: WorkAuthorInput[];
  contract: {
    start_date: string;
    end_date: string;
    base_years?: number;
    extension_years?: number;
    status?: string;
    contract_type?: string;
    platform_info?: string;
    launch_status?: string;
    launch_date?: string;
    /** 정산 (AL~AP) */
    mg?: string;
    rs_percent?: string;
    export_percent?: string;
    secondary_rights_percent?: string;
    other_percent?: string;
  };
}

export interface PublisherListResponse {
  items: Publisher[];
  total: number;
}

export const getPublishers = async (params?: {
  search?: string;
  skip?: number;
  limit?: number;
}): Promise<PublisherListResponse> => {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.skip != null) searchParams.set('skip', String(params.skip));
  if (params?.limit != null) searchParams.set('limit', String(params.limit));
  const qs = searchParams.toString();
  const res = await authFetch(`${API_BASE}/admin/contracts/publishers${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

/** 출판사 전체 목록 (드롭다운용, 최대 500건) */
export const getAllPublishers = async (search?: string): Promise<Publisher[]> => {
  const data = await getPublishers({ search, skip: 0, limit: 500 });
  return data.items;
};

export interface PublisherCreatePayload {
  cp_name: string;
  is_active?: boolean;
  imprint?: string;
  publisher_name_ko?: string;
  publisher_name_en?: string;
  business_number?: string;
  settlement_publisher_name?: string;
  invoice_email?: string;
  bank_name?: string;
  bank_account?: string;
  settlement_contact_name?: string;
  settlement_contact_phone?: string;
  settlement_contact_email?: string;
  contract_contact_name?: string;
  contract_contact_phone?: string;
  contract_contact_email?: string;
}

export const createPublisher = async (payload: PublisherCreatePayload): Promise<Publisher> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/publishers`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '출판사 등록에 실패했습니다.');
  }
  return res.json();
};

export interface PublisherUpdatePayload {
  cp_name?: string;
  imprint?: string;
  publisher_name_ko?: string;
  publisher_name_en?: string;
  business_number?: string;
  settlement_publisher_name?: string;
  invoice_email?: string;
  bank_name?: string;
  bank_account?: string;
  settlement_contact_name?: string;
  settlement_contact_phone?: string;
  settlement_contact_email?: string;
  contract_contact_name?: string;
  contract_contact_phone?: string;
  contract_contact_email?: string;
}

export const updatePublisher = async (publisherId: number, payload: PublisherUpdatePayload): Promise<Publisher> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/publishers/${publisherId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '출판사 수정에 실패했습니다.');
  }
  return res.json();
};

export const updatePublisherStatus = async (publisherId: number, isActive: boolean): Promise<Publisher> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/publishers/${publisherId}/status?is_active=${isActive}`, {
    method: 'PATCH',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '상태 변경에 실패했습니다.');
  }
  return res.json();
};

export const deletePublisher = async (publisherId: number): Promise<void> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/publishers/${publisherId}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '출판사 삭제에 실패했습니다.');
  }
};

export interface AuthorListResponse {
  items: AuthorOption[];
  total: number;
}

export const getAuthors = async (params?: {
  search?: string;
  skip?: number;
  limit?: number;
}): Promise<AuthorListResponse> => {
  const sp = new URLSearchParams();
  if (params?.search) sp.set('search', params.search);
  if (params?.skip != null) sp.set('skip', String(params.skip));
  if (params?.limit != null) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const res = await authFetch(`${API_BASE}/admin/contracts/authors${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export interface AuthorCreatePayload {
  name: string;
  email?: string;
  phone?: string;
  bio?: string;
  is_active?: boolean;
}

export const createAuthor = async (payload: AuthorCreatePayload): Promise<AuthorOption & { message?: string }> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/authors`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '작가 등록에 실패했습니다.');
  }
  return res.json();
};

export const updateAuthorStatus = async (authorId: number, isActive: boolean): Promise<{ id: number; is_active: boolean; message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/authors/${authorId}/status?is_active=${isActive}`, {
    method: 'PATCH',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '상태 변경에 실패했습니다.');
  }
  return res.json();
};

export interface AuthorUpdatePayload {
  name?: string;
  email?: string;
  phone?: string;
  bio?: string;
  is_active?: boolean;
}

export const updateAuthor = async (authorId: number, payload: AuthorUpdatePayload): Promise<AuthorOption & { message?: string }> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/authors/${authorId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(typeof err.detail === 'string' ? err.detail : '작가 수정에 실패했습니다.');
  }
  return res.json();
};

export const deleteAuthor = async (authorId: number): Promise<void> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/authors/${authorId}`, { method: 'DELETE' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(typeof err.detail === 'string' ? err.detail : '작가 삭제에 실패했습니다.');
  }
};

export interface WorkListResponse {
  items: WorkListItem[];
  total: number;
}

export const getWorks = async (params: {
  search?: string;
  status_filter?: string;
  skip?: number;
  limit?: number;
}): Promise<WorkListResponse> => {
  const sp = new URLSearchParams();
  if (params.search) sp.set('search', params.search);
  if (params.status_filter) sp.set('status_filter', params.status_filter);
  if (params.skip != null) sp.set('skip', String(params.skip));
  if (params.limit != null) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const res = await authFetch(`${API_BASE}/admin/contracts/works${qs ? `?${qs}` : ''}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const message =
      typeof err?.detail === 'string'
        ? err.detail
        : Array.isArray(err?.detail)
          ? err.detail.map((e: { msg?: string }) => e?.msg).filter(Boolean).join(', ') || res.statusText
          : res.status === 401
            ? '로그인이 필요합니다.'
            : res.status === 403
              ? '권한이 없습니다. 관리자로 로그인해 주세요.'
              : '계약 목록을 불러오지 못했습니다.';
    throw new Error(message);
  }
  return res.json();
};

export const getWork = async (workId: number): Promise<WorkDetail> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works/${workId}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const createWork = async (payload: WorkCreatePayload): Promise<{ id: number; message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '작품 등록에 실패했습니다.');
  }
  return res.json();
};

export interface WorkUpdatePayload {
  work_authors?: WorkAuthorInput[];
  title_ko?: string;
  format?: string;
  country?: string;
  languages?: string;
  genre?: string;
  category?: string;
  is_adult?: boolean;
  publication_type?: string;
  total_volumes?: number;
  total_episodes?: number;
  subtitle?: string;
  logline?: string;
  description?: string;
  keywords?: string;
  first_publish_date?: string;
  isbn?: string;
  isbn_uci?: string;
  free_episodes?: number;
  shorts_consent?: boolean;
  events_info?: string;
  original_publisher_match?: boolean;
  publisher_id?: number;
}

export const updateWork = async (workId: number, payload: WorkUpdatePayload): Promise<{ id: number; message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works/${workId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(typeof err.detail === 'string' ? err.detail : err.detail?.[0]?.msg || '작품 수정에 실패했습니다.');
  }
  return res.json();
};

export const deleteWork = async (workId: number): Promise<void> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works/${workId}`, { method: 'DELETE' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(typeof err.detail === 'string' ? err.detail : '작품 삭제에 실패했습니다.');
  }
};

export interface ContractUpdatePayload {
  start_date?: string;
  end_date?: string;
  base_years?: number;
  extension_years?: number;
  status?: string;
  contract_type?: string;
  platform_info?: string;
  launch_status?: string;
  launch_date?: string;
  /** 정산 (AL~AP) */
  mg?: string;
  rs_percent?: string;
  export_percent?: string;
  secondary_rights_percent?: string;
  other_percent?: string;
}

export const updateContract = async (workId: number, payload: ContractUpdatePayload): Promise<{ message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works/${workId}/contract`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(typeof err.detail === 'string' ? err.detail : err.detail?.[0]?.msg || '계약 수정에 실패했습니다.');
  }
  return res.json();
};

export interface TablePreview {
  columns: string[];
  rows: Record<string, string>[];
  count: number;
}

export interface BulkUploadPreviewResponse {
  message: string;
  tables: Record<string, TablePreview>;
  total_rows: number;
}

export const bulkUploadPreview = async (file: File): Promise<BulkUploadPreviewResponse> => {
  const form = new FormData();
  form.append('excel_file', file);
  const res = await authFetch(`${API_BASE}/admin/contracts/works/bulk-upload/preview`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '엑셀 파싱에 실패했습니다.');
  }
  return res.json();
};

export const bulkUploadWorks = async (file: File): Promise<{ created_count: number; error_count: number; errors: string[] }> => {
  const form = new FormData();
  form.append('excel_file', file);
  const res = await authFetch(`${API_BASE}/admin/contracts/works/bulk-upload`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '엑셀 업로드에 실패했습니다.');
  }
  return res.json();
};

export const downloadWorkTemplate = async (): Promise<Blob> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works/excel-template`);
  if (!res.ok) throw new Error('템플릿 다운로드에 실패했습니다.');
  return res.blob();
};

// === 계약 알림 (DB 테이블 연동) ===
// contract_notification_prefs: getNotificationPrefs, getNotificationPref, updateNotificationPref
// contract_email_templates: getNotificationTemplates, updateNotificationTemplate
// contract_notification_logs: getNotificationLogs

export interface ContractNotificationPrefItem {
  work_id: number;
  notify_30: boolean;
  notify_90: boolean;
  email: string | null;
  updated_at: string;
}

export const getNotificationPrefs = async (workIds?: number[]): Promise<ContractNotificationPrefItem[]> => {
  const qs = workIds?.length ? `?work_ids=${workIds.join(',')}` : '';
  const res = await authFetch(`${API_BASE}/admin/contracts/notification-prefs${qs}`);
  if (!res.ok) throw new Error('알림 설정 목록을 불러오지 못했습니다.');
  return res.json();
};

export const getNotificationPref = async (workId: number): Promise<ContractNotificationPrefItem> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works/${workId}/notification-pref`);
  if (!res.ok) throw new Error('알림 설정을 불러오지 못했습니다.');
  return res.json();
};

export const updateNotificationPref = async (
  workId: number,
  body: { notify_30?: boolean; notify_90?: boolean; email?: string | null }
): Promise<ContractNotificationPrefItem> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/works/${workId}/notification-pref`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '알림 설정 저장에 실패했습니다.');
  }
  return res.json();
};

export interface NotificationTemplatesResponse {
  template90: { subject: string; body: string; updated_at?: string | null };
  template30: { subject: string; body: string; updated_at?: string | null };
}

export const getNotificationTemplates = async (): Promise<NotificationTemplatesResponse> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/notification-templates`);
  if (!res.ok) throw new Error('이메일 템플릿을 불러오지 못했습니다.');
  return res.json();
};

export const updateNotificationTemplate = async (
  templateType: '90' | '30',
  body: { subject?: string; body?: string }
): Promise<{ template_type: string; subject: string; body: string }> => {
  const res = await authFetch(`${API_BASE}/admin/contracts/notification-templates/${templateType}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '템플릿 저장에 실패했습니다.');
  }
  return res.json();
};

export interface ContractNotificationLogItem {
  id: number;
  work_id: number;
  work_title?: string | null;
  template_type: string;
  recipient_email: string;
  sent_at: string;
  status: string;
}

export const getNotificationLogs = async (params: {
  work_id?: number;
  page?: number;
  page_size?: number;
}): Promise<{ items: ContractNotificationLogItem[]; total: number }> => {
  const sp = new URLSearchParams();
  if (params.work_id != null) sp.set('work_id', String(params.work_id));
  if (params.page != null) sp.set('page', String(params.page));
  if (params.page_size != null) sp.set('page_size', String(params.page_size));
  const qs = sp.toString();
  const res = await authFetch(`${API_BASE}/admin/contracts/notification-logs${qs ? `?${qs}` : ''}`);
  if (!res.ok) throw new Error('발송 이력을 불러오지 못했습니다.');
  return res.json();
};
