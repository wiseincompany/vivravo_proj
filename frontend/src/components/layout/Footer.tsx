import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAudioPlayer } from '@/contexts/AudioPlayerContext';
import { ROUTES } from '@/constants/routes';

const Footer = () => {
  const [isBusinessInfoOpen, setIsBusinessInfoOpen] = useState(false);
  const { currentTrack } = useAudioPlayer();
  // 오디오 플레이어가 표시될 때 푸터 링크가 가려지지 않도록 하단 여백 추가
  const bottomPadding = currentTrack ? 'pb-24' : 'pb-0';

  return (
    <footer className={`bg-white border-t border-gray-200 mt-12 ${bottomPadding}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 회사 정보 */}
        <div className="mb-6">
          <button
            onClick={() => setIsBusinessInfoOpen(!isBusinessInfoOpen)}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-primary transition-colors"
          >
            <span>(주)비브라보</span>
            <span className="text-gray-500">사업자 정보</span>
            {isBusinessInfoOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
          {isBusinessInfoOpen && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="font-medium mb-2">사업자 정보</p>
                  <p>사업자등록번호: 739-81-03050</p>
                  <p>대표자: 김채원</p>
                  <p>주소: 서울시 중구 청계천로 40</p>
                </div>
                <div>
                  <p className="font-medium mb-2">연락처</p>
                  <p>이메일: contact@vivravo.com</p>
                  <p>전화: 02-0000-0000</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 링크 */}
        <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
          <Link to={ROUTES.TERMS} className="hover:text-primary transition-colors">
            이용약관
          </Link>
          <Link to={ROUTES.PRIVACY} className="hover:text-primary transition-colors">
            개인정보처리방침
          </Link>
          <Link to={ROUTES.YOUTH_PROTECTION} className="hover:text-primary transition-colors">
            청소년보호정책
          </Link>
          <Link to="/about" className="hover:text-primary transition-colors">
            회사소개
          </Link>
          <Link to="/partnership" className="hover:text-primary transition-colors">
            콘텐츠제휴문의
          </Link>
          <Link to="/support" className="hover:text-primary transition-colors">
            고객센터
          </Link>
          <Link to="/notice" className="hover:text-primary transition-colors">
            공지사항
          </Link>
        </div>

        {/* 저작권 */}
        <div className="text-sm text-gray-500">
          <p>© 2026. (주)비브라보 Co, Ltd. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
