// Vite 프록시를 통해 /api로 시작하는 요청이 자동으로 백엔드로 전달됨
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface UserStats {
  total_users: number;
  new_users_today: number;
  paid_subscribers: number;
  total_users_trend?: string | null;
}

export interface ContentStats {
  total_contents: number;
  pending_review: number;
  ai_jobs_pending: number;
  total_contents_trend?: string | null;
}

export interface SystemStatus {
  status: string;
  message: string | null;
  last_deployment: string | null;
}

export interface RecentActivity {
  id: number;
  action_type: string;
  user_id: number | null;
  username: string | null;
  description: string;
  created_at: string;
}

export interface UserTrendData {
  date: string;
  가입자: number;
}

export interface DashboardResponse {
  user_stats: UserStats;
  content_stats: ContentStats;
  system_status: SystemStatus;
  recent_activities: RecentActivity[];
  user_trend: UserTrendData[];
}

/**
 * 관리자 대시보드 데이터 조회
 */
export const getDashboard = async (): Promise<DashboardResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const response = await fetch(`${API_BASE_URL}/admin/dashboard`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('Get dashboard failed:', response.status, errorData);
      throw new Error(errorData.detail || 'Failed to fetch dashboard data');
    }

    const data: DashboardResponse = await response.json();
    return data;
  } catch (error: any) {
    console.error('Get dashboard error:', error);
    throw error;
  }
};
