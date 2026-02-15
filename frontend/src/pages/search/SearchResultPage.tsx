import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, X } from 'lucide-react';
import { getContents, Content } from '@/services/contentApi';
import ContentCard from '@/components/content/ContentCard';
import GNB from '@/components/layout/GNB';
import Footer from '@/components/layout/Footer';

const SearchResultPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    if (query) {
      fetchSearchResults();
    } else {
      setLoading(false);
      setContents([]);
      setTotalCount(0);
    }
  }, [query]);

  const fetchSearchResults = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getContents({
        search: query,
        skip: 0,
        limit: 50,
        sort: 'popular',
      });

      setContents(data);
      setTotalCount(data.length);
    } catch (err: any) {
      console.error('Failed to fetch search results:', err);
      setError(err.message || '검색 결과를 불러오는데 실패했습니다.');
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  const handleContentClick = (contentId: number) => {
    navigate(`/content/${contentId}`);
  };

  const handleClearSearch = () => {
    navigate('/search?q=');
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
      isNew: false,
      isHot: content.view_count > 1000,
    };
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <GNB />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 검색 헤더 */}
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">검색 결과</h1>
              {query && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">
                    검색어: <span className="font-semibold text-primary">"{query}"</span>
                  </span>
                  <button
                    onClick={handleClearSearch}
                    className="p-1 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 검색 결과 카운트 */}
          {!loading && query && (
            <p className="text-gray-600">
              총 <span className="font-semibold text-primary">{totalCount}개</span>의 검색 결과가 있습니다.
            </p>
          )}
        </div>

        {/* 검색 결과 */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="ml-3 text-gray-700">검색 중...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-700">{error}</p>
          </div>
        ) : !query ? (
          <div className="text-center py-12">
            <SearchIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-2">검색어를 입력해주세요</p>
            <p className="text-gray-400 text-sm">위 검색바에서 콘텐츠, 작가, 태그를 검색할 수 있습니다.</p>
          </div>
        ) : contents.length === 0 ? (
          <div className="text-center py-12">
            <SearchIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg mb-2">검색 결과가 없습니다</p>
            <p className="text-gray-400 text-sm mb-4">
              다른 검색어로 시도해보시거나, 필터를 조정해보세요.
            </p>
            <button
              onClick={() => navigate('/browse')}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors"
            >
              콘텐츠 탐색하기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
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

export default SearchResultPage;
