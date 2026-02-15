import { Link, useSearchParams } from 'react-router-dom';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';
import { ROUTES } from '@/constants/routes';

const PrivacyPage = () => {
  const [searchParams] = useSearchParams();
  const fromSignup = searchParams.get('from') === 'signup';

  return (
  <div className="min-h-screen bg-gray-50 flex flex-col">
    <GNB />
    <div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">개인정보처리방침</h1>

      <div className="prose prose-gray max-w-none text-sm text-gray-700 leading-relaxed space-y-6 bg-white rounded-lg border border-gray-200 p-6 md:p-8">
        <p className="text-gray-600">
          (주)비브라보(이하 &apos;회사&apos;)는 이용자의 개인정보를 중요시하며, 「개인정보 보호법」 등 관련 법령을 준수합니다.
          본 방침은 회사가 수집하는 개인정보의 항목, 이용 목적, 보유 기간 및 이용자의 권리에 대해 안내합니다.
        </p>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제1조 [수집하는 개인정보 항목]</h2>
          <p className="mb-2">회사는 서비스 이용을 위해 아래와 같은 개인정보를 수집할 수 있습니다.</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>필수 항목</strong>: 이메일, 비밀번호, 이름(닉네임)</li>
            <li><strong>선택 항목</strong>: 휴대폰 번호, 생년월일, 성별 (마이페이지에서 입력 시)</li>
            <li><strong>자동 수집</strong>: 서비스 이용 기록, 접속 로그, 쿠키 등</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제2조 [개인정보의 이용 목적]</h2>
          <p>
            수집된 개인정보는 회원 관리, 서비스 제공·개선, 구독·결제 처리, 고객 상담, 부정 이용 방지,
            법적 의무 이행 등 명시된 목적 범위 내에서만 이용됩니다.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제3조 [개인정보의 보유 및 파기]</h2>
          <p>
            회사는 이용 목적 달성 후 해당 정보를 지체 없이 파기합니다. 단, 관계 법령에 따라 보존할 필요가 있는 경우
            해당 기간 동안 보관합니다. (예: 전자상거래 기록 5년, 계약·청약 철회 기록 5년 등)
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제4조 [이용자의 권리]</h2>
          <p>
            이용자는 언제든지 자신의 개인정보에 대해 열람·정정·삭제·처리 정지를 요청할 수 있으며, 회사는
            관련 법령에 따라 조치 후 결과를 통지합니다.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제5조 [개인정보 보호 담당]</h2>
          <div className="p-4 bg-gray-50 rounded-lg text-sm">
            <p className="font-medium mb-2">개인정보 보호 담당부서</p>
            <p>담당부서: 개인정보보호팀</p>
            <p>이메일: privacy@vivravo.com</p>
            <p>전화: 02-0000-0000</p>
          </div>
        </section>

        <p className="text-gray-500 text-xs mt-12">
          시행일: 2026년 1월 1일
        </p>
      </div>

      <div className="mt-8">
        <Link to={fromSignup ? ROUTES.SIGNUP : ROUTES.HOME} className="text-primary hover:underline">
          ← {fromSignup ? '회원가입으로 돌아가기' : '홈으로 돌아가기'}
        </Link>
      </div>
    </div>
    <Footer />
  </div>
  );
};

export default PrivacyPage;
