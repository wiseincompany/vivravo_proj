import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getSubscriptionPlans, type SubscriptionPlan } from '@/services/paymentApi';
import { initPortOne, requestPaymentV1, requestPayment } from '@/utils/payment';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';

type CustomPaymentResult = {
  success: boolean;
  imp_uid?: string;
  merchant_uid?: string;
  error?: string;
};

const PaymentTestPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [portOneReady, setPortOneReady] = useState(false);
  const [portOneError, setPortOneError] = useState<string | null>(null);

  // 커스텀 결제 테스트
  const [amount, setAmount] = useState('1000');
  const [productName, setProductName] = useState('테스트 상품');
  const [customResult, setCustomResult] = useState<CustomPaymentResult | null>(null);
  const [customLoading, setCustomLoading] = useState(false);

  // 구독 결제 테스트
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [subscribeProcessing, setSubscribeProcessing] = useState<number | null>(null);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);

  useEffect(() => {
    const tryInit = (): boolean => {
      const ok = initPortOne();
      if (ok) {
        setPortOneReady(true);
        setPortOneError(null);
        return true;
      }
      setPortOneError(
        'PortOne SDK를 불러오지 못했습니다. .env_local에 VITE_PORTONE_MERCHANT_ID, VITE_PORTONE_CHANNEL_KEY를 설정한 뒤 개발 서버를 재시작해 주세요.'
      );
      return false;
    };

    tryInit();
    const t = window.setTimeout(() => tryInit(), 1500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const data = await getSubscriptionPlans();
        setPlans(data);
      } catch {
        setPlans([]);
      } finally {
        setPlansLoading(false);
      }
    };
    fetchPlans();
  }, []);

  const handleCustomPayment = () => {
    const amountNum = Number(amount);
    if (!Number.isFinite(amountNum) || amountNum < 100) {
      setCustomResult({ success: false, error: '결제 금액은 100원 이상 입력해 주세요.' });
      return;
    }
    if (!productName.trim()) {
      setCustomResult({ success: false, error: '상품명을 입력해 주세요.' });
      return;
    }
    if (!portOneReady) {
      setCustomResult({ success: false, error: '결제 모듈이 준비되지 않았습니다.' });
      return;
    }

    setCustomLoading(true);
    setCustomResult(null);

    const merchant_uid = `test_${Date.now()}`;

    requestPaymentV1(
      {
        pay_method: 'card',
        merchant_uid,
        name: productName.trim().slice(0, 16),
        amount: amountNum,
        buyer_email: user?.email,
        buyer_name: user?.username,
      },
      (imp_uid, merchant_uid_result) => {
        setCustomLoading(false);
        setCustomResult({
          success: true,
          imp_uid,
          merchant_uid: merchant_uid_result,
        });
      },
      (errorMsg) => {
        setCustomLoading(false);
        setCustomResult({ success: false, error: errorMsg });
      }
    );
  };

  const handleSubscribeTest = async (plan: SubscriptionPlan) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setSubscribeError(null);
    setSubscribeProcessing(plan.id);
    try {
      const result = await requestPayment(plan, {
        email: user?.email,
        name: user?.username,
      });
      if (result.success) {
        setSubscribeError(null);
        alert('구독 결제 테스트 성공. 마이페이지에서 확인하세요.');
        navigate('/mypage');
      } else {
        setSubscribeError(result.error ?? '결제에 실패했습니다.');
      }
    } catch (e) {
      setSubscribeError(e instanceof Error ? e.message : '결제 처리 중 오류가 발생했습니다.');
    } finally {
      setSubscribeProcessing(null);
    }
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' }).format(price);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <GNB />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">결제 테스트</h1>
        <p className="text-gray-500 text-sm mb-8">
          PortOne 결제창 연동 및 구독 결제 플로우를 테스트합니다.
        </p>

        {/* PortOne 상태 */}
        <section className="mb-8 p-4 rounded-lg border border-gray-200 bg-white">
          <h2 className="text-sm font-semibold text-gray-700 mb-2">결제 모듈 상태</h2>
          {portOneReady ? (
            <p className="flex items-center gap-2 text-green-700 text-sm">
              <CheckCircle className="w-4 h-4 flex-shrink-0" aria-hidden />
              PortOne SDK 로드됨 (결제창 사용 가능)
            </p>
          ) : (
            <p className="flex items-center gap-2 text-amber-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden />
              {portOneError ?? '초기화 중...'}
            </p>
          )}
        </section>

        {/* 1. 커스텀 결제 테스트 (백엔드 검증 없음) */}
        <section className="mb-10 p-6 rounded-xl border border-gray-200 bg-white">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#7C3AED]" aria-hidden />
            커스텀 결제 테스트
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            금액과 상품명을 입력 후 결제창만 호출합니다. 백엔드 검증은 호출하지 않습니다.
          </p>
          <div className="space-y-4">
            <div>
              <label htmlFor="payment-test-amount" className="block text-sm font-medium text-gray-700 mb-1">
                결제 금액 (원)
              </label>
              <input
                id="payment-test-amount"
                type="number"
                min={100}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
                aria-label="결제 금액"
              />
            </div>
            <div>
              <label htmlFor="payment-test-name" className="block text-sm font-medium text-gray-700 mb-1">
                상품명
              </label>
              <input
                id="payment-test-name"
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                maxLength={16}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
                aria-label="상품명"
              />
            </div>
            <button
              type="button"
              onClick={handleCustomPayment}
              disabled={!portOneReady || customLoading}
              className="w-full py-3 px-4 rounded-lg font-medium text-white bg-[#7C3AED] hover:bg-[#6d28d9] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="결제 요청"
            >
              {customLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden />
                  결제창 처리 중...
                </span>
              ) : (
                '결제 요청 (결제창 열기)'
              )}
            </button>
            {customResult && (
              <div
                className={`p-4 rounded-lg text-sm ${
                  customResult.success
                    ? 'bg-green-50 border border-green-200 text-green-800'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}
                role="status"
              >
                {customResult.success ? (
                  <>
                    <p className="font-medium mb-1">결제창 결제 완료 (테스트)</p>
                    <p className="font-mono text-xs break-all">imp_uid: {customResult.imp_uid}</p>
                    <p className="font-mono text-xs break-all">merchant_uid: {customResult.merchant_uid}</p>
                    <p className="mt-2 text-gray-600">※ 백엔드 검증을 호출하지 않았습니다.</p>
                  </>
                ) : (
                  <p>{customResult.error}</p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 2. 구독 결제 테스트 (실제 검증 호출) */}
        <section className="mb-10 p-6 rounded-xl border border-gray-200 bg-white">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#7C3AED]" aria-hidden />
            구독 결제 테스트
          </h2>
          <p className="text-sm text-gray-500 mb-4">
            실제 구독 플랜으로 결제 후 백엔드 검증까지 진행합니다. 로그인 필요.
          </p>
          {subscribeError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {subscribeError}
            </div>
          )}
          {plansLoading ? (
            <p className="text-gray-500 text-sm">플랜 로딩 중...</p>
          ) : plans.length === 0 ? (
            <p className="text-gray-500 text-sm">등록된 구독 플랜이 없습니다.</p>
          ) : (
            <ul className="space-y-3">
              {plans.map((plan) => (
                <li
                  key={plan.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-gray-200 bg-gray-50"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {plan.plan_type === 'monthly' ? '월간 구독' : plan.name}
                    </p>
                    <p className="text-sm text-gray-500">{formatPrice(plan.price)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSubscribeTest(plan)}
                    disabled={!isAuthenticated || !portOneReady || subscribeProcessing !== null}
                    className="py-2 px-4 rounded-lg font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    aria-label={`${plan.plan_type === 'monthly' ? '월간' : plan.name} 구독 테스트`}
                  >
                    {subscribeProcessing === plan.id ? (
                      <span className="flex items-center gap-2">
                        <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden />
                        처리 중
                      </span>
                    ) : !isAuthenticated ? (
                      '로그인 필요'
                    ) : (
                      '구독 결제 테스트'
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 테스트 카드 안내 */}
        <section className="p-6 rounded-xl border border-gray-200 bg-amber-50/50">
          <h2 className="text-sm font-semibold text-gray-800 mb-2">테스트 시 참고</h2>
          <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
            <li>PortOne 콘솔에서 결제 채널을 테스트 모드로 설정하면 테스트 카드로 결제할 수 있습니다.</li>
            <li>일반적으로 카드번호는 임의 입력, 만료일/ CVC는 미래일·3자리 등으로 입력합니다.</li>
            <li>자세한 테스트 카드 번호는 사용 중인 PG사(이니시스, 나이스 등) 및 PortOne 문서를 참고하세요.</li>
          </ul>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PaymentTestPage;
