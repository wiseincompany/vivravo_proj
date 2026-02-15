import { refreshAccessToken } from './authApi';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const authFetch = async (url: string, options: RequestInit & { skipRetry?: boolean } = {}): Promise<Response> => {
  const { skipRetry, ...fetchOptions } = options;
  const baseHeaders = getAuthHeaders() as Record<string, string>;
  const mergedHeaders = { ...baseHeaders, ...(fetchOptions.headers as Record<string, string>) };
  const res = await fetch(url, { ...fetchOptions, headers: mergedHeaders });

  if (res.status === 401 && !skipRetry) {
    try {
      await refreshAccessToken();
      const retryBase = getAuthHeaders() as Record<string, string>;
      return fetch(url, { ...fetchOptions, headers: { ...retryBase, ...(fetchOptions.headers as Record<string, string>) } });
    } catch {
      throw new Error('로그인이 만료되었습니다. 다시 로그인해주세요.');
    }
  }
  return res;
};

export interface Integration {
  id: number;
  provider: string;
  status: 'connected' | 'disconnected' | 'error';
  metadata?: Record<string, unknown>;
  last_sync_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthUrlResponse {
  auth_url: string;
  state?: string;
}

export const getIntegrations = async (): Promise<Integration[]> => {
  const res = await authFetch(`${API_BASE}/admin/integrations`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
};

export const testYoutubeConnection = async (): Promise<{ success: boolean; message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/integrations/youtube/test`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '연결 테스트에 실패했습니다.');
  }
  return res.json();
};

export const connectYoutubeWithApiKey = async (apiKey: string): Promise<{ message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/integrations/youtube/connect`, {
    method: 'POST',
    body: JSON.stringify({ api_key: apiKey }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'YouTube 연동에 실패했습니다.');
  }
  return res.json();
};

export const getXAuthUrl = async (): Promise<AuthUrlResponse> => {
  const res = await authFetch(`${API_BASE}/admin/integrations/x/auth-url`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'X 연동 URL을 가져올 수 없습니다.');
  }
  return res.json();
};

export const connectIntegration = async (provider: string): Promise<{ message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/integrations/${provider}/connect`, { method: 'POST' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '연동 연결에 실패했습니다.');
  }
  return res.json();
};

export const disconnectIntegration = async (provider: string): Promise<{ message: string }> => {
  const res = await authFetch(`${API_BASE}/admin/integrations/${provider}/disconnect`, { method: 'POST' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || '연동 해제에 실패했습니다.');
  }
  return res.json();
};
