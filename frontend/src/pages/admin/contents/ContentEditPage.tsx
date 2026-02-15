import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Save, X, Upload, Image as ImageIcon, Plus, Trash2, FileText, Music } from 'lucide-react';
import {
  getContentDetail,
  createContent,
  updateContent,
  getEpisodes,
  createEpisode,
  deleteEpisode,
  Episode,
  EpisodeCreateRequest,
} from '@/services/contentApi';
import { getWorks, getWork, type WorkListItem, type WorkDetail } from '@/services/contractsApi';
import AdminLayout from '@/components/layout/AdminLayout';
import { clsx } from 'clsx';

const contentSchema = z.object({
  title: z.string().min(1, '제목을 입력해주세요.'),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  content_type: z.string().min(1, '콘텐츠 타입을 선택해주세요.'),
  author_name: z.string().min(1, '작가명을 입력해주세요.'),
  narrator_name: z.string().optional(),  // 성우명 (오디오북용)
  publisher: z.string().optional(),  // 출판사
  age_rating: z.string().default('all'),
  // is_premium: z.boolean().default(false),  // 프리미엄 콘텐츠 주석처리
  first_episode_free: z.boolean().default(true),
});

type ContentFormData = z.infer<typeof contentSchema>;

const ContentEditPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = id !== 'new' && id !== undefined;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  const [works, setWorks] = useState<WorkListItem[]>([]);
  const [worksLoading, setWorksLoading] = useState(false);
  const [selectedWorkId, setSelectedWorkId] = useState<number | ''>('');
  const [selectedWork, setSelectedWork] = useState<WorkDetail | null>(null);
  
  // 화자명-성우명 리스트 상태
  interface NarratorItem {
    character: string;
    narrator: string;
  }
  const [narratorList, setNarratorList] = useState<NarratorItem[]>([]);
  
  // 에피소드 관리 상태
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [pendingEpisodes, setPendingEpisodes] = useState<EpisodeCreateRequest[]>([]); // 새 콘텐츠 등록 시 임시 저장
  const [showEpisodeForm, setShowEpisodeForm] = useState(false);
  const [editingEpisode, setEditingEpisode] = useState<Episode | null>(null);
  const [episodeLoading, setEpisodeLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ContentFormData>({
    resolver: zodResolver(contentSchema),
    defaultValues: {
      content_type: 'web_novel',
      age_rating: 'all',
      // is_premium: false,  // 프리미엄 콘텐츠 주석처리
      first_episode_free: true,
    },
  });

  const contentType = watch('content_type');

  useEffect(() => {
    if (isEditMode && id) {
      fetchContent(parseInt(id));
      fetchEpisodes(parseInt(id));
    }
  }, [isEditMode, id]);

  useEffect(() => {
    if (!isEditMode) {
      setWorksLoading(true);
      getWorks({ limit: 100, skip: 0 })
        .then((res) => setWorks(res.items))
        .catch(() => setWorks([]))
        .finally(() => setWorksLoading(false));
    }
  }, [isEditMode]);

  const handleWorkSelect = async (workId: number | '') => {
    setSelectedWorkId(workId);
    setSelectedWork(null);
    if (!workId) return;
    try {
      const w = await getWork(workId);
      setSelectedWork(w);
      setValue('title', w.title_ko);
      setValue('subtitle', w.subtitle ?? '');
      setValue('description', w.description ?? '');
      setValue('author_name', w.work_authors?.length
        ? (w.work_authors.map((a) => a.author_name).filter(Boolean).join(', ') || '')
        : (w as unknown as { authors?: string }).authors ?? '');
      setValue('publisher', w.publisher?.cp_name ?? '');
      const fmt = w.format;
      if (fmt === 'web_novel' || fmt === 'audiobook') setValue('content_type', fmt);
    } catch {
      setError('작품 정보를 불러오지 못했습니다.');
    }
  };

  const fetchContent = async (contentId: number) => {
    try {
      setLoading(true);
      const content = await getContentDetail(contentId);
      setValue('title', content.title);
      setValue('subtitle', content.subtitle || '');
      setValue('description', content.description || '');
      setValue('content_type', content.content_type);
      setValue('author_name', content.author_name);
      setValue('publisher', (content as any).publisher || '');
      
      // narrator_name을 JSON 파싱하여 리스트로 변환
      const narratorName = (content as any).narrator_name || '';
      if (narratorName) {
        try {
          const parsed = JSON.parse(narratorName);
          if (Array.isArray(parsed)) {
            setNarratorList(parsed);
          } else {
            // 단일 문자열인 경우 빈 배열로 처리
            setNarratorList([]);
          }
        } catch {
          // JSON 파싱 실패 시 빈 배열로 처리
          setNarratorList([]);
        }
      } else {
        setNarratorList([]);
      }
      
      setValue('age_rating', content.age_rating);
      // setValue('is_premium', content.is_premium);  // 프리미엄 콘텐츠 주석처리
      setValue('first_episode_free', content.first_episode_free);

      if (content.thumbnail_url) {
        setThumbnailPreview(content.thumbnail_url);
      }
    } catch (err: any) {
      console.error('Failed to fetch content:', err);
      setError(err.message || '콘텐츠 정보를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEpisodes = async (contentId: number) => {
    try {
      const data = await getEpisodes(contentId);
      setEpisodes(data.sort((a, b) => a.episode_number - b.episode_number));
    } catch (err: any) {
      console.error('Failed to fetch episodes:', err);
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnailFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: ContentFormData) => {
    try {
      setError(null);
      if (!isEditMode && !selectedWorkId) {
        setError('작품을 선택해주세요.');
        return;
      }
      setLoading(true);

      // narratorList를 JSON 문자열로 변환
      const narratorNameJson = narratorList.length > 0 ? JSON.stringify(narratorList) : null;

      if (isEditMode && id) {
        // 수정 모드 - FormData 사용 (이미지 파일 업로드 지원)
        const formData = new FormData();
        formData.append('title', data.title);
        if (data.subtitle) formData.append('subtitle', data.subtitle);
        if (data.description) formData.append('description', data.description);
        if (narratorNameJson) {
          formData.append('narrator_name', narratorNameJson);
        }
        if (data.publisher) {
          formData.append('publisher', data.publisher);
        }
        formData.append('age_rating', data.age_rating);
        // formData.append('is_premium', data.is_premium.toString());  // 프리미엄 콘텐츠 주석처리
        // formData.append('first_episode_free', data.first_episode_free.toString());  // 첫화 무료 주석처리

        // 이미지 파일이 있는 경우에만 추가
        if (thumbnailFile) {
          formData.append('thumbnail', thumbnailFile);
        }

        await updateContent(parseInt(id), formData);
        alert('콘텐츠가 수정되었습니다.');
      } else {
        // 생성 모드
        const formData = new FormData();
        formData.append('title', data.title);
        if (data.subtitle) formData.append('subtitle', data.subtitle);
        if (data.description) formData.append('description', data.description);
        formData.append('content_type', data.content_type);
        formData.append('author_name', data.author_name);
        if (narratorNameJson) {
          formData.append('narrator_name', narratorNameJson);
        }
        if (data.publisher) {
          formData.append('publisher', data.publisher);
        }
        formData.append('age_rating', data.age_rating);
        // formData.append('is_premium', data.is_premium.toString());  // 프리미엄 콘텐츠 주석처리
        // formData.append('first_episode_free', data.first_episode_free.toString());  // 첫화 무료 주석처리

        if (thumbnailFile) {
          formData.append('thumbnail', thumbnailFile);
        }

        const createdContent = await createContent(formData);
        
        // 임시 저장된 에피소드들을 일괄 생성
        if (pendingEpisodes.length > 0) {
          try {
            for (const episodeData of pendingEpisodes) {
              await createEpisode(createdContent.id, episodeData);
            }
            alert(`콘텐츠가 생성되었습니다. (목차 ${pendingEpisodes.length}개 포함)`);
            setPendingEpisodes([]);
          } catch (err: any) {
            console.error('Failed to create episodes:', err);
            alert('콘텐츠는 생성되었지만 일부 목차 추가에 실패했습니다.');
          }
        } else {
          alert('콘텐츠가 생성되었습니다.');
        }
        
        navigate(`/admin/contents/${createdContent.id}/edit`);
      }
    } catch (err: any) {
      console.error('Failed to save content:', err);
      setError(err.message || '콘텐츠 저장에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddEpisode = async (episodeData: EpisodeCreateRequest) => {
    if (isEditMode && id) {
      // 수정 모드: 즉시 저장
      try {
        setEpisodeLoading(true);
        await createEpisode(parseInt(id), episodeData);
        await fetchEpisodes(parseInt(id));
        setShowEpisodeForm(false);
        alert('에피소드가 추가되었습니다.');
      } catch (err: any) {
        console.error('Failed to create episode:', err);
        alert(err.message || '에피소드 추가에 실패했습니다.');
      } finally {
        setEpisodeLoading(false);
      }
    } else {
      // 생성 모드: 임시 저장 (콘텐츠 생성 후 일괄 저장)
      setPendingEpisodes([...pendingEpisodes, episodeData]);
      setShowEpisodeForm(false);
      alert('목차가 추가되었습니다. 콘텐츠 저장 시 함께 저장됩니다.');
    }
  };

  const handleDeleteEpisode = async (episodeId: number) => {
    if (!isEditMode || !id) {
      return;
    }

    if (!confirm('정말 이 에피소드를 삭제하시겠습니까?')) {
      return;
    }

    try {
      setEpisodeLoading(true);
      await deleteEpisode(parseInt(id), episodeId);
      await fetchEpisodes(parseInt(id));
      alert('에피소드가 삭제되었습니다.');
    } catch (err: any) {
      console.error('Failed to delete episode:', err);
      alert(err.message || '에피소드 삭제에 실패했습니다.');
    } finally {
      setEpisodeLoading(false);
    }
  };

  if (loading && isEditMode) {
    return (
      <AdminLayout pageTitle={isEditMode ? '콘텐츠 수정' : '콘텐츠 등록'}>
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="ml-3 text-gray-700">로딩 중...</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout pageTitle={isEditMode ? '콘텐츠 수정' : '콘텐츠 등록'}>
      <div className="max-w-4xl mx-auto">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {/* 등록 모드: 작품 선택 */}
          {!isEditMode && (
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">작품 선택</h3>
              {worksLoading ? (
                <p className="text-sm text-gray-500">작품 목록 불러오는 중...</p>
              ) : works.length === 0 ? (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-4">
                  등록된 작품이 없습니다. 계약관리 → 작품 탭에서 작품을 먼저 등록해주세요.
                </p>
              ) : (
                <div>
                  <select
                    value={selectedWorkId === '' ? '' : selectedWorkId}
                    onChange={(e) => handleWorkSelect(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">작품을 선택하세요</option>
                    {works.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title_ko}
                        {w.publisher_name ? ` (${w.publisher_name})` : ''}
                      </option>
                    ))}
                  </select>
                  {selectedWork && (
                    <p className="mt-2 text-sm text-gray-600">
                      제목·설명·작가·출판사가 위 작품 정보로 채워졌습니다. 필요 시 수정할 수 있습니다.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 1행: 기본정보 | 이미지 업로드 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 기본 정보 */}
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">기본 정보</h3>

            <div className="space-y-4">
              {/* 제목 - 수정 모드에서만 표시 또는 등록 모드에서 작품 선택 후 표시 */}
              {(isEditMode || selectedWorkId) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  제목 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  {...register('title')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
                )}
              </div>
              )}

              {/* 부제목 */}
              {(isEditMode || selectedWorkId) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">부제목</label>
                <input
                  type="text"
                  {...register('subtitle')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              )}

              {/* 설명 */}
              {(isEditMode || selectedWorkId) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">설명</label>
                <textarea
                  {...register('description')}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              )}

              {/* 콘텐츠 타입 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  콘텐츠 타입 <span className="text-red-500">*</span>
                </label>
                <select
                  {...register('content_type')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="web_novel">웹소설</option>
                  <option value="audiobook">오디오북</option>
                </select>
                {errors.content_type && (
                  <p className="mt-1 text-sm text-red-600">{errors.content_type.message}</p>
                )}
              </div>

              {/* 작가명 */}
              {(isEditMode || selectedWorkId) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  작가명 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  {...register('author_name')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {errors.author_name && (
                  <p className="mt-1 text-sm text-red-600">{errors.author_name.message}</p>
                )}
              </div>
              )}

              {/* 출판사 */}
              {(isEditMode || selectedWorkId) && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">출판사</label>
                <input
                  type="text"
                  {...register('publisher')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              )}

              {/* 화자명-성우명 리스트 - 오디오북일 때만 표시 */}
              {contentType === 'audiobook' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    화자명 - 성우명
                  </label>
                  <div className="space-y-3">
                    {narratorList.map((item, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={item.character}
                          onChange={(e) => {
                            const newList = [...narratorList];
                            newList[index].character = e.target.value;
                            setNarratorList(newList);
                          }}
                          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="화자명"
                        />
                        <span className="text-gray-500">-</span>
                        <input
                          type="text"
                          value={item.narrator}
                          onChange={(e) => {
                            const newList = [...narratorList];
                            newList[index].narrator = e.target.value;
                            setNarratorList(newList);
                          }}
                          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                          placeholder="성우명"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setNarratorList(narratorList.filter((_, i) => i !== index));
                          }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          aria-label="삭제"
                        >
                          <Trash2 size={20} />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setNarratorList([...narratorList, { character: '', narrator: '' }]);
                      }}
                      className="flex items-center gap-2 px-4 py-2 text-primary border border-primary rounded-lg hover:bg-primary/10 transition-colors"
                    >
                      <Plus size={18} />
                      <span>추가</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 연령 등급 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">연령 등급</label>
                <select
                  {...register('age_rating')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="all">전체 이용가</option>
                  <option value="12">12세 이용가</option>
                  <option value="15">15세 이용가</option>
                  <option value="19">19세 이용가</option>
                </select>
              </div>

              {/* 프리미엄 여부 - 주석처리 */}
              {/* <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_premium"
                  {...register('is_premium')}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <label htmlFor="is_premium" className="text-sm font-medium text-gray-700">
                  프리미엄 콘텐츠
                </label>
              </div> */}

              {/* 첫화 무료 여부 */}
              {/* 첫화 무료 필드 주석처리 */}
              {/* <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="first_episode_free"
                  {...register('first_episode_free')}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <label htmlFor="first_episode_free" className="text-sm font-medium text-gray-700">
                  첫화 무료
                </label>
              </div> */}
            </div>
          </div>

            {/* 이미지 업로드 */}
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">이미지 업로드</h3>

            <div className="max-w-md">
              {/* 썸네일 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  썸네일 이미지
                  {isEditMode && thumbnailPreview && !thumbnailFile && (
                    <span className="ml-2 text-xs text-gray-500">(기존 이미지)</span>
                  )}
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                  {thumbnailPreview ? (
                    <div className="relative">
                      <img
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <div className="absolute top-2 right-2 flex gap-2">
                        <label className="cursor-pointer p-1 bg-blue-500 text-white rounded-full hover:bg-blue-600" title="이미지 변경">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleThumbnailChange}
                            className="hidden"
                          />
                          <Upload className="w-4 h-4" />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setThumbnailFile(null);
                            setThumbnailPreview(null);
                          }}
                          className="p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                          title="이미지 제거"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleThumbnailChange}
                        className="hidden"
                      />
                      <div className="flex flex-col items-center">
                        <ImageIcon className="w-12 h-12 text-gray-400 mb-2" />
                        <span className="text-sm text-gray-600">이미지 선택</span>
                      </div>
                    </label>
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>

          {/* 2행: 목차(에피소드) */}
          {(isEditMode && id) || !isEditMode ? (
            <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800">목차 (에피소드)</h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEpisode(null);
                    setShowEpisodeForm(true);
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors text-sm"
                >
                  <Plus className="w-4 h-4" />
                  에피소드 추가
                </button>
              </div>

              {/* 에피소드 목록 */}
              {(isEditMode ? episodes.length === 0 && pendingEpisodes.length === 0 : pendingEpisodes.length === 0) ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  {isEditMode ? '등록된 에피소드가 없습니다.' : '추가된 목차가 없습니다. 목차를 추가하면 콘텐츠 저장 시 함께 저장됩니다.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {/* 수정 모드: 저장된 에피소드 표시 */}
                  {isEditMode && episodes.map((episode) => (
                    <div
                      key={episode.id}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-gray-500">
                            {episode.episode_number}화
                          </span>
                          <h4 className="text-sm font-semibold text-gray-900">{episode.title}</h4>
                          {episode.subtitle && (
                            <span className="text-sm text-gray-500">- {episode.subtitle}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2">
                          {episode.content_text && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <FileText className="w-3 h-3" />
                              텍스트
                            </span>
                          )}
                          {episode.audio_url && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <Music className="w-3 h-3" />
                              오디오
                            </span>
                          )}
                          <span
                            className={clsx(
                              'text-xs px-2 py-1 rounded',
                              episode.is_free
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            )}
                          >
                            {episode.is_free ? '무료' : '유료'}
                          </span>
                          <span
                            className={clsx(
                              'text-xs px-2 py-1 rounded',
                              episode.is_published
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                            )}
                          >
                            {episode.is_published ? '발행됨' : '대기중'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDeleteEpisode(episode.id)}
                          disabled={episodeLoading}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                          title="삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  {/* 생성 모드: 임시 저장된 에피소드 표시 */}
                  {!isEditMode && pendingEpisodes.map((episode, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-gray-500">
                            {episode.episode_number}화
                          </span>
                          <h4 className="text-sm font-semibold text-gray-900">{episode.title}</h4>
                          {episode.subtitle && (
                            <span className="text-sm text-gray-500">- {episode.subtitle}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 mt-2">
                          {episode.content_text && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <FileText className="w-3 h-3" />
                              텍스트
                            </span>
                          )}
                          {episode.audio_file && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <Music className="w-3 h-3" />
                              오디오
                            </span>
                          )}
                          {episode.content_file && (
                            <span className="flex items-center gap-1 text-xs text-gray-500">
                              <FileText className="w-3 h-3" />
                              파일
                            </span>
                          )}
                          <span
                            className={clsx(
                              'text-xs px-2 py-1 rounded',
                              episode.is_free
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            )}
                          >
                            {episode.is_free ? '무료' : '유료'}
                          </span>
                          <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800">
                            저장 대기
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setPendingEpisodes(pendingEpisodes.filter((_, i) => i !== index));
                          }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 에피소드 추가/수정 폼 */}
              {showEpisodeForm && (
                <EpisodeForm
                  contentId={isEditMode && id ? parseInt(id) : 0}
                  contentType={contentType}
                  editingEpisode={editingEpisode}
                  onSave={handleAddEpisode}
                  onCancel={() => {
                    setShowEpisodeForm(false);
                    setEditingEpisode(null);
                  }}
                  loading={episodeLoading}
                />
              )}
            </div>
          ) : null}

          {/* 버튼 */}
          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate('/admin/contents')}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {loading ? '저장 중...' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

// 에피소드 폼 컴포넌트
interface EpisodeFormProps {
  contentId: number;
  contentType: string;
  editingEpisode: Episode | null;
  onSave: (data: EpisodeCreateRequest) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}

const EpisodeForm = ({ contentId: _contentId, contentType, editingEpisode, onSave, onCancel, loading }: EpisodeFormProps) => {
  // contentId가 0이면 새 콘텐츠 등록 모드
  const [episodeNumber, setEpisodeNumber] = useState(editingEpisode?.episode_number || 1);
  const [title, setTitle] = useState(editingEpisode?.title || '');
  const [subtitle, setSubtitle] = useState(editingEpisode?.subtitle || '');
  const [contentText, setContentText] = useState(editingEpisode?.content_text || '');
  const [contentFile, setContentFile] = useState<File | null>(null); // 웹소설 파일 업로드용
  const [isFree, setIsFree] = useState(editingEpisode?.is_free ?? false);
  const [price, setPrice] = useState(editingEpisode?.price || 0);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      alert('제목을 입력해주세요.');
      return;
    }

    // 웹소설인 경우 파일이 있으면 파일을 우선 사용, 없으면 텍스트 사용
    let finalContentText = contentText.trim() || undefined;
    
    await onSave({
      episode_number: episodeNumber,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      content_text: finalContentText,
      is_free: isFree,
      price: price,
      audio_file: audioFile || undefined,
      thumbnail: thumbnailFile || undefined,
      content_file: contentFile || undefined, // 웹소설 파일
    });
  };

  return (
    <div className="mt-6 p-4 border border-gray-300 rounded-lg bg-gray-50">
      <h4 className="text-md font-semibold text-gray-800 mb-4">
        {editingEpisode ? '에피소드 수정' : '새 에피소드 추가'}
      </h4>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              회차 번호 <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              value={episodeNumber}
              onChange={(e) => setEpisodeNumber(parseInt(e.target.value) || 1)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              무료 여부
            </label>
            <div className="flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                id="isFree"
                checked={isFree}
                onChange={(e) => setIsFree(e.target.checked)}
                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
              />
              <label htmlFor="isFree" className="text-sm text-gray-700">
                무료
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            제목 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">부제목</label>
          <input
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {contentType === 'web_novel' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              본문 파일 <span className="text-gray-500 text-xs">(txt, hwp, doc, docx, pdf, epub)</span>
            </label>
            <input
              type="file"
              accept=".txt,.hwp,.doc,.docx,.pdf,.epub"
              onChange={(e) => setContentFile(e.target.files?.[0] || null)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {contentFile && (
              <p className="mt-2 text-sm text-gray-600">선택된 파일: {contentFile.name}</p>
            )}
            {/* 텍스트 직접 입력도 지원 (선택사항) */}
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                또는 본문 직접 입력
              </label>
              <textarea
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                rows={10}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="웹소설 본문을 직접 입력하세요 (파일 업로드 대신 사용 가능)..."
              />
            </div>
          </div>
        )}

        {contentType === 'audiobook' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              오디오 파일 <span className="text-gray-500 text-xs">(mp3, wav, m4a, ogg 등)</span>
            </label>
            <input
              type="file"
              accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {audioFile && (
              <p className="mt-2 text-sm text-gray-600">선택된 파일: {audioFile.name}</p>
            )}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">썸네일 이미지</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {!isFree && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">가격 (원)</label>
            <input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '저장 중...' : '저장'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ContentEditPage;
