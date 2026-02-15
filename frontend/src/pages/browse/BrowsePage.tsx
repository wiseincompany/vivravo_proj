import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Grid, List } from 'lucide-react';
import { getContents, Content, Genre } from '@/services/contentApi';
import ContentCard from '@/components/content/ContentCard';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';
import { clsx } from 'clsx';

interface BrowsePageProps {
  defaultSort?: 'popular' | 'latest';
  showAICurated?: boolean;
}

const BrowsePage = ({ defaultSort = 'latest', showAICurated: _showAICurated = false }: BrowsePageProps = {}) => {
  const navigate = useNavigate();
  const [contents, setContents] = useState<Content[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 필터 상태
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedSort, setSelectedSort] = useState<string>(defaultSort);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    fetchGenres();
  }, []);

  useEffect(() => {
    fetchContents();
  }, [selectedGenre, selectedType, selectedSort]);

  const fetchGenres = async () => {
    try {
      // TODO: 장르 목록 API가 있으면 사용, 없으면 하드코딩
      // const genresData = await getGenres();
      // setGenres(genresData);
      
      // 임시 장르 데이터 (실제로는 API에서 가져와야 함)
      const mockGenres: Genre[] = [
        { id: 1, name: '판타지', created_at: new Date().toISOString() },
        { id: 2, name: '로맨스', created_at: new Date().toISOString() },
        { id: 3, name: '무협', created_at: new Date().toISOString() },
        { id: 4, name: '현대', created_at: new Date().toISOString() },
        { id: 5, name: '미스터리', created_at: new Date().toISOString() },
        { id: 6, name: 'SF', created_at: new Date().toISOString() },
      ];
      setGenres(mockGenres);
    } catch (err) {
      console.error('Failed to fetch genres:', err);
    }
  };

  const fetchContents = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        skip: 0,
        limit: 50,
        sort: selectedSort,
      };

      if (selectedType !== 'all') {
        params.content_type = selectedType;
      }

      if (selectedGenre) {
        params.genre = selectedGenre;
      }

      const data = await getContents(params);
      setContents(data);
    } catch (err: any) {
      console.error('Failed to fetch contents:', err);
      setError(err.message || '콘텐츠를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleContentClick = (contentId: number) => {
    navigate(`/content/${contentId}`);
  };

  const handleGenreClick = (genreId: number | null) => {
    setSelectedGenre(genreId === selectedGenre ? null : genreId);
  };

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
  };

  const handleSortChange = (sort: string) => {
    setSelectedSort(sort);
  };

  // ContentCard에 맞는 형식으로 변환
  const convertToContentCardData = (content: Content) => {
    return {
      id: content.id,
      title: content.title,
      author: content.author_name,
      thumbnail: content.thumbnail_url || '/placeholder-thumbnail.jpg',
      rating: content.rating,
      viewCount: content.view_count,
      likeCount: content.like_count,
      tags: content.tags.map(tag => tag.name),
      isNew: false, // TODO: 최신 콘텐츠 판단 로직 추가
      isHot: content.view_count > 1000, // 임시 로직
    };
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <GNB />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 페이지 헤더 */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">콘텐츠 탐색</h1>
          <p className="text-gray-600">원하는 콘텐츠를 찾아보세요</p>
        </div>

        {/* 필터 섹션 */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6 border border-gray-200">
          <div className="flex flex-wrap items-center gap-4">
            {/* 장르 필터 */}
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <span className="text-sm font-medium text-gray-700">장르:</span>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleGenreClick(null)}
                  className={clsx(
                    'px-3 py-1 text-sm rounded-lg transition-colors',
                    selectedGenre === null
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  )}
                >
                  전체
                </button>
                {genres.map((genre) => (
                  <button
                    key={genre.id}
                    onClick={() => handleGenreClick(genre.id)}
                    className={clsx(
                      'px-3 py-1 text-sm rounded-lg transition-colors',
                      selectedGenre === genre.id
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    )}
                  >
                    {genre.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 유형 필터 */}
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm font-medium text-gray-700">유형:</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleTypeChange('all')}
                  className={clsx(
                    'px-3 py-1 text-sm rounded-lg transition-colors',
                    selectedType === 'all'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  )}
                >
                  전체
                </button>
                <button
                  onClick={() => handleTypeChange('web_novel')}
                  className={clsx(
                    'px-3 py-1 text-sm rounded-lg transition-colors',
                    selectedType === 'web_novel'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  )}
                >
                  웹소설
                </button>
                <button
                  onClick={() => handleTypeChange('audiobook')}
                  className={clsx(
                    'px-3 py-1 text-sm rounded-lg transition-colors',
                    selectedType === 'audiobook'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  )}
                >
                  오디오북
                </button>
              </div>
            </div>

            {/* 정렬 */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">정렬:</span>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSortChange('popular')}
                  className={clsx(
                    'px-3 py-1 text-sm rounded-lg transition-colors',
                    selectedSort === 'popular'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  )}
                >
                  인기순
                </button>
                <button
                  onClick={() => handleSortChange('latest')}
                  className={clsx(
                    'px-3 py-1 text-sm rounded-lg transition-colors',
                    selectedSort === 'latest'
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  )}
                >
                  신규순
                </button>
              </div>
            </div>

            {/* 뷰 모드 토글 */}
            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={() => setViewMode('grid')}
                className={clsx(
                  'p-2 rounded-lg transition-colors',
                  viewMode === 'grid'
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={clsx(
                  'p-2 rounded-lg transition-colors',
                  viewMode === 'list'
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 콘텐츠 목록 */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="ml-3 text-gray-700">로딩 중...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-700">{error}</p>
          </div>
        ) : contents.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">콘텐츠가 없습니다.</p>
            <p className="text-gray-400 text-sm mt-2">다른 필터를 선택해보세요.</p>
          </div>
        ) : (
          <div
            className={clsx(
              'grid gap-6',
              viewMode === 'grid'
                ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
                : 'grid-cols-1'
            )}
          >
            {contents.map((content) => (
              <ContentCard
                key={content.id}
                content={convertToContentCardData(content)}
                onClick={() => handleContentClick(content.id)}
              />
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default BrowsePage;
