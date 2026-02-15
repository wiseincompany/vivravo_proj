/**
 * 작품 등록/수정 페이지
 * - works 테이블 컬럼만 입력: 작품명, 포맷, 국가, 언어, 장르, 카테고리, 성인여부, 출판종류,
 *   총 권수/에피소드, 부제, 로그라인, 작품소개, 키워드, 최초출판일, ISBN, 무료회차, 숏폼동의,
 *   기타이벤트, 원작출판사일치, publisher_id(출판사 선택), work_authors(작가), 계약 기간
 */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, FileText, Lightbulb } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  getWork,
  createWork,
  updateWork,
  getAllPublishers,
  getAuthors,
  type WorkCreatePayload,
  type WorkUpdatePayload,
  type Publisher,
  type AuthorOption,
  type WorkAuthorInput,
} from '@/services/contractsApi';
import {
  getParentCategories,
  getCategoriesForSelect,
  type CategoryItem,
} from '@/services/masterApi';

const FORMAT_OPTIONS = [
  { value: 'web_novel', label: '웹소설' },
  { value: 'audiobook', label: '오디오북' },
  { value: 'webtoon', label: '웹툰' },
  { value: 'ebook', label: '전자도서' },
  { value: 'paperback', label: '출판도서' },
  { value: 'other', label: '기타' },
];

const ROLE_OPTIONS = [
  { value: 'writer', label: '작가' },
  { value: 'illustrator', label: '일러스트' },
  { value: 'original', label: '원작' },
  { value: 'adaptation', label: '각색' },
  { value: 'narrator', label: '낭독' },
  { value: 'other', label: '기타' },
];

const COUNTRY_OPTIONS = [
  { value: 'KR', label: '대한민국' },
  { value: 'US', label: '미국' },
  { value: 'JP', label: '일본' },
  { value: 'CN', label: '중국' },
  { value: 'TW', label: '대만' },
  { value: 'OTHER', label: '기타' },
];

const LANGUAGE_OPTIONS = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: '영어' },
  { value: 'ja', label: '일본어' },
  { value: 'zh', label: '중국어' },
  { value: 'ko,en', label: '한국어, 영어' },
];

const LAUNCH_STATUS_OPTIONS = [
  { value: '', label: '상태 선택' },
  { value: 'not_launched', label: '미론칭' },
  { value: 'launched', label: '론칭' },
  { value: 'pending', label: '대기중' },
];

const PLATFORM_OPTIONS = [
  { value: 'web', label: '웹' },
  { value: 'app', label: '앱' },
  { value: 'both', label: '웹+앱' },
];

const WorkRegisterPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== 'new');
  const workId = id && id !== 'new' ? Number(id) : null;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parentCategories, setParentCategories] = useState<CategoryItem[]>([]);
  const [allCategories, setAllCategories] = useState<CategoryItem[]>([]);
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [authors, setAuthors] = useState<AuthorOption[]>([]);

  const [title_ko, setTitle_ko] = useState('');
  const [format, setFormat] = useState('web_novel');
  const [country, setCountry] = useState('KR');
  const [languages, setLanguages] = useState('ko');
  const [genreId, setGenreId] = useState<number | ''>('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [is_adult, setIs_adult] = useState(false);
  const [publication_type, setPublication_type] = useState('');
  const [total_volumes, setTotal_volumes] = useState<number | ''>('');
  const [total_episodes, setTotal_episodes] = useState<number | ''>('');
  const [subtitle, setSubtitle] = useState('');
  const [logline, setLogline] = useState('');
  const [description, setDescription] = useState('');
  const [keywords, setKeywords] = useState('');
  const [first_publish_date, setFirst_publish_date] = useState('');
  const [isbn, setIsbn] = useState('');
  const [isbn_uci, setIsbn_uci] = useState('');
  const [free_episodes, setFree_episodes] = useState<number | ''>('');
  const [shorts_consent, setShorts_consent] = useState(false);
  const [events_info, setEvents_info] = useState('');
  const [original_publisher_match, setOriginal_publisher_match] = useState(false);
  const [publisher_id, setPublisher_id] = useState<number | ''>('');
  const [work_authors, setWork_authors] = useState<WorkAuthorInput[]>([]);
  const [writer_ids, setWriter_ids] = useState<number[]>([]);
  const [illustrator_ids, setIllustrator_ids] = useState<number[]>([]);
  const [other_author_ids, setOther_author_ids] = useState<number[]>([]);
  const [contract_start_date, setContract_start_date] = useState('');
  const [contract_end_date, setContract_end_date] = useState('');
  const [base_years, setBase_years] = useState<number | ''>('');
  const [extension_years, setExtension_years] = useState<number | ''>('');
  const [launch_status, setLaunch_status] = useState('');
  const [launch_date, setLaunch_date] = useState('');
  const [platform_info, setPlatform_info] = useState('');
  const [cp_name_input, setCp_name_input] = useState('');
  const [imprint_input, setImprint_input] = useState('');
  const [publisher_name_ko_input, setPublisher_name_ko_input] = useState('');
  const [publisher_name_en_input, setPublisher_name_en_input] = useState('');

  const selectedPublisher = publisher_id ? publishers.find((p) => p.id === publisher_id) : null;
  const genreOptions = parentCategories;
  const categoryOptions = genreId
    ? allCategories.filter((c) => c.parent_id === genreId)
    : [];

  useEffect(() => {
    if (selectedPublisher) {
      setCp_name_input(selectedPublisher.cp_name ?? '');
      setImprint_input(selectedPublisher.imprint ?? '');
      setPublisher_name_ko_input(selectedPublisher.publisher_name_ko ?? '');
      setPublisher_name_en_input(selectedPublisher.publisher_name_en ?? '');
    }
  }, [selectedPublisher?.id]);

  const loadMasterData = useCallback(async () => {
    try {
      const [parents, cats, pubs, auths] = await Promise.all([
        getParentCategories(),
        getCategoriesForSelect(1, 100),
        getAllPublishers(),
        getAuthors({ skip: 0, limit: 500 }),
      ]);
      setParentCategories(parents);
      setAllCategories(cats.items);
      setPublishers(pubs);
      setAuthors(auths.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : '마스터 데이터를 불러오지 못했습니다.');
    }
  }, []);

  useEffect(() => {
    loadMasterData();
  }, [loadMasterData]);

  useEffect(() => {
    if (!isEdit || !workId) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const w = await getWork(workId);
        setTitle_ko(w.title_ko);
        setFormat(w.format);
        setCountry(w.country ?? 'KR');
        setLanguages(w.languages ?? 'ko');
        // works 테이블: genre, category는 문자열로 저장됨 → 마스터 카테고리 ID로 매핑
        let resolvedGenreId: number | '' = '';
        let resolvedCategoryId: number | '' = '';
        if (w.genre && parentCategories.length) {
          const parent = parentCategories.find((p) => p.name === w.genre);
          if (parent) resolvedGenreId = parent.id;
        }
        if (w.category && allCategories.length) {
          const child = allCategories.find((c) => c.name === w.category);
          if (child) {
            resolvedCategoryId = child.id;
            if (!resolvedGenreId && child.parent_id) resolvedGenreId = child.parent_id;
          }
        }
        setGenreId(resolvedGenreId);
        setCategoryId(resolvedCategoryId);
        setIs_adult(w.is_adult ?? false);
        setPublication_type(w.publication_type ?? '');
        setTotal_volumes(w.total_volumes ?? '');
        setTotal_episodes(w.total_episodes ?? '');
        setSubtitle(w.subtitle ?? '');
        setLogline(w.logline ?? '');
        setDescription(w.description ?? '');
        setKeywords(w.keywords ?? '');
        setFirst_publish_date(
          typeof w.first_publish_date === 'string' ? w.first_publish_date : w.first_publish_date ?? ''
        );
        setIsbn(w.isbn ?? '');
        setIsbn_uci(w.isbn_uci ?? '');
        setFree_episodes(w.free_episodes ?? '');
        setShorts_consent(w.shorts_consent ?? false);
        setEvents_info(w.events_info ?? '');
        setOriginal_publisher_match(w.original_publisher_match ?? false);
        setPublisher_id(w.publisher_id ?? '');
        setWork_authors(
          (w.work_authors ?? []).map((a) => ({ author_id: a.author_id, role: a.role }))
        );
        if (w.contract) {
          const c = w.contract as {
            start_date?: string;
            end_date?: string;
            base_years?: number;
            extension_years?: number;
            launch_status?: string;
            launch_date?: string;
            platform_info?: string;
          };
          setContract_start_date(typeof c.start_date === 'string' ? c.start_date : c.start_date ?? '');
          setContract_end_date(typeof c.end_date === 'string' ? c.end_date : c.end_date ?? '');
          setBase_years(c.base_years ?? '');
          setExtension_years(c.extension_years ?? '');
          setLaunch_status(c.launch_status ?? '');
          setLaunch_date(typeof c.launch_date === 'string' ? c.launch_date : (c.launch_date as string) ?? '');
          setPlatform_info(c.platform_info ?? '');
        }
        const writers: number[] = [];
        const illustrators: number[] = [];
        const others: number[] = [];
        (w.work_authors ?? []).forEach((wa) => {
          if (wa.role === 'writer') writers.push(wa.author_id);
          else if (wa.role === 'illustrator') illustrators.push(wa.author_id);
          else others.push(wa.author_id);
        });
        setWriter_ids(writers);
        setIllustrator_ids(illustrators);
        setOther_author_ids(others);
        if (w.publisher) {
          setCp_name_input(w.publisher.cp_name ?? '');
          setImprint_input(w.publisher.imprint ?? '');
          setPublisher_name_ko_input(w.publisher.publisher_name_ko ?? '');
          setPublisher_name_en_input(w.publisher.publisher_name_en ?? '');
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : '작품 정보를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isEdit, workId, parentCategories.length, allCategories.length]);

  const handleGenreChange = (val: number | '') => {
    setGenreId(val);
    setCategoryId('');
  };

  const buildGenreName = () => (genreId ? parentCategories.find((p) => p.id === genreId)?.name ?? '' : '');
  const buildCategoryName = () => (categoryId ? allCategories.find((c) => c.id === categoryId)?.name ?? '' : '');

  const buildWorkAuthors = useCallback((): WorkAuthorInput[] => {
    const list: WorkAuthorInput[] = [];
    writer_ids.forEach((author_id) => list.push({ author_id, role: 'writer' }));
    illustrator_ids.forEach((author_id) => list.push({ author_id, role: 'illustrator' }));
    other_author_ids.forEach((author_id) => list.push({ author_id, role: 'other' }));
    return list;
  }, [writer_ids, illustrator_ids, other_author_ids]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isEdit && (!contract_start_date || !contract_end_date)) {
      setError('작품 등록 시 계약 시작일과 종료일을 입력해주세요.');
      return;
    }
    setSaving(true);
    try {
      const genreName = buildGenreName();
      const categoryName = buildCategoryName();
      const authorsPayload = buildWorkAuthors();
      if (isEdit && workId) {
        const payload: WorkUpdatePayload = {
          title_ko,
          format,
          country,
          languages,
          genre: genreName || undefined,
          category: categoryName || undefined,
          is_adult,
          publication_type: publication_type || undefined,
          total_volumes: total_volumes === '' ? undefined : Number(total_volumes),
          total_episodes: total_episodes === '' ? undefined : Number(total_episodes),
          subtitle: subtitle || undefined,
          logline: logline || undefined,
          description: description || undefined,
          keywords: keywords || undefined,
          first_publish_date: first_publish_date || undefined,
          isbn: isbn || undefined,
          isbn_uci: isbn_uci || undefined,
          free_episodes: free_episodes === '' ? undefined : Number(free_episodes),
          shorts_consent,
          events_info: events_info || undefined,
          original_publisher_match,
          publisher_id: publisher_id === '' ? undefined : Number(publisher_id),
          work_authors: authorsPayload,
        };
        await updateWork(workId, payload);
        navigate('/admin/contracts', { replace: true });
      } else {
        const payload: WorkCreatePayload = {
          title_ko,
          format,
          country,
          languages,
          genre: genreName || undefined,
          category: categoryName || undefined,
          is_adult,
          publication_type: publication_type || undefined,
          total_volumes: total_volumes === '' ? undefined : Number(total_volumes),
          total_episodes: total_episodes === '' ? undefined : Number(total_episodes),
          subtitle: subtitle || undefined,
          logline: logline || undefined,
          description: description || undefined,
          keywords: keywords || undefined,
          first_publish_date: first_publish_date || undefined,
          isbn: isbn || undefined,
          isbn_uci: isbn_uci || undefined,
          free_episodes: free_episodes === '' ? undefined : Number(free_episodes),
          shorts_consent,
          events_info: events_info || undefined,
          original_publisher_match,
          publisher_id: publisher_id === '' ? undefined : Number(publisher_id),
          work_authors: authorsPayload,
          contract: {
            start_date: contract_start_date,
            end_date: contract_end_date,
            status: 'active',
            base_years: base_years === '' ? undefined : Number(base_years),
            extension_years: extension_years === '' ? undefined : Number(extension_years),
            launch_status: launch_status || undefined,
            launch_date: launch_date || undefined,
            platform_info: platform_info || undefined,
          },
        };
        const res = await createWork(payload);
        navigate(`/admin/contracts/works/${res.id}/edit`, { replace: true });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const toggleAuthor = (
    role: 'writer' | 'illustrator' | 'other',
    authorId: number,
  ) => {
    if (role === 'writer') {
      setWriter_ids((prev) =>
        prev.includes(authorId) ? prev.filter((id) => id !== authorId) : [...prev, authorId]
      );
    } else if (role === 'illustrator') {
      setIllustrator_ids((prev) =>
        prev.includes(authorId) ? prev.filter((id) => id !== authorId) : [...prev, authorId]
      );
    } else {
      setOther_author_ids((prev) =>
        prev.includes(authorId) ? prev.filter((id) => id !== authorId) : [...prev, authorId]
      );
    }
  };

  if (loading) {
    return (
      <AdminLayout pageTitle="작품">
        <div className="flex items-center justify-center py-12">
          <p className="text-gray-500">불러오는 중...</p>
        </div>
      </AdminLayout>
    );
  }

  const inputClass =
    'w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#3454d1] focus:border-transparent';
  const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

  return (
    <AdminLayout pageTitle={isEdit ? '작품 수정' : '작품 등록'}>
      <div className="space-y-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/admin/contracts"
              className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#3454d1]"
            >
              <ArrowLeft className="w-4 h-4" />
              계약관리
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">
              {isEdit ? '작품 수정' : '작품 등록'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => document.getElementById('work-form')?.requestSubmit()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#3454d1] rounded-lg hover:bg-[#2a43a8] disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            {saving ? '저장 중...' : isEdit ? '수정' : '등록'}
          </button>
        </header>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        <form id="work-form" onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. 기본 정보 */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">기본 정보</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>작품명(한글) <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={title_ko}
                    onChange={(e) => setTitle_ko(e.target.value)}
                    placeholder="작품명을 입력하세요"
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>포맷 <span className="text-red-500">*</span></label>
                  <select value={format} onChange={(e) => setFormat(e.target.value)} className={inputClass} required>
                    {FORMAT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>국가 <span className="text-red-500">*</span></label>
                  <select value={country} onChange={(e) => setCountry(e.target.value)} className={inputClass} required>
                    <option value="">국가 선택</option>
                    {COUNTRY_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>제공언어 <span className="text-red-500">*</span></label>
                  <select value={languages} onChange={(e) => setLanguages(e.target.value)} className={inputClass} required>
                    <option value="">언어 선택</option>
                    {LANGUAGE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* 2. 출판사 정보 */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">출판사 정보</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>CP 사명/임프린트 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={cp_name_input}
                    onChange={(e) => setCp_name_input(e.target.value)}
                    placeholder="CP 사명 입력"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>임프린트/레이블 <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={imprint_input}
                    onChange={(e) => setImprint_input(e.target.value)}
                    placeholder="임프린트 입력"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>출판사명(한글) <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={publisher_name_ko_input}
                    onChange={(e) => setPublisher_name_ko_input(e.target.value)}
                    placeholder="출판사명 직접 입력"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>출판사명(영어) <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={publisher_name_en_input}
                    onChange={(e) => setPublisher_name_en_input(e.target.value)}
                    placeholder="출판사 영문명 입력"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>출판사 선택</label>
                  <select
                    value={publisher_id === '' ? '' : publisher_id}
                    onChange={(e) => setPublisher_id(e.target.value === '' ? '' : Number(e.target.value))}
                    className={inputClass}
                  >
                    <option value="">출판사 선택</option>
                    {publishers.map((p) => (
                      <option key={p.id} value={p.id}>{p.cp_name}</option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-gray-500">
                  출판사를 선택하면 정산 출판사명이 설정됩니다. 직접 입력 시 표시명과 정산명이 다를 수 있습니다.
                </p>
              </div>
            </section>

            {/* 3. 론칭 정보 */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">론칭 정보</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>론칭 상태 <span className="text-red-500">*</span></label>
                  <select value={launch_status} onChange={(e) => setLaunch_status(e.target.value)} className={inputClass}>
                    {LAUNCH_STATUS_OPTIONS.map((o) => (
                      <option key={o.value || 'empty'} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>론칭일자</label>
                  <input
                    type="date"
                    value={launch_date}
                    onChange={(e) => setLaunch_date(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>플랫폼 <span className="text-red-500">*</span></label>
                  <select
                    value={platform_info}
                    onChange={(e) => setPlatform_info(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">플랫폼 선택 (복수 선택 가능)</option>
                    {PLATFORM_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* 4. 작가 정보 */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">작가 정보</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>글 작가 <span className="text-red-500">*</span></label>
                  <div className="flex flex-wrap gap-2 p-2 border border-gray-300 rounded-lg min-h-[42px]">
                    {authors.map((a) => (
                      <label key={a.id} className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-gray-100 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={writer_ids.includes(a.id)}
                          onChange={() => toggleAuthor('writer', a.id)}
                          className="rounded border-gray-300 text-[#3454d1] focus:ring-[#3454d1]"
                        />
                        {a.name}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelClass}>그림 작가</label>
                  <div className="flex flex-wrap gap-2 p-2 border border-gray-300 rounded-lg min-h-[42px]">
                    {authors.map((a) => (
                      <label key={a.id} className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-gray-100 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={illustrator_ids.includes(a.id)}
                          onChange={() => toggleAuthor('illustrator', a.id)}
                          className="rounded border-gray-300 text-[#3454d1] focus:ring-[#3454d1]"
                        />
                        {a.name}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelClass}>기타 참여자</label>
                  <div className="flex flex-wrap gap-2 p-2 border border-gray-300 rounded-lg min-h-[42px]">
                    {authors.map((a) => (
                      <label key={a.id} className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-gray-100 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={other_author_ids.includes(a.id)}
                          onChange={() => toggleAuthor('other', a.id)}
                          className="rounded border-gray-300 text-[#3454d1] focus:ring-[#3454d1]"
                        />
                        {a.name}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 5. 계약 정보 */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">계약 정보</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>계약일자 <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={contract_start_date}
                    onChange={(e) => setContract_start_date(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>계약 종료 일자 <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={contract_end_date}
                    onChange={(e) => setContract_end_date(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-sm font-medium text-gray-700 mb-2">계약 기간 상세</p>
                  <div className="space-y-3">
                    <div>
                      <label className={labelClass}>기존 계약 기간 (년) <span className="text-red-500">*</span></label>
                      <input
                        type="text"
                        value={base_years === '' ? '' : base_years}
                        onChange={(e) => setBase_years(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="예: 2"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>추가 계약 기간 (년)</label>
                      <input
                        type="text"
                        value={extension_years === '' ? '' : extension_years}
                        onChange={(e) => setExtension_years(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="예: 1"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex gap-2 p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>
                        기존 계약 기간을 입력해주세요. 계약 연장 시 추가 계약 기간을 입력하면, 계약 갱신 및 연장 이력이 자동으로 기록됩니다.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. 키워드(#) */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">키워드(#)</h2>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="#키워드1 #키워드2 #키워드3"
                className={`${inputClass} min-h-[100px]`}
              />
            </section>

            {/* 7. 추가 정보 */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">추가 정보</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>최초출판일</label>
                  <input
                    type="date"
                    value={first_publish_date}
                    onChange={(e) => setFirst_publish_date(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>기타 이벤트</label>
                  <textarea
                    value={events_info}
                    onChange={(e) => setEvents_info(e.target.value)}
                    placeholder="이벤트 정보"
                    rows={2}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>출판도서 ISBN</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={isbn}
                      onChange={(e) => setIsbn(e.target.value)}
                      placeholder="ISBN"
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>전자도서 ISBN/UCI <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={isbn_uci}
                    onChange={(e) => setIsbn_uci(e.target.value)}
                    placeholder="ISBN/UCI"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>무료가능 회차 <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    min={0}
                    value={free_episodes === '' ? '' : free_episodes}
                    onChange={(e) => setFree_episodes(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="무료 회차 수"
                    className={inputClass}
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={shorts_consent}
                    onChange={(e) => setShorts_consent(e.target.checked)}
                    className="rounded border-gray-300 text-[#3454d1] focus:ring-[#3454d1]"
                  />
                  <span className="text-sm font-medium text-gray-700">숏폼제작/배포 동의 - 동의함</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={original_publisher_match}
                    onChange={(e) => setOriginal_publisher_match(e.target.checked)}
                    className="rounded border-gray-300 text-[#3454d1] focus:ring-[#3454d1]"
                  />
                  <span className="text-sm font-medium text-gray-700">오디오 재생 - 원작 출판사 일치</span>
                </label>
              </div>
            </section>

            {/* 8. 콘텐츠 정보 */}
            <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">콘텐츠 정보</h2>
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>장르 <span className="text-red-500">*</span></label>
                  <select
                    value={genreId === '' ? '' : genreId}
                    onChange={(e) => handleGenreChange(e.target.value === '' ? '' : Number(e.target.value))}
                    className={inputClass}
                  >
                    <option value="">장르 선택</option>
                    {genreOptions.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>세부카테고리 <span className="text-red-500">*</span></label>
                  <select
                    value={categoryId === '' ? '' : categoryId}
                    onChange={(e) => setCategoryId(e.target.value === '' ? '' : Number(e.target.value))}
                    className={inputClass}
                  >
                    <option value="">세부카테고리 선택</option>
                    {categoryOptions.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>출판종류 <span className="text-red-500">*</span></label>
                  <select value={publication_type} onChange={(e) => setPublication_type(e.target.value)} className={inputClass}>
                    <option value="">출판종류 선택</option>
                    <option value="serial">연재</option>
                    <option value="complete">완결</option>
                    <option value="both">혼합</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>총 권수</label>
                    <input
                      type="number"
                      min={0}
                      value={total_volumes === '' ? '' : total_volumes}
                      onChange={(e) => setTotal_volumes(e.target.value === '' ? '' : Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>총 에피소드</label>
                    <input
                      type="number"
                      min={0}
                      value={total_episodes === '' ? '' : total_episodes}
                      onChange={(e) => setTotal_episodes(e.target.value === '' ? '' : Number(e.target.value))}
                      className={inputClass}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={is_adult}
                    onChange={(e) => setIs_adult(e.target.checked)}
                    className="rounded border-gray-300 text-[#3454d1] focus:ring-[#3454d1]"
                  />
                  <span className="text-sm font-medium text-gray-700">19세이상콘텐츠 - 해당함</span>
                </label>
                <div>
                  <label className={labelClass}>부제</label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="부제"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>한문장요약</label>
                  <textarea
                    value={logline}
                    onChange={(e) => setLogline(e.target.value)}
                    placeholder="한 문장으로 작품을 요약"
                    rows={2}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>작품소개</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="작품 소개"
                    rows={4}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Link
              to="/admin/contracts"
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              취소
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#3454d1] rounded-lg hover:bg-[#2a43a8] disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              {saving ? '저장 중...' : isEdit ? '수정' : '등록'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default WorkRegisterPage;
