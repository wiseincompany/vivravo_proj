import { Link, useSearchParams } from 'react-router-dom';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';
import { ROUTES } from '@/constants/routes';

const TermsPage = () => {
  const [searchParams] = useSearchParams();
  const fromSignup = searchParams.get('from') === 'signup';

  return (
  <div className="min-h-screen bg-gray-50 flex flex-col">
    <GNB />
    <div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">이용약관</h1>

      <div className="prose prose-gray max-w-none text-sm text-gray-700 leading-relaxed space-y-6 bg-white rounded-lg border border-gray-200 p-6 md:p-8">
        <p className="text-gray-600">
          (주)비브라보(이하 &apos;회사&apos;)가 제공하는 웹소설, 오디오북 등 콘텐츠 서비스(이하 &apos;서비스&apos;)의 이용과 관련하여
          회사와 이용자 간의 권리·의무 및 책임 사항을 규정함을 목적으로 합니다.
        </p>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제1조 [목적]</h2>
          <p>
            본 약관은 회사가 제공하는 서비스의 이용 조건 및 절차, 회사와 이용자 간의 권리·의무, 책임 사항과
            기타 필요한 사항을 규정함을 목적으로 합니다.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제2조 [정의]</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>서비스</strong>: 회사가 제공하는 웹소설, 오디오북, 숏폼 영상 등 디지털 콘텐츠 서비스</li>
            <li><strong>이용자</strong>: 회사와 이용계약을 체결하고 서비스를 이용하는 자</li>
            <li><strong>구독</strong>: 회사가 정한 요금을 지급하고 서비스를 이용하는 유료 이용 방식</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제3조 [약관의 효력 및 변경]</h2>
          <p>
            본 약관은 서비스 화면에 게시하거나 기타의 방법으로 공지함으로써 효력이 발생합니다. 회사는 필요한 경우
            관련 법령을 위반하지 않는 범위에서 본 약관을 변경할 수 있으며, 변경된 약관은 공지 후 7일이 경과한 날부터
            효력이 발생합니다.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제4조 [서비스의 제공]</h2>
          <p>
            회사는 연중무휴, 1일 24시간 서비스를 제공함을 원칙으로 합니다. 단, 시스템 점검 등 회사가 필요한 경우
            사전 공지 후 일시적으로 서비스를 중단할 수 있습니다.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제5조 [이용계약의 성립]</h2>
          <p>
            이용계약은 이용자가 회원가입 또는 구독 신청 시 본 약관에 동의하고, 회사가 이를 승낙함으로써 성립합니다.
          </p>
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

export default TermsPage;
