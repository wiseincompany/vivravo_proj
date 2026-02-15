import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import ContentCard from './ContentCard';
import Pagination from '@/components/ui/Pagination';
import FilterButtons from './FilterButtons';
import GenreSortFilter, { GenreOption } from './GenreSortFilter';
import { useState, useEffect } from 'react';
import { useSwipe } from '@/hooks/useSwipe';

// ContentCard 형식 인터페이스
interface ContentCardData {
  id: number;
  title: string;
  author: string;
  thumbnail: string;
  rating: number;
  viewCount: number;
  likeCount: number;
  tags: string[];
  contentType?: string;
  rank?: number;
  isNew?: boolean;
  isHot?: boolean;
}

type FilterType = 'all' | 'series' | 'romance' | 'fantasy' | 'martial';

interface ContentSectionProps {
  title: string;
  contents: ContentCardData[];
  showMoreLink?: string;
  showFilter?: boolean;
  showDropdown?: boolean;
  showRank?: boolean;
  top5Display?: boolean; // true일 때 처음 5개는 일반 표시, 나머지는 스와이프
  /** 장르/정렬 드롭다운 (오디오북, 웹소설 탭용) */
  showGenreSortFilter?: boolean;
  genreOptions?: GenreOption[];
  selectedGenreId?: number | null;
  selectedSort?: string;
  onGenreChange?: (genreId: number | null) => void;
  onSortChange?: (sort: string) => void;
  isLoading?: boolean;
  /** true일 때 타이틀·더보기 헤더 숨김 (오디오북/웹소설 탭용) */
  hideHeader?: boolean;
  /** 5열 3행 그리드 + 페이지네이션 (오디오북/웹소설 탭용) */
  gridLayoutWithPagination?: boolean;
}

const CARDS_PER_PAGE = 15; // 5열 x 3행

const ContentSection = ({
  title,
  contents,
  showMoreLink,
  showFilter = false,
  showDropdown = false,
  showRank = false,
  top5Display = false,
  showGenreSortFilter = false,
  genreOptions = [],
  selectedGenreId = null,
  selectedSort = 'popular',
  onGenreChange,
  onSortChange,
  isLoading = false,
  hideHeader = false,
  gridLayoutWithPagination = false,
}: ContentSectionProps) => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [showLeftButton, setShowLeftButton] = useState(false);
  const [showRightButton, setShowRightButton] = useState(true);

  // 스와이프 (전체 콘텐츠)
  const { containerRef, handleTouchStart, handleTouchMove, handleTouchEnd, handleMouseDown } = useSwipe({
    threshold: 50,
    scrollStep: 300,
  });

  // 스크롤 위치 확인 함수
  const checkScrollButtons = (container: HTMLDivElement | null) => {
    if (!container) return;
    
    const { scrollLeft, scrollWidth, clientWidth } = container;
    setShowLeftButton(scrollLeft > 0);
    setShowRightButton(scrollLeft < scrollWidth - clientWidth - 10);
  };

  // 스크롤 이벤트 리스너
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      checkScrollButtons(container);
    };

    container.addEventListener('scroll', handleScroll);
    checkScrollButtons(container);

    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [contents]);

  // 그리드 + 페이지네이션: 현재 페이지의 콘텐츠
  const paginatedContents = gridLayoutWithPagination
    ? contents.slice(
        (currentPage - 1) * CARDS_PER_PAGE,
        currentPage * CARDS_PER_PAGE
      )
    : contents;
  const totalPages = Math.ceil(contents.length / CARDS_PER_PAGE) || 1;

  // 페이지 변경 시 currentPage 리셋 (contents 변경 시)
  useEffect(() => {
    setCurrentPage(1);
  }, [contents.length]);

  // 스크롤 함수
  const scrollLeft = () => {
    const container = containerRef.current;
    if (container) {
      container.scrollBy({
        left: -400,
        behavior: 'smooth',
      });
    }
  };

  const scrollRight = () => {
    const container = containerRef.current;
    if (container) {
      container.scrollBy({
        left: 400,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section className="mb-12">
      {!hideHeader && (
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
          {showDropdown && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="전체">전체</option>
              <option value="오디오북">오디오북</option>
              <option value="웹소설">웹소설</option>
            </select>
          )}
        </div>
        {showMoreLink && (
          <Link
            to={showMoreLink}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-primary transition-colors"
          >
            더보기
            <ChevronRight className="w-4 h-4" />
          </Link>
        )}
      </div>
      )}

      {showGenreSortFilter && onGenreChange && onSortChange && (
        <div className="mt-6 mb-4 flex items-center gap-4">
          <GenreSortFilter
            genres={genreOptions}
            selectedGenreId={selectedGenreId ?? null}
            selectedSort={selectedSort}
            onGenreChange={onGenreChange}
            onSortChange={onSortChange}
          />
          {isLoading && (
            <span className="text-sm text-gray-500 animate-pulse">로딩 중...</span>
          )}
        </div>
      )}
      {showFilter && !showGenreSortFilter && (
        <div className="mb-4">
          <FilterButtons activeFilter={activeFilter} onFilterChange={setActiveFilter} />
        </div>
      )}
      
      {/* 콘텐츠 영역: 그리드 또는 스크롤 */}
      {gridLayoutWithPagination ? (
        <>
          {/* 5열 3행 그리드 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 mb-8">
            {paginatedContents.map((content) => (
              <div key={content.id} className="w-full">
                <ContentCard
                  content={content}
                  onClick={() => navigate(`/content/${content.id}`)}
                  fullWidth
                />
              </div>
            ))}
          </div>
          {/* 페이지네이션 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center mt-2">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </>
      ) : (
      <div className="relative">
        {/* 왼쪽 화살표 버튼 */}
        {showLeftButton && (
          <button
            onClick={scrollLeft}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-black bg-opacity-60 hover:bg-opacity-80 text-white rounded-full flex items-center justify-center transition-all shadow-lg"
            aria-label="왼쪽으로 스크롤"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* 오른쪽 화살표 버튼 */}
        {showRightButton && (
          <button
            onClick={scrollRight}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-black bg-opacity-60 hover:bg-opacity-80 text-white rounded-full flex items-center justify-center transition-all shadow-lg"
            aria-label="오른쪽으로 스크롤"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* top5Display가 true일 때: 전체 콘텐츠를 한 줄로 가로 스크롤 */}
        {top5Display ? (
          <div
            ref={containerRef}
            className="overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleMouseDown}
          >
            <div className={`flex gap-4 pb-4 ${showRank ? 'pt-6' : ''}`}>
              {contents.map((content) => (
                <ContentCard
                  key={content.id}
                  content={content}
                  onClick={() => {
                    navigate(`/content/${content.id}`);
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          /* 일반 모드: 전체를 가로 스크롤 */
          <div
            ref={containerRef}
            className="overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseDown={handleMouseDown}
          >
            <div className={`flex gap-4 pb-4 ${showRank ? 'pt-6' : ''}`}>
              {contents.map((content) => (
                <ContentCard
                  key={content.id}
                  content={content}
                  onClick={() => {
                    navigate(`/content/${content.id}`);
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      )}
    </section>
  );
};

export default ContentSection;
