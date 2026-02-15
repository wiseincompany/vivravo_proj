import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { AudioPlayerProvider } from '@/contexts/AudioPlayerContext';
import { ActiveContentTypeProvider } from '@/contexts/ActiveContentTypeContext';
import GNB from '@/components/layout/GNB';
import AudioPlayerBar from '@/components/player/AudioPlayerBar';
import Home from '@/pages/Home';
import ContentDetailPage from '@/pages/ContentDetail';
import LoginPage from '@/pages/auth/LoginPage';
import FindIdPage from '@/pages/auth/FindIdPage';
import FindPasswordPage from '@/pages/auth/FindPasswordPage';
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage';
import SignupPage from '@/pages/auth/SignupPage';
import TermsPage from '@/pages/legal/TermsPage';
import PrivacyPage from '@/pages/legal/PrivacyPage';
import YouthProtectionPage from '@/pages/legal/YouthProtectionPage';
import AdminLoginPage from '@/pages/admin/AdminLoginPage';
import DashboardPage from '@/pages/admin/DashboardPage';
import ContentListPage from '@/pages/admin/contents/ContentListPage';
import ContentEditPage from '@/pages/admin/contents/ContentEditPage';
import AiJobPage from '@/pages/admin/ai/AiJobPage';
import UserListPage from '@/pages/admin/users/UserListPage';
import ContractsPage from '@/pages/admin/ContractsPage';
import WorkRegisterPage from '@/pages/admin/contracts/WorkRegisterPage';
import MasterPage from '@/pages/admin/MasterPage';
import BannerPage from '@/pages/admin/BannerPage';
import IntegrationsPage from '@/pages/admin/IntegrationsPage';
import BrowsePage from '@/pages/browse/BrowsePage';
import SearchResultPage from '@/pages/search/SearchResultPage';
import SubscriptionPage from '@/pages/subscription/SubscriptionPage';
import PaymentTestPage from '@/pages/payment/PaymentTestPage';
import MypagePage from '@/pages/MypagePage';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import Footer from '@/components/layout/Footer';
import AdminDuraluxStyleCleanup from '@/components/admin/AdminDuraluxStyleCleanup';
import './styles/index.css';

const App = () => {
  // 백엔드 연결 테스트
  useEffect(() => {
    const checkBackendConnection = async () => {
      try {
        const response = await fetch('/api/v1/health', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          console.log('[INFO] Backend Connected', data);
        } else {
          console.warn('[WARN] Backend responded with error:', response.status);
        }
      } catch (error) {
        console.error('[ERROR] Backend connection failed:', error);
        console.log('[INFO] Make sure the backend server is running on http://localhost:8000');
      }
    };

    checkBackendConnection();
  }, []);

  return (
    <AuthProvider>
      <AudioPlayerProvider>
        <ActiveContentTypeProvider>
        <Router
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <AdminDuraluxStyleCleanup />
          <Routes>
          <Route
            path="/"
            element={
              <div className="min-h-screen bg-gray-50">
                <GNB />
                <Home />
              </div>
            }
          />
          <Route
            path="/content/:id"
            element={
              <div className="min-h-screen bg-gray-50 flex flex-col">
                <GNB />
                <ContentDetailPage />
                <Footer />
              </div>
            }
          />
          <Route
            path="/browse"
            element={<BrowsePage />}
          />
          <Route
            path="/contents/popular"
            element={<BrowsePage defaultSort="popular" />}
          />
          <Route
            path="/contents/new"
            element={<BrowsePage defaultSort="latest" />}
          />
          <Route
            path="/contents/ai"
            element={<BrowsePage defaultSort="popular" showAICurated={true} />}
          />
          <Route
            path="/search"
            element={<SearchResultPage />}
          />
          <Route
            path="/subscription"
            element={<SubscriptionPage />}
          />
          <Route
            path="/payment-test"
            element={<PaymentTestPage />}
          />
          <Route
            path="/login"
            element={<LoginPage />}
          />
          <Route
            path="/find-id"
            element={<FindIdPage />}
          />
          <Route
            path="/find-password"
            element={<FindPasswordPage />}
          />
          <Route
            path="/reset-password"
            element={<ResetPasswordPage />}
          />
          <Route
            path="/signup"
            element={<SignupPage />}
          />
          <Route
            path="/terms"
            element={<TermsPage />}
          />
          <Route
            path="/privacy"
            element={<PrivacyPage />}
          />
          <Route
            path="/youth-protection"
            element={<YouthProtectionPage />}
          />
          <Route
            path="/auth"
            element={<LoginPage />}
          />
          <Route
            path="/admin/login"
            element={<AdminLoginPage />}
          />
          {/* 보호된 라우트 예시 */}
          <Route
            path="/mypage"
            element={
              <ProtectedRoute>
                <MypagePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requireAdmin={true}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin={true}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          {/* 콘텐츠 관리 */}
          <Route
            path="/admin/contents"
            element={
              <ProtectedRoute requireAdmin={true}>
                <ContentListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/contents/new"
            element={
              <ProtectedRoute requireAdmin={true}>
                <ContentEditPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/contents/:id/edit"
            element={
              <ProtectedRoute requireAdmin={true}>
                <ContentEditPage />
              </ProtectedRoute>
            }
          />
          {/* AI 작업 관리 */}
          <Route
            path="/admin/ai-jobs"
            element={
              <ProtectedRoute requireAdmin={true}>
                <AiJobPage />
              </ProtectedRoute>
            }
          />
          {/* 회원 관리 */}
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requireAdmin={true}>
                <UserListPage />
              </ProtectedRoute>
            }
          />
          {/* 계약관리 */}
          <Route
            path="/admin/contracts"
            element={
              <ProtectedRoute requireAdmin={true}>
                <ContractsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/contracts/works/new"
            element={
              <ProtectedRoute requireAdmin={true}>
                <WorkRegisterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/contracts/works/:id/edit"
            element={
              <ProtectedRoute requireAdmin={true}>
                <WorkRegisterPage />
              </ProtectedRoute>
            }
          />
          {/* 배너 관리 */}
          <Route
            path="/admin/banners"
            element={
              <ProtectedRoute requireAdmin={true}>
                <BannerPage />
              </ProtectedRoute>
            }
          />
          {/* 마스터관리 */}
          <Route
            path="/admin/master"
            element={
              <ProtectedRoute requireAdmin={true}>
                <MasterPage />
              </ProtectedRoute>
            }
          />
          {/* 연동관리 */}
          <Route
            path="/admin/integrations"
            element={
              <ProtectedRoute requireAdmin={true}>
                <IntegrationsPage />
              </ProtectedRoute>
            }
          />
        </Routes>
        <AudioPlayerBar />
      </Router>
        </ActiveContentTypeProvider>
      </AudioPlayerProvider>
    </AuthProvider>
  );
};

export default App;
