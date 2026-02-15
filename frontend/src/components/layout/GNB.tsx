import { Search, Globe, LogIn, User, LogOut, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveContentType } from '@/contexts/ActiveContentTypeContext';
import { clsx } from 'clsx';

type TabType = 'home' | 'audiobook' | 'novel';

interface GNBProps {
  activeTab?: TabType;
  onTabChange?: (tab: TabType) => void;
}

const GNB = ({ activeTab: propActiveTab }: GNBProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { activeContentType } = useActiveContentType() ?? { activeContentType: null };

  // 콘텐츠 상세 페이지: content_type에 따라 오디오북/웹소설 탭 강조
  // 홈 페이지: URL ?tab= 파라미터 사용
  // 내서재 등 기타 페이지: 탭 비활성(홈 글이 진하지 않게)
  const isContentDetailPage = location.pathname.startsWith('/content/');
  const isHomePage = location.pathname === '/';
  const urlTab = isHomePage ? (searchParams.get('tab') as TabType | null) || 'home' : null;
  const activeTab = isContentDetailPage && activeContentType
    ? activeContentType
    : (propActiveTab ?? urlTab ?? (isHomePage ? 'home' : null));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<'한글' | '영어' | '일본어'>('한글');
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const languageRef = useRef<HTMLDivElement>(null);

  const languages = [
    { id: 'ko' as const, label: '한글' },
    { id: 'en' as const, label: '영어' },
    { id: 'ja' as const, label: '일본어' },
  ] as const;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (languageRef.current && !languageRef.current.contains(e.target as Node)) {
        setIsLanguageOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const { isAuthenticated, user, logout } = useAuth();

  const tabs: { id: TabType; label: string }[] = [
    { id: 'home', label: '홈' },
    { id: 'audiobook', label: '오디오북' },
    { id: 'novel', label: '웹소설' },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 첫 번째 줄: 언어 선택, 구독하기, 회원가입, 로그인 */}
        <div className="flex items-center justify-between h-10 border-b border-gray-100">
          {/* 언어 선택 - 왼쪽 */}
          <div className="relative" ref={languageRef}>
            <button
              type="button"
              onClick={() => setIsLanguageOpen((prev) => !prev)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-600 hover:text-primary transition-colors"
              aria-expanded={isLanguageOpen}
              aria-haspopup="listbox"
              aria-label="언어 선택"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{selectedLanguage}</span>
              <ChevronDown
                className={clsx('w-3.5 h-3.5 transition-transform', isLanguageOpen && 'rotate-180')}
              />
            </button>
            {isLanguageOpen && (
              <ul
                role="listbox"
                className="absolute left-0 top-full mt-1 py-1 bg-white border border-gray-200 rounded-lg shadow-lg min-w-[100px] z-50"
              >
                {languages.map((lang) => (
                  <li key={lang.id} role="option">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLanguage(lang.label);
                        setIsLanguageOpen(false);
                      }}
                      className={clsx(
                        'w-full px-4 py-2 text-left text-xs transition-colors',
                        selectedLanguage === lang.label
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-gray-700 hover:bg-gray-50'
                      )}
                    >
                      {lang.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 오른쪽 메뉴 */}
          <div className="flex items-center gap-4">

            {/* 구독하기 */}
            <Link
              to="/subscription"
              className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-primary transition-colors"
            >
              구독하기
            </Link>

            {/* 로그인/사용자 메뉴 */}
            {isAuthenticated ? (
              <>
                <Link
                  to="/mypage"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-primary transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>내서재</span>
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="px-3 py-1.5 text-xs font-medium text-primary hover:text-primary-dark transition-colors"
                  >
                    관리자
                  </Link>
                )}
                <button
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-red-600 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>로그아웃</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/signup"
                  className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-primary transition-colors"
                >
                  회원가입
                </Link>
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-primary transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>로그인</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* 두 번째 줄: 로고, 탭, 검색 */}
        <div className="flex items-center justify-between h-16">
          {/* 로고와 탭 */}
          <div className="flex items-center gap-6">
            {/* 로고 */}
            <Link to="/" className="flex items-center">
              <span className="text-2xl font-bold text-gray-900">비브라보</span>
            </Link>

            {/* 탭 - 홈, 오디오북, 웹소설 */}
            <div className="flex items-center gap-1 border-l border-gray-200 pl-6">
              {tabs.map((tab) => {
                const href = tab.id === 'home' ? '/' : `/?tab=${tab.id}`;
                const isActive = activeTab === tab.id;
                return (
                  <Link
                    key={tab.id}
                    to={href}
                    style={{
                      fontFamily: 'Pretendard',
                      fontWeight: isActive ? 700 : 400,
                      fontSize: '20px',
                      lineHeight: '28px',
                      letterSpacing: '0%',
                      textAlign: 'center',
                    }}
                    className={clsx(
                      'px-4 py-2 whitespace-nowrap transition-colors relative',
                      isActive
                        ? 'text-black'
                        : 'text-gray-600 hover:text-gray-900'
                    )}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 검색바 - 오른쪽 끝 배치 */}
          <div className="ml-auto flex-1 min-w-0 max-w-md">
            <form
              onSubmit={handleSearch}
              className="bg-transparent border-b border-gray-900"
              style={{
                display: 'flex',
                padding: '8px 14px',
                justifyContent: 'space-between',
                alignItems: 'center',
                flex: '1 0 0',
              }}
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="제목, 작가로 검색"
                className="flex-1 min-w-0 text-sm bg-transparent focus:outline-none focus:ring-0"
              />
              <button
                type="submit"
                className="p-1 text-gray-400 hover:text-primary transition-colors flex-shrink-0 ml-2"
                aria-label="검색"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </header>
  );
};

export default GNB;
