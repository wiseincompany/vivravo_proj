import { useState, useEffect, useCallback, useRef } from 'react';
import { MoreVertical, Pencil, Trash2, Plus, BookOpen, Languages } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import Pagination from '@/components/ui/Pagination';
import {
  getCategories,
  getParentCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getLanguages,
  createLanguage,
  updateLanguage,
  deleteLanguage,
  type CategoryItem,
  type LanguageItem,
} from '@/services/masterApi';
import { clsx } from 'clsx';

const GENRE_PAGE_SIZE = 5;

const MasterPage = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [totalCategories, setTotalCategories] = useState(0);
  const [genrePage, setGenrePage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [genreMenuOpen, setGenreMenuOpen] = useState<number | null>(null);
  const [editModal, setEditModal] = useState<{ id: number; name: string; parent_id: number | null } | null>(null);
  const [addModal, setAddModal] = useState(false);
  const [parentOptions, setParentOptions] = useState<CategoryItem[]>([]);
  const [newName, setNewName] = useState('');
  const [newParentId, setNewParentId] = useState<number | ''>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const genreMenuRef = useRef<HTMLDivElement>(null);

  const [languages, setLanguages] = useState<LanguageItem[]>([]);
  const [languagesLoading, setLanguagesLoading] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState<number | null>(null);
  const [languageEditModal, setLanguageEditModal] = useState<LanguageItem | null>(null);
  const [languageAddModal, setLanguageAddModal] = useState(false);
  const [langCode, setLangCode] = useState('');
  const [langName, setLangName] = useState('');
  const [langSortOrder, setLangSortOrder] = useState(0);
  const languageMenuRef = useRef<HTMLDivElement>(null);

  const fetchCategories = useCallback(async (page: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCategories(page, GENRE_PAGE_SIZE);
      setCategories(res.items);
      setTotalCategories(res.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : '장르 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchParentOptions = useCallback(async () => {
    try {
      const list = await getParentCategories();
      setParentOptions(list);
    } catch {
      setParentOptions([]);
    }
  }, []);

  useEffect(() => {
    fetchCategories(genrePage);
  }, [genrePage, fetchCategories]);

  useEffect(() => {
    fetchParentOptions();
  }, [fetchParentOptions]);

  const fetchLanguages = useCallback(async () => {
    setLanguagesLoading(true);
    setError(null);
    try {
      const list = await getLanguages();
      setLanguages(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : '언어 목록을 불러오지 못했습니다.');
      setLanguages([]);
    } finally {
      setLanguagesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLanguages();
  }, [fetchLanguages]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (genreMenuRef.current && !genreMenuRef.current.contains(e.target as Node)) setGenreMenuOpen(null);
      if (languageMenuRef.current && !languageMenuRef.current.contains(e.target as Node)) setLanguageMenuOpen(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleEditGenre = (item: CategoryItem) => {
    setEditModal({ id: item.id, name: item.name, parent_id: item.parent_id });
    setNewName(item.name);
    setNewParentId(item.parent_id ?? '');
    setGenreMenuOpen(null);
  };

  const handleSaveEdit = async () => {
    if (!editModal) return;
    setSaving(true);
    setError(null);
    try {
      await updateCategory(editModal.id, {
        name: newName.trim(),
        parent_id: newParentId === '' ? null : Number(newParentId),
      });
      setEditModal(null);
      await fetchCategories(genrePage);
    } catch (e) {
      setError(e instanceof Error ? e.message : '수정에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteGenre = async (id: number, name: string) => {
    if (!window.confirm(`"${name}" 장르를 삭제하시겠습니까?`)) return;
    setGenreMenuOpen(null);
    setError(null);
    try {
      await deleteCategory(id);
      await fetchCategories(genrePage);
    } catch (e) {
      setError(e instanceof Error ? e.message : '삭제에 실패했습니다.');
    }
  };

  const handleOpenAdd = () => {
    setAddModal(true);
    setNewName('');
    setNewParentId('');
    setError(null);
  };

  const handleSaveAdd = async () => {
    const name = newName.trim();
    if (!name) {
      setError('이름을 입력해주세요.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createCategory({
        name,
        parent_id: newParentId === '' ? null : Number(newParentId),
      });
      setAddModal(false);
      await fetchCategories(genrePage);
      await fetchParentOptions();
    } catch (e) {
      setError(e instanceof Error ? e.message : '추가에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const totalGenrePages = Math.max(1, Math.ceil(totalCategories / GENRE_PAGE_SIZE));

  const handleLanguageEdit = (item: LanguageItem) => {
    setLanguageEditModal(item);
    setLangCode(item.code);
    setLangName(item.name);
    setLangSortOrder(item.sort_order);
    setLanguageMenuOpen(null);
  };

  const handleLanguageSaveEdit = async () => {
    if (!languageEditModal) return;
    setSaving(true);
    setError(null);
    try {
      await updateLanguage(languageEditModal.id, {
        code: langCode.trim(),
        name: langName.trim(),
        sort_order: langSortOrder,
      });
      setLanguageEditModal(null);
      await fetchLanguages();
    } catch (e) {
      setError(e instanceof Error ? e.message : '수정에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleLanguageAdd = async () => {
    if (!langCode.trim() || !langName.trim()) {
      setError('코드와 이름을 입력해주세요.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createLanguage({ code: langCode.trim(), name: langName.trim(), sort_order: langSortOrder });
      setLanguageAddModal(false);
      setLangCode('');
      setLangName('');
      setLangSortOrder(0);
      await fetchLanguages();
    } catch (e) {
      setError(e instanceof Error ? e.message : '추가에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleLanguageDelete = async (id: number, name: string) => {
    if (!window.confirm(`"${name}" 언어를 삭제하시겠습니까?`)) return;
    setLanguageMenuOpen(null);
    try {
      await deleteLanguage(id);
      await fetchLanguages();
    } catch (e) {
      setError(e instanceof Error ? e.message : '삭제에 실패했습니다.');
    }
  };

  return (
    <AdminLayout pageTitle="마스터관리" pageDescription="장르, 언어를 관리합니다.">
      <div className="space-y-6">
        {error && (
          <div className="px-4 py-3 rounded-lg bg-red-50 text-red-700 text-sm" role="alert">
            {error}
          </div>
        )}

        {/* 장르 관리 - 출판사 탭 디자인 */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1" />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleOpenAdd}
                className="btn btn-primary inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>장르 추가</span>
              </button>
            </div>
          </div>

          <div className="card flex-1">
            <div className="card-header text-base font-semibold text-gray-900 flex items-center justify-start w-full" style={{ textAlign: 'left' }}>
              <span className="inline-flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                장르 목록
              </span>
            </div>
            <div className="card-body flex flex-col">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <span className="ml-3 text-gray-600">로딩 중...</span>
                </div>
              ) : categories.length === 0 ? (
                <p className="text-center py-12 text-gray-500">등록된 장르가 없습니다.</p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">이름</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">대분류</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">정렬</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 w-24">관리</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categories.map((item) => (
                          <tr key={item.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900 font-medium">{item.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{item.parent_name ?? '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{item.sort_order}</td>
                            <td className="px-4 py-3 text-right">
                              <div
                                ref={genreMenuOpen === item.id ? genreMenuRef : undefined}
                                className="relative inline-block"
                              >
                                <button
                                  type="button"
                                  onClick={() => setGenreMenuOpen(genreMenuOpen === item.id ? null : item.id)}
                                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                  aria-label="관리 메뉴"
                                  aria-expanded={genreMenuOpen === item.id}
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                                {genreMenuOpen === item.id && (
                                  <div
                                    className={clsx(
                                      'absolute right-0 z-10 w-36 py-1 bg-white rounded-lg shadow-lg border border-gray-200',
                                      item.id === categories[categories.length - 1]?.id ? 'bottom-full mb-1' : 'top-full mt-1'
                                    )}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleEditGenre(item)}
                                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-900 hover:bg-gray-50 transition-colors"
                                    >
                                      <Pencil className="w-4 h-4" />
                                      수정
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteGenre(item.id, item.name)}
                                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      삭제
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {!loading && totalCategories > 0 && (
                    <div className="flex justify-center mt-4 pt-4 border-t border-gray-200">
                      <Pagination
                        currentPage={genrePage}
                        totalPages={totalGenrePages}
                        onPageChange={(p) => setGenrePage(p)}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* 언어 관리 - 출판사 탭 디자인 */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1" />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setLanguageAddModal(true);
                  setLangCode('');
                  setLangName('');
                  setLangSortOrder(0);
                  setError(null);
                }}
                className="btn btn-primary inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>언어 추가</span>
              </button>
            </div>
          </div>

          <div className="card flex-1">
            <div className="card-header text-base font-semibold text-gray-900 flex items-center justify-start w-full" style={{ textAlign: 'left' }}>
              <span className="inline-flex items-center gap-2">
                <Languages className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                언어 목록
              </span>
            </div>
            <div className="card-body h-[30rem] min-h-0 flex flex-col justify-between">
              {languagesLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <span className="ml-3 text-gray-600">로딩 중...</span>
                </div>
              ) : languages.length === 0 ? (
                <p className="text-center py-12 text-gray-500">등록된 언어가 없습니다.</p>
              ) : (
                <div className="overflow-x-auto overflow-y-auto min-h-0 flex-1">
                  <table className="min-w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b">
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">코드</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">이름</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">정렬</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 w-24">관리</th>
                      </tr>
                    </thead>
                    <tbody>
                      {languages.map((item) => (
                        <tr key={item.id} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-900 font-medium">{item.code}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{item.name}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{item.sort_order}</td>
                          <td className="px-4 py-3 text-right">
                            <div
                              ref={languageMenuOpen === item.id ? languageMenuRef : undefined}
                              className="relative inline-block"
                            >
                              <button
                                type="button"
                                onClick={() => setLanguageMenuOpen(languageMenuOpen === item.id ? null : item.id)}
                                className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                aria-label="관리 메뉴"
                                aria-expanded={languageMenuOpen === item.id}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              {languageMenuOpen === item.id && (
                                <div
                                  className={clsx(
                                    'absolute right-0 z-10 w-36 py-1 bg-white rounded-lg shadow-lg border border-gray-200',
                                    item.id === languages[languages.length - 1]?.id ? 'bottom-full mb-1' : 'top-full mt-1'
                                  )}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleLanguageEdit(item)}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-900 hover:bg-gray-50 transition-colors"
                                  >
                                    <Pencil className="w-4 h-4" />
                                    수정
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleLanguageDelete(item.id, item.name)}
                                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                    삭제
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 수정 모달 */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">장르 수정</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">대분류</label>
                <select
                  value={newParentId}
                  onChange={(e) => setNewParentId(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">없음 (대분류)</option>
                  {parentOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditModal(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                취소
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveEdit}
                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 추가 모달 */}
      {addModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">장르 추가</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="장르명 입력"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">대분류</label>
                <select
                  value={newParentId}
                  onChange={(e) => setNewParentId(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">없음 (대분류)</option>
                  {parentOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                취소
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAdd}
                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? '추가 중...' : '추가'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 언어 수정 모달 */}
      {languageEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">언어 수정</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">코드</label>
                <input
                  type="text"
                  value={langCode}
                  onChange={(e) => setLangCode(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
                <input
                  type="text"
                  value={langName}
                  onChange={(e) => setLangName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">정렬</label>
                <input
                  type="number"
                  value={langSortOrder}
                  onChange={(e) => setLangSortOrder(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLanguageEditModal(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                취소
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleLanguageSaveEdit}
                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 언어 추가 모달 */}
      {languageAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">언어 추가</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">코드</label>
                <input
                  type="text"
                  value={langCode}
                  onChange={(e) => setLangCode(e.target.value)}
                  placeholder="ko, en, ja"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">이름</label>
                <input
                  type="text"
                  value={langName}
                  onChange={(e) => setLangName(e.target.value)}
                  placeholder="한국어"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">정렬</label>
                <input
                  type="number"
                  value={langSortOrder}
                  onChange={(e) => setLangSortOrder(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLanguageAddModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                취소
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleLanguageAdd}
                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                {saving ? '추가 중...' : '추가'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default MasterPage;
