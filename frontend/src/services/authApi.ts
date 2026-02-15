const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  username: string;
  gender?: string;
  birth_date?: string; // YYYY-MM-DD
  phone_number?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserResponse {
  id: number;
  email: string;
  username: string;
  role: string;
  is_active: boolean;
  is_adult_verified?: boolean;
  has_active_subscription?: boolean;
  created_at: string;
}

export interface ApiResponse<T> {
  data?: T;
  message?: string;
}

export interface FindEmailRequest {
  username: string;
  phone_number: string;
}

export interface FindEmailResponse {
  masked_email: string;
}

export interface RequestPasswordResetRequest {
  email: string;
  username: string;
  phone_number: string;
}

export interface RequestPasswordResetResponse {
  reset_token: string;
}

export interface ResetPasswordRequest {
  reset_token: string;
  new_password: string;
}

/**
 * 로그인
 * 
 * Note: 토큰 저장은 AuthContext에서 처리합니다.
 */
export const login = async (credentials: LoginRequest): Promise<TokenResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Login failed');
    }

    const data: TokenResponse = await response.json();
    return data;
  } catch (error: any) {
    console.error('Login error:', error);
    throw error;
  }
};

/**
 * 회원가입
 */
export const register = async (userData: RegisterRequest): Promise<UserResponse> => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || '회원가입에 실패했습니다.');
    }

    const data: UserResponse = await response.json();
    return data;
  } catch (error: any) {
    console.error('Registration error:', error);
    throw error;
  }
};

/**
 * 현재 사용자 정보 조회
 */
export const getCurrentUser = async (): Promise<UserResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const err = new Error(errorData.detail || 'Failed to fetch user info') as Error & { status?: number };
      err.status = response.status;
      // 401(만료/잘못된 토큰)은 정상 케이스 → 조용히 처리
      if (response.status !== 401) {
        console.error('Get current user failed:', response.status, errorData);
      }
      throw err;
    }

    const data: UserResponse = await response.json();
    return data;
  } catch (error: unknown) {
    const err = error as Error & { status?: number };
    if (err.status !== 401) {
      console.error('Get current user error:', error);
    }
    throw error;
  }
};

/**
 * 아이디(이메일) 찾기
 * 가입 시 등록한 이름과 휴대폰 번호로 본인 확인 후 마스킹된 이메일 반환
 */
export const findEmail = async (data: FindEmailRequest): Promise<FindEmailResponse> => {
  const response = await fetch(`${API_BASE_URL}/auth/find-email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '일치하는 회원 정보를 찾을 수 없습니다.');
  }

  return response.json();
};

/**
 * 비밀번호 재설정 요청
 * 이메일, 이름, 휴대폰 번호로 본인 확인 후 재설정 토큰 발급
 */
export const requestPasswordReset = async (
  data: RequestPasswordResetRequest
): Promise<RequestPasswordResetResponse> => {
  const response = await fetch(`${API_BASE_URL}/auth/request-password-reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '일치하는 회원 정보를 찾을 수 없습니다.');
  }

  return response.json();
};

/**
 * 비밀번호 재설정 실행
 */
export const resetPassword = async (data: ResetPasswordRequest): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || '비밀번호 변경에 실패했습니다.');
  }
};

/**
 * Refresh Token으로 새로운 Access Token 발급
 * 401 발생 시 토큰 만료일 수 있으므로, 이 함수로 갱신 후 재시도
 */
export const refreshAccessToken = async (): Promise<TokenResponse> => {
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) {
    throw new Error('refresh_token 없음');
  }

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || '토큰 갱신에 실패했습니다.');
  }

  const data: TokenResponse = await response.json();
  localStorage.setItem('access_token', data.access_token);
  localStorage.setItem('refresh_token', data.refresh_token);
  return data;
};

/**
 * 로그아웃
 */
export const logout = async (): Promise<void> => {
  try {
    const token = localStorage.getItem('access_token');
    if (token) {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
    }
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    // 토큰 삭제
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  }
};
