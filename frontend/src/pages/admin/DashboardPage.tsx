import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, FileText, Sparkles, DollarSign, TrendingUp } from 'lucide-react';
import { getDashboard, DashboardResponse, RecentActivity } from '@/services/adminApi';
import AdminLayout from '@/components/layout/AdminLayout';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  trend?: string;
}

const KPICard = ({ title, value, icon: Icon, trend }: KPICardProps) => {
  return (
    <div className="card bg-primary text-white mb-4">
      <div className="card-body">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium">{title}</div>
            <div className="text-2xl font-bold">{value.toLocaleString()}</div>
            {trend && (
              <div className="flex items-center gap-1 text-sm mt-2">
                <TrendingUp className="w-4 h-4" />
                <span>{trend}</span>
              </div>
            )}
          </div>
          <div className="p-2">
            <Icon className="w-8 h-8 opacity-50" />
          </div>
        </div>
      </div>
      <div className="card-footer flex items-center justify-between">
        <a className="small text-white stretched-link" href="#">
          View Details
        </a>
        <div className="small text-white">
          <i className="fas fa-angle-right"></i>
        </div>
      </div>
    </div>
  );
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const data = await getDashboard();
        setDashboardData(data);
      } catch (err: any) {
        console.error('Failed to fetch dashboard data:', err);
        setError(err.message || '대시보드 데이터를 불러오는데 실패했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <AdminLayout
        pageTitle="운영 대시보드"
        pageDescription="플랫폼의 주요 통계와 최근 활동을 한눈에 확인할 수 있습니다."
      >
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="ml-3 text-gray-700">로딩 중...</p>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout
        pageTitle="운영 대시보드"
        pageDescription="플랫폼의 주요 통계와 최근 활동을 한눈에 확인할 수 있습니다."
      >
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      </AdminLayout>
    );
  }

  if (!dashboardData) {
    return null;
  }

  return (
    <AdminLayout
      pageTitle="운영 대시보드"
      pageDescription="플랫폼의 주요 통계와 최근 활동을 한눈에 확인할 수 있습니다."
    >
      {/* KPI Cards */}
      <div className="row">
        <div className="col-xl-3 col-md-6">
          <KPICard
            title="총 사용자"
            value={dashboardData.user_stats.total_users}
            icon={Users}
            trend={dashboardData.user_stats.total_users_trend || undefined}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <KPICard
            title="신규 콘텐츠"
            value={dashboardData.content_stats.total_contents}
            icon={FileText}
            trend={dashboardData.content_stats.total_contents_trend || undefined}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <KPICard
            title="AI 작업 대기"
            value={dashboardData.content_stats.ai_jobs_pending}
            icon={Sparkles}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <KPICard
            title="이번 달 매출"
            value="₩0"
            icon={DollarSign}
          />
        </div>
      </div>

      {/* Charts and Recent Activities */}
      <div className="row mt-4">
        <div className="col-lg-6">
          {/* 최근 7일간 가입자 추이 차트 */}
          <div className="card mb-4">
            <div className="card-header">
              <i className="fas fa-chart-area me-1"></i>
              최근 7일간 가입자 추이
            </div>
            <div className="card-body">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dashboardData.user_trend || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="가입자"
                    stroke="#0d6efd" // Primary color for template
                    strokeWidth={2}
                    dot={{ fill: '#0d6efd', r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          {/* 최근 활동 로그 */}
          <div className="card mb-4">
            <div className="card-header">
              <i className="fas fa-table me-1"></i>
              최근 활동
            </div>
            <div className="card-body">
              <div className="h-[300px] overflow-y-auto"> {/* Fixed height for scroll */}
                {dashboardData.recent_activities.length === 0 ? (
                  <p className="text-center py-4 text-gray-500">활동 내역이 없습니다.</p>
                ) : (
                  <ul className="list-group">
                    {dashboardData.recent_activities.map((activity: RecentActivity) => (
                      <li key={activity.id} className="list-group-item">
                        <p className="font-medium text-gray-900">{activity.description}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {activity.username && `${activity.username} · `}
                          {new Date(activity.created_at).toLocaleString('ko-KR', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats */}
      <div className="row mt-4">
        <div className="col-md-6">
          {/* 검수 대기 콘텐츠 */}
          <div className="card mb-4">
            <div className="card-header">
              <i className="fas fa-list-alt me-1"></i>
              검수 대기 콘텐츠
            </div>
            <div className="card-body d-flex align-items-center justify-content-between">
              <p className="h2 mb-0">
                {dashboardData.content_stats.pending_review}
              </p>
              <button
                onClick={() => navigate('/admin/contents?status=draft')}
                className="btn btn-primary"
              >
                검수하기
              </button>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          {/* 시스템 상태 */}
          <div className="card mb-4">
            <div className="card-header">
              <i className="fas fa-info-circle me-1"></i>
              시스템 상태
            </div>
            <div className="card-body d-flex align-items-center gap-3">
              <div
                className={`rounded-circle ${
                  dashboardData.system_status.status === 'healthy'
                    ? 'bg-success'
                    : dashboardData.system_status.status === 'warning'
                    ? 'bg-warning'
                    : 'bg-danger'
                }`}
                style={{ width: '12px', height: '12px' }}
              ></div>
              <p className="mb-0 small">
                {dashboardData.system_status.message || '시스템 정상 운영 중'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default DashboardPage;
