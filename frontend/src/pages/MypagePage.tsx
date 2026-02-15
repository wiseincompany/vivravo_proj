import { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  ChevronRight,
  LogOut,
  ShieldCheck,
  Pencil,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getMySubscription, getMyPaymentHistory } from '@/services/paymentApi';
import type { MySubscriptionResponse } from '@/services/paymentApi';
import type { PaymentHistoryItem } from '@/services/paymentApi';
import { getProfile, updateProfile, type ProfileResponse } from '@/services/userApi';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';

/** 내서재 시청/완료 목록 아이템 (목업용 타입, 추후 API 연동 시 교체) */
export interface LibraryItem {
  id: string;
  contentId: number;
  episodeId: number;
  episodeNumber: number;
  title: string;
  thumbnail: string;
  date: string;
  playbackDuration: string;
  isAdult: boolean;
  isNew?: boolean;
  isCompleted: boolean;
}

/** 목업: 시청중/완료 리스트 (API 없음. 추후 시청 이력 API 연동 시 제거) */
const MOCK_WATCHING: LibraryItem[] = [
  {
    id: '1',
    contentId: 1,
    episodeId: 18,
    episodeNumber: 18,
    title: '울어봐, 빌어도 좋고',
    thumbnail: 'https://picsum.photos/seed/ab1/160/160',
    date: '26.01.22',
    playbackDuration: '28:00',
    isAdult: true,
    isNew: true,
    isCompleted: false,
  },
  {
    id: '2',
    contentId: 1,
    episodeId: 17,
    episodeNumber: 17,
    title: '울어봐, 빌어도 좋고',
    thumbnail: 'https://picsum.photos/seed/ab2/160/160',
    date: '26.01.21',
    playbackDuration: '28:00',
    isAdult: true,
    isCompleted: false,
  },
  {
    id: '3',
    contentId: 2,
    episodeId: 5,
    episodeNumber: 5,
    title: '다른 작품 5회',
    thumbnail: 'https://picsum.photos/seed/ab3/160/160',
    date: '26.01.20',
    playbackDuration: '32:00',
    isAdult: true,
    isCompleted: false,
  },
  ...Array.from({ length: 9 }, (_, i) => ({
    id: `w-${i + 4}`,
    contentId: 2 + i,
    episodeId: 1 + i,
    episodeNumber: 1 + i,
    title: `시청중 에피소드 ${i + 4}`,
    thumbnail: `https://picsum.photos/seed/m${i}/160/160`,
    date: '26.01.19',
    playbackDuration: '28:00',
    isAdult: true,
    isCompleted: false,
  })) as LibraryItem[],
];

const MOCK_COMPLETED: LibraryItem[] = Array.from({ length: 24 }, (_, i) => ({
  id: `c-${i + 1}`,
  contentId: 10 + i,
  episodeId: 1 + i,
  episodeNumber: 1 + i,
  title: `완료 에피소드 ${i + 1}`,
  thumbnail: `https://picsum.photos/seed/c${i}/160/160`,
  date: '26.01.18',
  playbackDuration: '30:00',
  isAdult: true,
  isCompleted: true,
}));

const ITEMS_PER_PAGE = 10;
const PAGE_GROUP_SIZE = 5;

type SortType = 'recent_listened' | 'recent_watched';

const MypagePage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, refreshUser } = useAuth();
  const [subscription, setSubscription] = useState<MySubscriptionResponse | null>(null);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([]);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileForm, setProfileForm] = useState({
    username: '',
    phone_number: '',
    birth_date: '',
    gender: '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // 내서재 탭: 시청중 | 완료
  const [activeTab, setActiveTab] = useState<'watching' | 'completed'>('watching');
  // 정렬: 최근 들은 | 최근 본
  const [sortType, setSortType] = useState<SortType>('recent_listened');
  // 현재 페이지 (1-based)
  const [currentPage, setCurrentPage] = useState(1);

  const list = activeTab === 'watching' ? MOCK_WATCHING : MOCK_COMPLETED;
  const totalPages = Math.max(1, Math.ceil(list.length / ITEMS_PER_PAGE));
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return list.slice(start, start + ITEMS_PER_PAGE);
  }, [list, currentPage]);

  const pageNumbers = useMemo(() => {
    const start = Math.floor((currentPage - 1) / PAGE_GROUP_SIZE) * PAGE_GROUP_SIZE;
    return Array.from({ length: Math.min(PAGE_GROUP_SIZE, totalPages - start) }, (_, i) => start + i + 1);
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      navigate('/login', { replace: true });
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [subRes, payRes, profileRes] = await Promise.all([
          getMySubscription().catch(() => null),
          getMyPaymentHistory().catch(() => []),
          getProfile().catch(() => null),
        ]);
        setSubscription(subRes ?? null);
        setPaymentHistory(Array.isArray(payRes) ? payRes : []);
        setProfile(profileRes ?? null);
        if (profileRes) {
          setProfileForm({
            username: profileRes.username ?? '',
            phone_number: profileRes.phone_number ?? '',
            birth_date: profileRes.birth_date ? profileRes.birth_date.slice(0, 10) : '',
            gender: profileRes.gender ?? '',
          });
        } else {
          setProfileForm({
            username: user.username ?? '',
            phone_number: '',
            birth_date: '',
            gender: '',
          });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : '정보를 불러오는데 실패했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [isAuthenticated, user?.id, navigate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.username.trim()) {
      setProfileError('이름을 입력해 주세요.');
      return;
    }
    try {
      setProfileSaving(true);
      setProfileError(null);
      const updated = await updateProfile({
        username: profileForm.username.trim(),
        phone_number: profileForm.phone_number.trim() || null,
        birth_date: profileForm.birth_date.trim() || null,
        gender: profileForm.gender.trim() || null,
      });
      setProfile(updated);
      setProfileEditing(false);
      await refreshUser();
    } catch (e) {
      setProfileError(e instanceof Error ? e.message : '프로필 수정에 실패했습니다.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleContinueListen = (item: LibraryItem) => {
    navigate(`/content/${item.contentId}`, { state: { episodeId: item.episodeId } });
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <GNB />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">내서재</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div
              className="w-10 h-10 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin"
              aria-hidden
            />
            <p className="mt-4 text-gray-600">로딩 중...</p>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* 좌측: 프로필 영역 (디자인: 연한 회색 박스, 닉네임, 월간 구독 버튼) */}
            <aside className="lg:w-[395px] flex-shrink-0">
              <div
                className="flex w-full max-w-[395px] flex-col items-center gap-2 rounded-lg border p-6"
                style={{
                  borderColor: '#DEE2E6',
                  background: '#F2F4F6',
                }}
              >
                <p className="w-full truncate text-center text-lg font-semibold text-gray-900" title={user.username ?? ''}>
                  {user.username ?? '사용자'}
                </p>
                <Link
                  to="/subscription"
                  className="flex items-center justify-center gap-1 rounded-lg bg-[#2563eb] px-4 py-1 text-white text-sm font-medium hover:bg-[#1d4ed8] transition-colors"
                  aria-label="월간 구독"
                >
                  월간 구독
                </Link>
              </div>
              {/* 기존 메뉴 접기: 구독/결제/성인인증/로그아웃은 별도 섹션으로 하단 또는 링크로 제공 */}
              <div className="mt-4 space-y-1">
                <Link
                  to="/subscription"
                  className="flex items-center justify-between px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
                >
                  <span className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#7C3AED]" aria-hidden />
                    구독 관리
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" aria-hidden />
                </Link>
                {!user.is_adult_verified && (
                  <div className="flex items-center gap-2 px-3 py-2 text-gray-600 text-sm">
                    <ShieldCheck className="w-4 h-4 text-gray-400" aria-hidden />
                    성인 인증
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setProfileEditing(true)}
                  className="w-full flex items-center justify-between px-3 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
                  aria-label="내 정보 수정"
                >
                  <span className="flex items-center gap-2">
                    <Pencil className="w-4 h-4 text-gray-500" aria-hidden />
                    내 정보
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center justify-between px-3 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
                  aria-label="로그아웃"
                >
                  <span className="flex items-center gap-2">
                    <LogOut className="w-4 h-4 text-gray-500" aria-hidden />
                    로그아웃
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" aria-hidden />
                </button>
              </div>
            </aside>

            {/* 우측: 시청중/완료 탭 + 리스트 + 페이지네이션 */}
            <div className="flex-1 min-w-0">
              {/* 탭: 시청중(n) | 완료(n) */}
              <div className="flex items-center justify-between gap-4 flex-wrap border-b border-gray-200 pb-2 mb-4">
                <div className="flex gap-6">
                  <button
                    type="button"
                    onClick={() => setActiveTab('watching')}
                    className={activeTab === 'watching'
                      ? 'text-gray-900 font-semibold border-b-2 border-[#2563eb] pb-1 -mb-0.5'
                      : 'text-gray-500 hover:text-gray-700'}
                    aria-selected={activeTab === 'watching'}
                    aria-label="시청중 목록"
                  >
                    시청중({MOCK_WATCHING.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('completed')}
                    className={activeTab === 'completed'
                      ? 'text-gray-900 font-semibold border-b-2 border-[#2563eb] pb-1 -mb-0.5'
                      : 'text-gray-500 hover:text-gray-700'}
                    aria-selected={activeTab === 'completed'}
                    aria-label="완료 목록"
                  >
                    완료({MOCK_COMPLETED.length})
                  </button>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <button
                    type="button"
                    onClick={() => setSortType('recent_listened')}
                    className={sortType === 'recent_listened' ? 'text-gray-900 font-medium' : 'hover:text-gray-700'}
                  >
                    최근 들은
                  </button>
                  <span aria-hidden>|</span>
                  <button
                    type="button"
                    onClick={() => setSortType('recent_watched')}
                    className={sortType === 'recent_watched' ? 'text-gray-900 font-medium' : 'hover:text-gray-700'}
                  >
                    최근 본
                  </button>
                </div>
              </div>

              {/* 리스트 */}
              <ul className="space-y-4">
                {paginatedList.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-4 p-2 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="relative flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden bg-gray-200">
                      <img
                        src={item.thumbnail}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      {item.isNew && (
                        <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-bl">
                          UP
                        </span>
                      )}
                      {item.isAdult && (
                        <span
                          className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#ec4899] flex items-center justify-center text-white text-xs font-bold"
                          aria-label="19세 이용가"
                        >
                          19
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {item.episodeNumber}회. {item.title}
                      </p>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {item.date}
                        <span className="mx-2" aria-hidden>|</span>
                        재생시간 : {item.playbackDuration}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleContinueListen(item)}
                      className="flex-shrink-0 px-4 py-2 rounded-lg bg-gray-200 text-gray-800 text-sm font-medium hover:bg-gray-300 transition-colors"
                      aria-label={`${item.title} 이어듣기`}
                    >
                      이어듣기
                    </button>
                  </li>
                ))}
              </ul>

              {/* 페이지네이션 */}
              {totalPages > 1 && (
                <nav
                  className="flex items-center justify-center gap-1 mt-8"
                  aria-label="페이지 네비게이션"
                >
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none"
                    aria-label="이전 페이지"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden />
                  </button>
                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCurrentPage(num)}
                      className={[
                        'min-w-[2.25rem] h-9 rounded-lg text-sm font-medium transition-colors',
                        num === currentPage
                          ? 'bg-gray-200 text-gray-900'
                          : 'text-gray-600 hover:bg-gray-100',
                      ].join(' ')}
                      aria-label={`${num}페이지`}
                      aria-current={num === currentPage ? 'page' : undefined}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none"
                    aria-label="다음 페이지"
                  >
                    <ChevronRightIcon className="w-5 h-5" aria-hidden />
                  </button>
                </nav>
              )}
            </div>
          </div>
        )}

        {/* 프로필 수정 모달/섹션: 기존 프로필 편집은 별도 페이지로 가거나 여기서 유지 */}
        {profileEditing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">내 정보 수정</h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                {profileError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                    {profileError}
                  </div>
                )}
                <div>
                  <label htmlFor="mypage-username" className="block text-sm font-medium text-gray-700 mb-1">
                    이름
                  </label>
                  <input
                    id="mypage-username"
                    type="text"
                    value={profileForm.username}
                    onChange={(e) => setProfileForm((f) => ({ ...f, username: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
                    minLength={2}
                    maxLength={100}
                    required
                    aria-label="이름"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">이메일</label>
                  <input
                    type="text"
                    value={user.email ?? ''}
                    disabled
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-gray-500"
                    aria-label="이메일 (수정 불가)"
                  />
                </div>
                <div>
                  <label htmlFor="mypage-phone" className="block text-sm font-medium text-gray-700 mb-1">
                    휴대폰 번호
                  </label>
                  <input
                    id="mypage-phone"
                    type="tel"
                    value={profileForm.phone_number}
                    onChange={(e) => setProfileForm((f) => ({ ...f, phone_number: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
                    placeholder="010-0000-0000"
                    aria-label="휴대폰 번호"
                  />
                </div>
                <div>
                  <label htmlFor="mypage-birth" className="block text-sm font-medium text-gray-700 mb-1">
                    생년월일
                  </label>
                  <input
                    id="mypage-birth"
                    type="date"
                    value={profileForm.birth_date}
                    onChange={(e) => setProfileForm((f) => ({ ...f, birth_date: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
                    max={new Date().toISOString().slice(0, 10)}
                    aria-label="생년월일"
                  />
                </div>
                <div>
                  <label htmlFor="mypage-gender" className="block text-sm font-medium text-gray-700 mb-1">
                    성별
                  </label>
                  <select
                    id="mypage-gender"
                    value={profileForm.gender}
                    onChange={(e) => setProfileForm((f) => ({ ...f, gender: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent"
                    aria-label="성별"
                  >
                    <option value="">선택 안 함</option>
                    <option value="male">남성</option>
                    <option value="female">여성</option>
                    <option value="other">기타</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileEditing(false);
                      setProfileError(null);
                      if (profile) {
                        setProfileForm({
                          username: profile.username ?? '',
                          phone_number: profile.phone_number ?? '',
                          birth_date: profile.birth_date ? profile.birth_date.slice(0, 10) : '',
                          gender: profile.gender ?? '',
                        });
                      }
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="flex-1 py-2.5 rounded-xl bg-[#7C3AED] text-white font-medium hover:bg-[#6d28d9] disabled:opacity-50 transition-colors"
                  >
                    {profileSaving ? '저장 중...' : '저장'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default MypagePage;
