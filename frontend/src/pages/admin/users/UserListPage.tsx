import { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Loader2, UserCheck, UserX, Shield, MoreVertical, Users } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import Pagination from '@/components/ui/Pagination';
import {
  getAdminUsers,
  updateAdminUser,
  type AdminUserListItem,
} from '@/services/usersApi';
import { clsx } from 'clsx';

const PAGE_SIZE = 20;

const ROLE_LABELS: Record<string, string> = {
  user: '일반',
  premium: '프리미엄',
  admin: '관리자',
};

const formatDate = (iso: string | null) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const UserListPage = () => {
  const [users, setUsers] = useState<AdminUserListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<string>('');

  const [menuOpenId, setMenuOpenId] = useState<number | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const fetchUsers = useCallback(async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminUsers({
        page: p,
        page_size: PAGE_SIZE,
        search: search || undefined,
        role: roleFilter || undefined,
        is_active: activeFilter === 'active' ? true : activeFilter === 'inactive' ? false : undefined,
      });
      setUsers(res.items);
      setTotal(res.total);
      setPage(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : '목록을 불러오지 못했습니다.');
      setUsers([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, activeFilter]);

  useEffect(() => {
    fetchUsers(1);
  }, [fetchUsers]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = () => {
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handlePageChange = (p: number) => {
    fetchUsers(p);
  };

  const handleToggleActive = async (user: AdminUserListItem) => {
    setMenuOpenId(null);
    if (!window.confirm(`${user.username}님을 ${user.is_active ? '비활성화' : '활성화'} 하시겠습니까?`)) return;
    setUpdatingId(user.id);
    setError(null);
    try {
      const updated = await updateAdminUser(user.id, { is_active: !user.is_active });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (e) {
      setError(e instanceof Error ? e.message : '변경에 실패했습니다.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleChangeRole = async (user: AdminUserListItem, newRole: string) => {
    setMenuOpenId(null);
    if (user.role === newRole) return;
    if (!window.confirm(`${user.username}님의 역할을 "${ROLE_LABELS[newRole] || newRole}"(으)로 변경하시겠습니까?`)) return;
    setUpdatingId(user.id);
    setError(null);
    try {
      const updated = await updateAdminUser(user.id, { role: newRole });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (e) {
      setError(e instanceof Error ? e.message : '역할 변경에 실패했습니다.');
    } finally {
      setUpdatingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <AdminLayout pageTitle="회원 관리" pageDescription="가입 회원 목록을 조회하고 상태·역할을 관리합니다.">
      <div className="space-y-4">
        {/* 검색 & 필터 - 출판사 탭과 동일 레이아웃 */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" aria-hidden />
              <input
                type="text"
                placeholder="이메일 또는 이름 검색..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                aria-label="이메일 또는 이름 검색"
              />
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button type="button" onClick={handleSearch} className="btn btn-primary inline-flex items-center gap-2">
              <Search className="w-4 h-4 shrink-0" />
              검색
            </button>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              aria-label="역할 필터"
            >
              <option value="">전체 역할</option>
              <option value="user">일반</option>
              <option value="premium">프리미엄</option>
              <option value="admin">관리자</option>
            </select>
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              aria-label="활성 상태 필터"
            >
              <option value="">전체 상태</option>
              <option value="active">활성</option>
              <option value="inactive">비활성</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-lg bg-red-50 text-red-700 text-sm" role="alert">
            {error}
          </div>
        )}

        {/* 카드 - 출판사 탭과 동일 card / card-header / card-body */}
        <div className="card flex-1">
          <div className="card-header text-base font-semibold text-gray-900 flex items-center justify-start w-full" style={{ textAlign: 'left' }}>
            <span className="inline-flex items-center gap-2">
              <Users className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
              회원 목록
            </span>
          </div>
          <div className="card-body h-[30rem] flex flex-col justify-between">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <span className="ml-3 text-gray-600">로딩 중...</span>
              </div>
            ) : users.length === 0 ? (
              <p className="text-center py-12 text-gray-500">검색 조건에 맞는 회원이 없습니다.</p>
            ) : (
              <>
                <div className="overflow-x-auto overflow-y-hidden">
                  <table className="min-w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b">
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">ID</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">이메일</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">이름</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">역할</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">상태</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">성인인증</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">구독</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">가입/로그인</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 w-24">관리</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-600">{user.id}</td>
                          <td className="px-4 py-3 text-sm text-gray-900 font-medium">{user.email ?? '-'}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{user.username}</td>
                          <td className="px-4 py-3 text-sm">
                            <span
                              className={clsx(
                                'px-2 py-1 rounded text-xs font-medium',
                                user.role === 'admin'
                                  ? 'bg-amber-100 text-amber-800'
                                  : user.role === 'premium'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-gray-100 text-gray-800'
                              )}
                            >
                              {ROLE_LABELS[user.role] ?? user.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(user)}
                              disabled={updatingId === user.id}
                              className={clsx(
                                'px-2 py-1 rounded text-xs font-medium cursor-pointer transition-opacity hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed',
                                user.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                              )}
                              aria-label={`상태 변경: ${user.is_active ? '활성' : '비활성'}`}
                            >
                              {updatingId === user.id ? '변경 중...' : user.is_active ? '활성' : '비활성'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {user.is_adult_verified ? 'Y' : '-'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {user.has_active_subscription ? '유료' : '-'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            <div>가입 {formatDate(user.created_at)}</div>
                            {user.last_login_at && (
                              <div className="text-xs text-gray-400">로그인 {formatDate(user.last_login_at)}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div
                              ref={menuOpenId === user.id ? menuRef : undefined}
                              className="relative inline-block"
                            >
                              <button
                                type="button"
                                onClick={() => setMenuOpenId(menuOpenId === user.id ? null : user.id)}
                                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                aria-label="관리 메뉴"
                                aria-expanded={menuOpenId === user.id}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              {menuOpenId === user.id && (
                                <div
                                  className={clsx(
                                    'absolute right-0 z-10 w-36 py-1 bg-white rounded-lg shadow-lg border border-gray-200',
                                    user.id === users[users.length - 1]?.id ? 'bottom-full mb-1' : 'top-full mt-1'
                                  )}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleToggleActive(user)}
                                    disabled={updatingId === user.id}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-900 hover:bg-gray-50 transition-colors disabled:opacity-50"
                                  >
                                    {updatingId === user.id ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : user.is_active ? (
                                      <UserX className="w-4 h-4" />
                                    ) : (
                                      <UserCheck className="w-4 h-4" />
                                    )}
                                    {user.is_active ? '비활성화' : '활성화'}
                                  </button>
                                  <div className="border-t border-gray-100 my-1" />
                                  <div className="px-3 py-1.5 text-xs text-gray-500 font-medium">역할 변경</div>
                                  {(['user', 'premium', 'admin'] as const).map((r) => (
                                    <button
                                      key={r}
                                      type="button"
                                      onClick={() => handleChangeRole(user, r)}
                                      disabled={updatingId === user.id || user.role === r}
                                      className={clsx(
                                        'w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 transition-colors disabled:opacity-50',
                                        user.role === r ? 'text-primary font-medium' : 'text-gray-900'
                                      )}
                                    >
                                      {user.role === r && <Shield className="w-4 h-4" />}
                                      {ROLE_LABELS[r]}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!loading && total > 0 && (
                  <div className="flex justify-center mt-4 pt-4 border-t border-gray-200">
                    <Pagination
                      currentPage={page}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default UserListPage;
