import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DualBannerSlider from '@/components/content/DualBannerSlider';
import ContentSection from '@/components/content/ContentSection';
import AICurationSection from '@/components/content/AICurationSection';
import Footer from '@/components/layout/Footer';
import { getContents, getEpisodes, Content } from '@/services/contentApi';
import { getBanners } from '@/services/bannerApi';
import type { GenreOption } from '@/components/content/GenreSortFilter';
import { resolveImageUrl, PLACEHOLDER_THUMBNAIL, PLACEHOLDER_BANNER } from '@/utils/image';

// 시드 데이터와 동일한 장르 목록
const GENRE_OPTIONS: GenreOption[] = [
  { id: 1, name: '판타지' },
  { id: 2, name: '로맨스' },
  { id: 3, name: '액션' },
  { id: 4, name: '무협' },
  { id: 5, name: '일상' },
  { id: 6, name: '코미디' },
  { id: 7, name: '드라마' },
  { id: 8, name: 'SF' },
];

interface HomeProps {
  activeTab?: 'home' | 'audiobook' | 'novel';
}

// API Content를 ContentCard 형식으로 변환
const convertToContentCard = (content: Content) => {
  return {
    id: content.id,
    title: content.title,
    author: content.author_name,
    thumbnail: resolveImageUrl(content.thumbnail_url ?? content.cover_image_url, PLACEHOLDER_THUMBNAIL),
    rating: content.rating,
    viewCount: content.view_count,
    likeCount: content.like_count,
    tags: content.tags.map(tag => tag.name),
    contentType: content.content_type,
    isNew: false, // 최근 7일 이내 생성된 경우
    isHot: content.view_count > 50000, // 조회수 5만 이상
  };
};

// AI 큐레이션 인터페이스
interface AudioContent {
  id: number;
  title: string;
  duration: string;
  thumbnail?: string;
}

interface CurationColumn {
  title: string;
  contents: AudioContent[];
}

const Home = ({ activeTab: propActiveTab }: HomeProps) => {
  const [searchParams] = useSearchParams();
  const urlTab = (searchParams.get('tab') as HomeProps['activeTab']) || 'home';
  const activeTab = propActiveTab ?? urlTab;
  const [popularContents, setPopularContents] = useState<Content[]>([]);
  const [newContents, setNewContents] = useState<Content[]>([]);
  /** 배너: 전용 API 우선, 없으면 콘텐츠 기반 폴백 */
  const [bannerList, setBannerList] = useState<Array<{ id: number; title: string; description: string; image: string; link: string }>>([]);
  const [aiCurationColumns, setAiCurationColumns] = useState<CurationColumn[]>([]);
  const [loading, setLoading] = useState(true);

  // 오디오북/웹소설 탭용 장르·정렬 필터
  const [tabGenreId, setTabGenreId] = useState<number | null>(null);
  const [tabSort, setTabSort] = useState<string>('popular');
  const [tabContents, setTabContents] = useState<Content[]>([]);
  const [tabLoading, setTabLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // 인기 콘텐츠 (조회수 순)
        const popular = await getContents({
          sort: 'popular',
          limit: 10,
        });
        setPopularContents(popular);

        // 신규 콘텐츠 (최신순)
        const newest = await getContents({
          sort: 'latest',
          limit: 10,
        });
        setNewContents(newest);

        // 배너: 전용 API 우선, 없으면 콘텐츠 기반 폴백
        let bannerItems: Array<{ id: number; title: string; description: string; image: string; link: string }> = [];
        try {
          const apiBanners = await getBanners();
          if (apiBanners.length > 0) {
            bannerItems = apiBanners.map((b) => ({
              id: b.id,
              title: b.title,
              description: b.description ?? '',
              image: resolveImageUrl(b.image_url, PLACEHOLDER_BANNER),
              link: b.link ?? '#',
            }));
          }
        } catch (_) {
          /* 배너 API 없으면 폴백 */
        }
        if (bannerItems.length === 0) {
          const bannerContent = await getContents({ content_type: 'audiobook', limit: 2 });
          bannerItems = bannerContent.map((c) => ({
            id: c.id,
            title: c.title,
            description: c.subtitle || c.description || '',
            image: resolveImageUrl(c.cover_image_url ?? c.thumbnail_url, PLACEHOLDER_BANNER),
            link: `/content/${c.id}`,
          }));
        }
        setBannerList(bannerItems);

        // AI 큐레이션 데이터 생성 (오디오북 콘텐츠의 에피소드)
        const audiobookContents = await getContents({
          content_type: 'audiobook',
          limit: 4,
        });
        
        const curationColumns: CurationColumn[] = [];
        for (const content of audiobookContents.slice(0, 4)) {
          try {
            const episodes = await getEpisodes(content.id);
            if (episodes && episodes.length > 0) {
              const audioContents: AudioContent[] = episodes.slice(0, 5).map((ep: any) => {
                // duration을 "MM:SS" 형식으로 변환
                const durationSeconds = ep.duration || 300; // 기본 5분
                const minutes = Math.floor(durationSeconds / 60);
                const seconds = durationSeconds % 60;
                const duration = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
                
                return {
                  id: ep.id,
                  title: ep.title || `${content.title} ${ep.episode_number}화`,
                  duration,
                  thumbnail: resolveImageUrl(ep.thumbnail_url ?? content.thumbnail_url, PLACEHOLDER_THUMBNAIL),
                };
              });
              
              curationColumns.push({
                title: content.title,
                contents: audioContents,
              });
            }
          } catch (err) {
            // 에피소드 조회 실패 시에도 기본 큐레이션 생성
            console.warn(`Failed to fetch episodes for content ${content.id}, creating basic curation:`, err);
            curationColumns.push({
              title: content.title,
              contents: [{
                id: content.id * 1000, // 임시 ID
                title: `${content.title} 1화`,
                duration: '05:00', // 기본 5분
                thumbnail: resolveImageUrl(content.thumbnail_url, PLACEHOLDER_THUMBNAIL),
              }],
            });
          }
        }
        setAiCurationColumns(curationColumns);

      } catch (error) {
        console.error('Failed to fetch contents:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // 오디오북/웹소설 탭 콘텐츠 fetch (장르·정렬 변경 시)
  useEffect(() => {
    if (activeTab !== 'audiobook' && activeTab !== 'novel') return;

    const fetchTabContents = async () => {
      setTabLoading(true);
      try {
        const contentType = activeTab === 'audiobook' ? 'audiobook' : 'web_novel';
        const data = await getContents({
          content_type: contentType,
          genre: tabGenreId ?? undefined,
          sort: tabSort as 'popular' | 'latest',
          limit: 50,
        });
        setTabContents(data);
      } catch (err) {
        console.error('Failed to fetch tab contents:', err);
        setTabContents([]);
      } finally {
        setTabLoading(false);
      }
    };

    fetchTabContents();
  }, [activeTab, tabGenreId, tabSort]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 메인 배너 */}
        {activeTab === 'home' && bannerList.length > 0 && (
          <div className="py-8">
            <DualBannerSlider banners={bannerList} />
          </div>
        )}

        {/* 콘텐츠 섹션 */}
        <div className="pb-12">
          {activeTab === 'home' && (
            <>
              {/* 인기 컨텐츠 */}
              {popularContents.length > 0 && (
                <ContentSection
                  title="인기 컨텐츠"
                  contents={popularContents.map((content, index) => ({
                    ...convertToContentCard(content),
                    rank: index + 1,
                  }))}
                  showMoreLink="/contents/popular"
                  showFilter={false}
                  showDropdown={true}
                  showRank={true}
                  top5Display={true}
                />
              )}

              {/* AI 큐레이션 */}
              {aiCurationColumns.length > 0 && (
                <AICurationSection
                  columns={aiCurationColumns}
                  showMoreLink="/contents/ai"
                />
              )}

              {/* AI 숏폼 - 임시로 비활성화 (추후 구현) */}
              {/* <AIShortsSection
                videos={[]}
                showMoreLink="/contents/shorts"
              /> */}

              {/* 신규 컨텐츠 */}
              {newContents.length > 0 && (
                <ContentSection
                  title="신규 컨텐츠"
                  contents={newContents.map(convertToContentCard)}
                  showMoreLink="/contents/new"
                  showFilter={true}
                  showDropdown={true}
                />
              )}

              {/* 최근 본 컨텐츠 - 임시로 비활성화 (추후 구현) */}
              {/* <RecentContentsSection
                contents={[]}
                showMoreLink="/recent"
              /> */}
            </>
          )}

          {activeTab === 'audiobook' && (
            <ContentSection
              title="오디오북"
              contents={(tabContents.length > 0 ? tabContents : popularContents.filter(c => c.content_type === 'audiobook'))
                .map(convertToContentCard)}
              hideHeader={true}
              showGenreSortFilter={true}
              gridLayoutWithPagination={true}
              genreOptions={GENRE_OPTIONS}
              selectedGenreId={tabGenreId}
              selectedSort={tabSort}
              onGenreChange={setTabGenreId}
              onSortChange={setTabSort}
              isLoading={tabLoading}
            />
          )}

          {activeTab === 'novel' && (
            <ContentSection
              title="웹소설"
              contents={(tabContents.length > 0 ? tabContents : popularContents.filter(c => c.content_type === 'web_novel'))
                .map(convertToContentCard)}
              hideHeader={true}
              showGenreSortFilter={true}
              gridLayoutWithPagination={true}
              genreOptions={GENRE_OPTIONS}
              selectedGenreId={tabGenreId}
              selectedSort={tabSort}
              onGenreChange={setTabGenreId}
              onSortChange={setTabSort}
              isLoading={tabLoading}
            />
          )}
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Home;
