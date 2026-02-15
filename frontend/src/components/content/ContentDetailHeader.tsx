import { Heart } from 'lucide-react';
import { Content } from '@/services/contentApi';

interface ContentDetailHeaderProps {
  content: Content;
  onLike: () => void;
  onSubscribe: () => void;
}

const ContentDetailHeader = ({ content, onLike, onSubscribe }: ContentDetailHeaderProps) => {
  const getContentTypeLabel = () => {
    switch (content.content_type) {
      case 'audiobook':
        return '오디오북';
      case 'web_novel':
        return '웹소설';
      case 'shorts':
        return '숏폼';
      case 'audio_summary':
        return '오디오 요약';
      default:
        return content.content_type;
    }
  };

  const getContentTypeTagWidth = () => {
    switch (content.content_type) {
      case 'audiobook':
        return 70;
      case 'web_novel':
        return 60;
      default:
        return 'auto';
    }
  };

  const getContentTypeTagColor = () => {
    switch (content.content_type) {
      case 'audiobook':
        return '#3758F9';
      case 'web_novel':
        return '#13C296';
      default:
        return '#3758F9';
    }
  };

  const getStatusLabel = () => {
    switch (content.status) {
      case 'completed':
        return '완결';
      case 'published':
        return '연재중';
      case 'suspended':
        return '휴재';
      default:
        return content.status;
    }
  };

  const getAgeRatingDisplay = () => {
    switch (content.age_rating) {
      case '19':
        return '19';
      case '15':
        return '15';
      case '12':
        return '12';
      default:
        return '전체';
    }
  };

  const genreTagText = [
    ...(content.genres?.map((g) => g.name) ?? []),
    ...(content.tags?.map((t) => t.name) ?? []),
  ].join(' ㆍ ');

  const ageRatingDisplay = getAgeRatingDisplay();

  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* 왼쪽: 커버 이미지 */}
          <div className="flex-shrink-0 w-full lg:w-auto">
            <div className="relative w-full max-w-[280px] aspect-[2/3] rounded-lg overflow-hidden bg-gray-200 shadow-lg mx-auto lg:mx-0">
              <img
                src={content.cover_image_url || content.thumbnail_url || '/placeholder-thumbnail.jpg'}
                alt={content.title}
                className="w-full h-full object-cover"
              />
              <div
                className="absolute top-3 right-3 rounded-full bg-primary flex items-center justify-center overflow-hidden"
                style={{
                  width: 18,
                  height: 18,
                  opacity: 1,
                }}
              >
                <span className="text-white font-bold text-[8px] leading-none">{ageRatingDisplay}</span>
              </div>
            </div>
          </div>

          {/* 오른쪽: 콘텐츠 정보 */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* 콘텐츠 타입 태그 + 제목 + 좋아요 */}
            <div className="relative mb-6">
              {/* 콘텐츠 타입 태그 - pill 형태, 흰 배경, 오디오북(파랑)/웹소설(초록) 테두리·텍스트 */}
              <span
                className="inline-flex items-center justify-center text-sm font-medium bg-white mb-3 whitespace-nowrap"
                style={{
                  minWidth: getContentTypeTagWidth(),
                  height: 20,
                  padding: '5px 8px',
                  gap: 10,
                  opacity: 1,
                  borderRadius: 9999,
                  border: `1px solid ${getContentTypeTagColor()}`,
                  color: getContentTypeTagColor(),
                }}
              >
                {getContentTypeLabel()}
              </span>

              {/* 제목 */}
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 pr-16">
                {content.title}
              </h1>

              {/* 좋아요 (우측 상단) */}
              <button
                onClick={onLike}
                className="absolute top-0 right-0 flex flex-col items-center gap-0.5 text-gray-600 hover:text-red-500 transition-colors"
                aria-label="좋아요"
              >
                <Heart className="w-6 h-6" />
                <span className="text-sm font-medium">{content.like_count ?? 0}</span>
              </button>
            </div>

            {/* 메타데이터 블록 */}
            <div className="space-y-2 text-gray-700 mb-4">
              <p className="text-base">
                <span className="text-gray-500">작가명 : </span>
                {content.author_name}
              </p>
              {content.content_type === 'audiobook' && content.narrator_name && (
                <p className="text-base">
                  <span className="text-gray-500">성우 : </span>
                  {content.narrator_name}
                </p>
              )}
              {content.publisher && (
                <p className="text-base">
                  <span className="text-gray-500">출판사 : </span>
                  {content.publisher}
                </p>
              )}
            </div>

            {/* 상태 및 장르/태그 */}
            <div className="space-y-2 text-gray-700 mb-6">
              <p className="text-base">
                단행본 ㆍ {getStatusLabel()}
              </p>
              {genreTagText && (
                <p className="text-base">
                  {genreTagText}
                </p>
              )}
            </div>

            {/* 구독하기 버튼 */}
            <div className="mt-auto">
              <button
                onClick={onSubscribe}
                className="font-semibold text-white bg-primary hover:bg-primary/90 transition-colors"
                style={{
                  width: 292,
                  maxWidth: '100%',
                  height: 48,
                  padding: '12px 40px',
                  borderRadius: 4,
                  gap: 10,
                  opacity: 1,
                }}
              >
                구독하기
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentDetailHeader;
