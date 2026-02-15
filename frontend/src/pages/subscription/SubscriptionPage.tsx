import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getSubscriptionPlans, SubscriptionPlan } from '@/services/paymentApi';
import { requestPayment, initPortOne } from '@/utils/payment';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';

const SubscriptionPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [portOneReady, setPortOneReady] = useState(false);

  useEffect(() => {
    const tryInit = (): boolean => {
      const ok = initPortOne();
      if (ok) {
        setPortOneReady(true);
        setError(null);
        return true;
      }
      return false;
    };

    if (tryInit()) {
      fetchPlans();
      return;
    }

    setError(
      '결제 모듈 초기화 중입니다. 잠시 후 버튼이 활성화됩니다.'
    );
    fetchPlans();

    // SDK 로드 지연 시 재시도 (CDN 지연 대응)
    let t2: number | null = null;
    const t1 = window.setTimeout(() => {
      if (tryInit()) return;
      t2 = window.setTimeout(() => {
        tryInit();
        if (!initPortOne()) {
          setError(
            '결제 모듈을 불러오지 못했습니다. .env_local의 VITE_PORTONE_MERCHANT_ID 확인 후 개발 서버를 재시작해 주세요.'
          );
        }
      }, 1500);
    }, 800);
    return () => {
      window.clearTimeout(t1);
      if (t2) window.clearTimeout(t2);
    };
  }, []);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSubscriptionPlans();
      setPlans(data);
    } catch (err: any) {
      console.error('Failed to fetch plans:', err);
      setError(err.message || '구독 플랜을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (!isAuthenticated) {
      alert('로그인이 필요합니다.');
      navigate('/login');
      return;
    }

    try {
      setProcessing(plan.id.toString());
      setError(null);

      const result = await requestPayment(plan, {
        email: user?.email,
        name: user?.username,
      });

      if (result.success) {
        alert('구독이 완료되었습니다!');
        navigate('/mypage');
      } else {
        setError(result.error || '결제에 실패했습니다.');
      }
    } catch (err: any) {
      console.error('Payment error:', err);
      setError(err.message || '결제 처리 중 오류가 발생했습니다.');
    } finally {
      setProcessing(null);
    }
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('ko-KR', {
      style: 'currency',
      currency: 'KRW',
    }).format(price);
  };

  const getPlanDisplayName = (plan: SubscriptionPlan): string => {
    if (plan.plan_type === 'monthly') return '월간 구독';
    return plan.name;
  };

  const displayPlans = plans.filter((p) => p.plan_type === 'monthly');

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <GNB />

      <div className="flex-1 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        {/* 페이지 헤더 */}
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            구독 플랜
          </h1>
          <p className="text-base md:text-lg text-gray-500">
            모든 콘텐츠를 무제한으로 즐겨보세요!
          </p>
        </div>

        {/* 에러 메시지 */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* 로딩 상태 */}
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="mt-4 text-gray-600">로딩 중...</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {displayPlans.map((plan) => (
              <div
                key={plan.id}
                className="bg-[#EFF6FF] rounded-xl p-8 md:p-10 flex flex-col items-center"
              >
                {/* 플랜명 */}
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  {getPlanDisplayName(plan)}
                </h2>

                {/* 가격 - 큰 파란색 */}
                <div className="mb-8">
                  <p className="text-4xl md:text-5xl font-bold text-[#2563EB]">
                    {formatPrice(plan.price)}
                  </p>
                </div>

                {/* 구독하기 버튼 */}
                <button
                  onClick={() => handleSubscribe(plan)}
                  disabled={!portOneReady || processing === plan.id.toString()}
                  className="w-full max-w-xs py-3 px-6 rounded-lg font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {processing === plan.id.toString() ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      처리 중...
                    </span>
                  ) : !portOneReady ? (
                    '결제 설정 확인 필요'
                  ) : (
                    '구독하기'
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 안내 문구 */}
        <div className="mt-12 text-center text-sm text-gray-500">
          <p>• 구독은 언제든지 취소할 수 있습니다.</p>
          <p className="mt-1">• 결제는 안전하게 처리됩니다.</p>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default SubscriptionPage;
