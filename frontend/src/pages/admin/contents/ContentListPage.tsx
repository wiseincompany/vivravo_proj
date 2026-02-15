import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Edit,
  Sparkles,
  Search,
  Upload,
  Download,
  X,
  Plus,
  FileText,
  FileUp,
  MoreVertical,
  RotateCcw,
  Hash,
  Trash2,
} from 'lucide-react';
import { getContentsForAdmin, deleteContent, ContentAdminItem } from '@/services/contentApi';
import Pagination from '@/components/ui/Pagination';
import { createAIJob } from '@/services/aiApi';
import AdminLayout from '@/components/layout/AdminLayout';
import { clsx } from 'clsx';

const ContentListPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [contents, setContents] = useState<ContentAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [keywordQuery, setKeywordQuery] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE = 10;

  const searchParams = new URLSearchParams(location.search);
  const initialStatusFilter = searchParams.get('status') || 'all';
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isCreatingJob, setIsCreatingJob] = useState<number | null>(null);
  const [showExcelUpload, setShowExcelUpload] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    created_count: number;
    error_count: number;
    errors: string[];
  } | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, typeFilter, appliedSearch, appliedKeyword]);

  useEffect(() => {
    fetchContents();
  }, [statusFilter, typeFilter, page, appliedSearch, appliedKeyword]);

  const fetchContents = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: Record<string, string | number> = {
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (typeFilter !== 'all') params.content_type = typeFilter;
      const searchCombined = [appliedSearch, appliedKeyword].filter(Boolean).join(' ').trim();
      if (searchCombined) params.search = searchCombined;
      const data = await getContentsForAdmin(params);
      setContents(data.items);
      setTotal(data.total);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '콘텐츠 목록을 불러오는데 실패했습니다.';
      console.error('Failed to fetch contents:', err);
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (contentId: number) => {
    navigate(`/admin/contents/${contentId}/edit`);
    setOpenMenuId(null);
  };

  const handleDelete = async (contentId: number, title: string) => {
    if (!window.confirm(`"${title}" 콘텐츠를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`)) {
      return;
    }
    try {
      setDeletingId(contentId);
      await deleteContent(contentId);
      setOpenMenuId(null);
      if (contents.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await fetchContents();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '콘텐츠 삭제에 실패했습니다.';
      console.error('Failed to delete content:', err);
      alert(message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCreateAIJob = async (contentId: number) => {
    try {
      setIsCreatingJob(contentId);
      await createAIJob({
        job_type: 'SHORTS_GEN',
        content_id: contentId,
      });
      alert('AI 작업이 생성되었습니다.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI 작업 생성에 실패했습니다.';
      console.error('Failed to create AI job:', err);
      alert(message);
    } finally {
      setIsCreatingJob(null);
      setOpenMenuId(null);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const token = localStorage.getItem('access_token');
      if (!token) {
        alert('로그인이 필요합니다.');
        return;
      }

      const response = await fetch('/api/v1/contents/excel-template', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('템플릿 다운로드에 실패했습니다.');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'content_upload_template.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '템플릿 다운로드에 실패했습니다.';
      console.error('Failed to download template:', err);
      alert(message);
    }
  };

  const handleExcelUpload = async () => {
    if (!excelFile) {
      alert('엑셀 파일을 선택해주세요.');
      return;
    }

    try {
      setUploading(true);
      setUploadResult(null);

      const token = localStorage.getItem('access_token');
      if (!token) {
        alert('로그인이 필요합니다.');
        return;
      }

      const formData = new FormData();
      formData.append('excel_file', excelFile);

      const response = await fetch('/api/v1/contents/bulk-upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || '엑셀 업로드에 실패했습니다.');
      }

      const result = await response.json();
      setUploadResult(result);

      if (result.created_count > 0) {
        await fetchContents();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '엑셀 업로드에 실패했습니다.';
      console.error('Failed to upload excel:', err);
      alert(message);
    } finally {
      setUploading(false);
    }
  };

  const getStatusDisplay = (status: string) => {
    const statusMap: Record<string, { label: string; subLabel?: string; badgeClass: string }> = {
      published: { label: '게시됨', subLabel: '정상', badgeClass: 'bg-[#0d6efd] text-white' },
      draft: { label: '임시저장', badgeClass: 'bg-gray-200 text-gray-600' },
      completed: { label: '완결', subLabel: '정상', badgeClass: 'bg-[#0d6efd] text-white' },
      suspended: { label: '검토중', subLabel: '중지', badgeClass: 'bg-[#0d6efd] text-white' },
      hidden: { label: '숨김', badgeClass: 'bg-gray-200 text-gray-600' },
    };
    return statusMap[status] || { label: status, badgeClass: 'bg-gray-200 text-gray-600' };
  };

  const getTypeLabel = (type: string) => {
    const typeMap: Record<string, string> = {
      web_novel: '웹소설',
      audiobook: '오디오북',
      shorts: '웹툰/만화',
      audio_summary: '오디오 요약',
    };
    return typeMap[type] || type;
  };

  const handleSearch = () => {
    setAppliedSearch(searchQuery);
    setAppliedKeyword(keywordQuery);
    setPage(1);
  };

  const handleReset = () => {
    setSearchQuery('');
    setKeywordQuery('');
    setAppliedSearch('');
    setAppliedKeyword('');
    setStatusFilter('all');
    setTypeFilter('all');
    setPage(1);
  };

  const headerActions = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setShowExcelUpload(true)}
        className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 transition-colors font-medium"
      >
        <FileUp className="w-4 h-4" />
        엑셀 업로드
      </button>
      <button
        type="button"
        onClick={() => navigate('/admin/contents/new')}
        className="inline-flex items-center gap-2 px-4 py-2 bg-[#0d6efd] text-white rounded-lg hover:bg-[#0b5ed7] transition-colors font-medium"
      >
        <Plus className="w-4 h-4" />
        콘텐츠 등록
      </button>
    </div>
  );

  return (
    <AdminLayout
      pageTitle="콘텐츠 관리"
      pageDescription="콘텐츠를 관리합니다."
      headerActions={headerActions}
    >
      <div className="space-y-6">
        {/* 검색 및 필터 */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="작품명, 출판사, CP사 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0d6efd] focus:border-transparent"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0d6efd] w-full lg:w-auto"
            >
              <option value="all">전체</option>
              <option value="web_novel">웹소설</option>
              <option value="audiobook">오디오북</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0d6efd] w-full lg:w-auto"
            >
              <option value="all">전체</option>
              <option value="draft">임시저장</option>
              <option value="published">게시됨</option>
              <option value="completed">완결</option>
              <option value="suspended">중지</option>
              <option value="hidden">숨김</option>
            </select>

            <div className="relative flex-1">
              <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="#키워드 검색 (회귀, 재벌...)"
                value={keywordQuery}
                onChange={(e) => setKeywordQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0d6efd] focus:border-transparent"
              />
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 transition-colors font-medium"
            >
              <RotateCcw className="w-4 h-4" />
              초기화
            </button>

            <button
              type="button"
              onClick={handleSearch}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0d6efd] text-white rounded-lg hover:bg-[#0b5ed7] transition-colors font-medium"
            >
              <Search className="w-4 h-4" />
              검색
            </button>
          </div>
        </div>

        {/* 콘텐츠 목록 */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-200">
            <FileText className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">콘텐츠 목록</h2>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-4 border-[#0d6efd] border-t-transparent rounded-full animate-spin" />
              <p className="ml-3 text-gray-700">로딩 중...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 m-4">
              <p className="text-red-700">{error}</p>
            </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      대표이미지
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      작품명
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      에피소드 수
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      최근에피소드
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      상태
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      등록일
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      수정일
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                      {' '}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {contents.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                        콘텐츠가 없습니다.
                      </td>
                    </tr>
                  ) : (
                    contents.map((content) => {
                      const statusDisplay = getStatusDisplay(content.status);
                      return (
                        <tr key={content.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="w-12 h-16 rounded overflow-hidden bg-gray-200 flex-shrink-0">
                              {content.thumbnail_url || content.cover_image_url ? (
                                <img
                                  src={content.thumbnail_url || content.cover_image_url}
                                  alt={content.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                                  이미지 없음
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-gray-900">{content.title}</div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              {getTypeLabel(content.content_type)}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                            {content.total_episodes > 0
                              ? `${content.latest_episode?.episode_number ?? content.total_episodes} / ${content.total_episodes}`
                              : '— / —'}
                          </td>
                          <td className="px-6 py-4">
                            {content.latest_episode ? (
                              <div>
                                <div className="text-sm text-gray-900">
                                  {content.latest_episode.episode_number}화 - {content.latest_episode.title}
                                </div>
                                <div className="text-xs text-gray-500 mt-0.5">
                                  {new Date(content.latest_episode.updated_at).toLocaleDateString('ko-KR')}
                                </div>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-400">—</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-1">
                              <span
                                className={clsx(
                                  'inline-flex px-2 py-1 text-xs font-medium rounded',
                                  statusDisplay.badgeClass
                                )}
                              >
                                {statusDisplay.label}
                              </span>
                              {statusDisplay.subLabel && (
                                <div className="text-xs text-gray-500">{statusDisplay.subLabel}</div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {new Date(content.created_at).toLocaleDateString('ko-KR')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {new Date(content.updated_at).toLocaleDateString('ko-KR')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setOpenMenuId(openMenuId === content.id ? null : content.id)}
                                className="p-2 rounded hover:bg-gray-100 transition-colors"
                                aria-label="메뉴 열기"
                              >
                                <MoreVertical className="w-4 h-4 text-gray-600" />
                              </button>
                              {openMenuId === content.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-10"
                                    onClick={() => setOpenMenuId(null)}
                                    aria-hidden="true"
                                  />
                                  <div className="absolute right-0 mt-1 w-40 py-1 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(content.id)}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                    >
                                      <Edit className="w-4 h-4" />
                                      수정
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleCreateAIJob(content.id)}
                                      disabled={isCreatingJob === content.id}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50"
                                    >
                                      <Sparkles className="w-4 h-4" />
                                      {isCreatingJob === content.id ? '처리 중...' : 'AI 작업 요청'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(content.id, content.title)}
                                      disabled={deletingId === content.id}
                                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 disabled:opacity-50"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      {deletingId === content.id ? '삭제 중...' : '삭제'}
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {contents.length > 0 && total > 0 && (
              <div className="grid grid-cols-3 gap-4 items-center px-6 py-4 border-t border-gray-200">
                <p className="text-sm text-gray-600">
                  {(page - 1) * PAGE_SIZE + 1} - {Math.min(page * PAGE_SIZE, total)} / 총 {total}개
                </p>
                <div className="flex justify-center">
                  <Pagination
                    currentPage={page}
                    totalPages={Math.ceil(total / PAGE_SIZE) || 1}
                    onPageChange={setPage}
                  />
                </div>
                <div />
              </div>
            )}
            </>
          )}
        </div>

        {/* 엑셀 업로드 모달 */}
        {showExcelUpload && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-800">엑셀 파일로 콘텐츠 일괄 업로드</h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowExcelUpload(false);
                    setExcelFile(null);
                    setUploadResult(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                  aria-label="닫기"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-900 mb-1">엑셀 템플릿 다운로드</p>
                      <p className="text-xs text-blue-700">템플릿을 다운로드하여 형식에 맞게 작성하세요.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    >
                      <Download className="w-4 h-4" />
                      템플릿 다운로드
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    엑셀 파일 선택 (.xlsx, .xls)
                  </label>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0d6efd]"
                  />
                  {excelFile && (
                    <p className="mt-2 text-sm text-gray-600">선택된 파일: {excelFile.name}</p>
                  )}
                </div>

                {uploadResult && (
                  <div
                    className={clsx(
                      'border rounded-lg p-4',
                      uploadResult.error_count === 0
                        ? 'bg-green-50 border-green-200'
                        : 'bg-yellow-50 border-yellow-200'
                    )}
                  >
                    <h4 className="font-semibold mb-2">
                      {uploadResult.error_count === 0 ? '✅ 업로드 완료' : '⚠️ 업로드 완료 (일부 오류)'}
                    </h4>
                    <p className="text-sm mb-2">
                      성공: <span className="font-semibold text-green-700">{uploadResult.created_count}개</span>
                      {uploadResult.error_count > 0 && (
                        <>
                          {' | '}
                          실패: <span className="font-semibold text-red-700">{uploadResult.error_count}개</span>
                        </>
                      )}
                    </p>
                    {uploadResult.errors.length > 0 && (
                      <div className="mt-2">
                        <p className="text-sm font-medium text-gray-700 mb-1">오류 목록:</p>
                        <ul className="text-xs text-gray-600 space-y-1 max-h-32 overflow-y-auto">
                          {uploadResult.errors.map((err, index) => (
                            <li key={index} className="list-disc list-inside">
                              {err}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowExcelUpload(false);
                      setExcelFile(null);
                      setUploadResult(null);
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={handleExcelUpload}
                    disabled={!excelFile || uploading}
                    className="px-4 py-2 bg-[#0d6efd] text-white rounded-lg hover:bg-[#0b5ed7] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        업로드 중...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        업로드
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default ContentListPage;
