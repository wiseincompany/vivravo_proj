import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';

const YouthProtectionPage = () => (
  <div className="min-h-screen bg-gray-50 flex flex-col">
    <GNB />
    <div className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">청소년 보호정책</h1>

      <div className="prose prose-gray max-w-none text-sm text-gray-700 leading-relaxed space-y-6 bg-white rounded-lg border border-gray-200 p-6 md:p-8">
        <p className="text-gray-600">
          (주)비브라보(이하 &apos;회사&apos;)는 「청소년 보호법」 및 관련 법령에 따라 청소년이 건전한 인터넷 환경에서
          안전하게 서비스를 이용할 수 있도록 청소년 보호정책을 수립·시행하고 있습니다.
        </p>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제1조 [목적]</h2>
          <p>
            본 정책은 회사가 제공하는 웹소설, 오디오북, 숏폼 영상 등 콘텐츠 서비스 이용과 관련하여 청소년에게 유해한
            환경을 차단하고, 청소년이 건전한 콘텐츠를 안전하게 이용할 수 있도록 보호하는 것을 목적으로 합니다.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제2조 [청소년 보호를 위한 조치]</h2>
          <p className="mb-4">회사는 청소년 보호를 위해 다음과 같은 조치를 취하고 있습니다.</p>
          <ol className="list-decimal pl-6 space-y-2">
            <li>
              <strong>콘텐츠 등급 분류</strong>: 모든 콘텐츠에 대해 연령 등급(전체이용가, 12세 이용가, 15세 이용가,
              18세 이용가 등)을 적용하고, 등급에 따른 이용 제한을 시행합니다.
            </li>
            <li>
              <strong>성인 인증</strong>: 19세 이상 콘텐츠 이용 시 본인인증(휴대폰 인증, 아이핀 등)을 통한 성인 확인
              절차를 거칩니다.
            </li>
            <li>
              <strong>유해 콘텐츠 차단</strong>: 청소년에게 유해한 콘텐츠가 노출되지 않도록 필터링 및 차단 시스템을
              운영합니다.
            </li>
            <li>
              <strong>이용시간 제한</strong>: 보호자 요청 시 청소년의 서비스 이용시간을 제한할 수 있는 기능을 제공합니다.
            </li>
          </ol>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제3조 [등급 분류 기준]</h2>
          <p className="mb-4">콘텐츠 등급은 「영상물 등급 분류에 관한 법률」 및 「게임물 등급 분류에 관한 법률」 등을 참고하여 분류합니다.</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>전체이용가</strong>: 모든 연령의 이용자가 이용할 수 있는 콘텐츠</li>
            <li><strong>12세 이용가</strong>: 12세 미만 아동은 이용할 수 없는 콘텐츠</li>
            <li><strong>15세 이용가</strong>: 15세 미만 청소년은 이용할 수 없는 콘텐츠</li>
            <li><strong>18세 이용가(성인)</strong>: 18세 미만 청소년은 이용할 수 없는 콘텐츠 (성인 인증 필수)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제4조 [유해정보 신고 및 문의]</h2>
          <p className="mb-4">
            회사는 청소년에게 유해한 콘텐츠나 정보를 발견한 경우 신고할 수 있는 채널을 운영합니다. 신고 접수 시
            신속하게 검토하여 필요한 조치를 취하겠습니다.
          </p>
          <div className="p-4 bg-gray-50 rounded-lg text-sm">
            <p className="font-medium mb-2">청소년 보호 담당부서</p>
            <p>담당부서: 콘텐츠관리팀</p>
            <p>이메일: youth@vivravo.com</p>
            <p>전화: 02-0000-0000</p>
            <p className="mt-2 text-gray-600">청소년 유해매체물 신고센터: 1377 (한국인터넷진흥원)</p>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제5조 [보호자의 역할]</h2>
          <p>
            청소년의 건전한 서비스 이용을 위해 보호자께서는 자녀의 연령에 맞는 콘텐츠 이용 여부를 확인해 주시고, 이용시간
            및 이용내용에 대한 적절한 지도를 부탁드립니다. 회사는 보호자 요청 시 자녀의 이용 내역 확인 및 제한을 위한
            지원을 제공합니다.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-gray-900 mt-8 mb-4">제6조 [정책의 시행]</h2>
          <p>
            본 청소년 보호정책은 2026년 1월 1일부터 시행됩니다. 정책 변경 시 서비스 내 공지사항을 통해 고지하며,
            변경된 정책은 공지 후 7일이 경과한 날부터 효력이 발생합니다.
          </p>
        </section>
      </div>

      <div className="mt-8">
        <Link to={ROUTES.HOME} className="text-primary hover:underline">
          ← 홈으로 돌아가기
        </Link>
      </div>
    </div>
    <Footer />
  </div>
);

export default YouthProtectionPage;
