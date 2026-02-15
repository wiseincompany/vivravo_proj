import { useState } from 'react';
import { PLACEHOLDER_THUMBNAIL } from '@/utils/image';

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

interface ContentCardProps {
  content: ContentCardData;
  onClick?: () => void;
  /** 그리드 레이아웃에서 셀 전체 너비 사용 */
  fullWidth?: boolean;
}

const ContentCard = ({ content, onClick, fullWidth = false }: ContentCardProps) => {
  const [imgError, setImgError] = useState(false);
  const thumbnailSrc = imgError ? PLACEHOLDER_THUMBNAIL : (content.thumbnail || PLACEHOLDER_THUMBNAIL);

  // content_type을 한국어로 변환
  const getContentTypeLabel = (contentType?: string): string => {
    if (!contentType) return '';
    switch (contentType) {
      case 'audiobook':
        return '오디오북';
      case 'web_novel':
        return '웹소설';
      case 'shorts':
        return '숏폼';
      case 'audio_summary':
        return '오디오 요약';
      default:
        return contentType;
    }
  };

  const contentTypeLabel = getContentTypeLabel(content.contentType);

  return (
    <div
      className={`cursor-pointer group ${fullWidth ? 'w-full' : 'flex-shrink-0 w-[230px]'}`}
      onClick={onClick}
    >
      <div className="relative mb-3 overflow-visible">
        {/* 순위 번호 - 상단 왼쪽 (카드 밖으로 1/3 나오도록) */}
        {content.rank && (
          <div className="absolute -top-4 left-3 z-10">
            <span
              className="text-4xl font-black text-black"
              style={{
                textShadow: `
                  -1px -1px 0 white,
                  1px -1px 0 white,
                  -1px 1px 0 white,
                  1px 1px 0 white,
                  0 -2px 0 white,
                  0 2px 0 white,
                  -2px 0 0 white,
                  2px 0 0 white,
                  -1px -2px 0 white,
                  1px -2px 0 white,
                  -1px 2px 0 white,
                  1px 2px 0 white,
                  -2px -1px 0 white,
                  2px -1px 0 white,
                  -2px 1px 0 white,
                  2px 1px 0 white
                `,
              }}
            >
              {content.rank}
            </span>
          </div>
        )}
        
        {/* 썸네일 */}
        <div className="relative w-full aspect-[2/3] rounded-lg overflow-hidden bg-gray-200">
          <img
            src={thumbnailSrc}
            alt={content.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImgError(true)}
          />
        </div>
      </div>

      {/* 콘텐츠 타입 태그 (오디오북/웹소설) - 타원형 pill shape */}
      {contentTypeLabel && (
        <div className="mb-2">
          <span
            className={`px-3 py-1 text-xs font-medium rounded-full ${
              content.contentType === 'web_novel'
                ? 'text-green-600 bg-green-50 border border-green-200'
                : 'text-blue-600 bg-blue-50 border border-blue-200'
            }`}
          >
            {contentTypeLabel}
          </span>
        </div>
      )}

      {/* 제목 */}
      <h3 className="font-semibold text-base text-gray-900 mb-1 line-clamp-2 group-hover:text-primary transition-colors">
        {content.title}
      </h3>

      {/* 작가명 */}
      <p className="text-sm text-gray-600">{content.author}</p>
    </div>
  );
};

export default ContentCard;
