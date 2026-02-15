import { ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';

interface RecentContent {
  id: number;
  contentId: number;
  episodeNumber: number;
  title: string;
  contentType: 'audiobook' | 'novel';
  thumbnail?: string;
}

interface RecentContentsSectionProps {
  contents: RecentContent[];
  showMoreLink?: string;
}

const RecentContentsSection = ({ contents, showMoreLink }: RecentContentsSectionProps) => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('전체');

  const handleContentClick = (contentId: number, episodeNumber: number) => {
    navigate(`/content/${contentId}?episode=${episodeNumber}`);
  };

  const filteredContents =
    selectedCategory === '전체'
      ? contents
      : contents.filter((content) =>
          selectedCategory === '오디오북' ? content.contentType === 'audiobook' : content.contentType === 'novel'
        );

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-gray-900">최근 본 컨텐츠</h2>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="전체">전체</option>
            <option value="오디오북">오디오북</option>
            <option value="웹소설">웹소설</option>
          </select>
        </div>
        {showMoreLink && (
          <Link
            to={showMoreLink}
            className="flex items-center gap-1 text-sm text-gray-600 hover:text-primary transition-colors"
          >
            바로가기
            <ChevronRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredContents.map((content) => (
          <div
            key={content.id}
            className="bg-white rounded-lg p-4 border border-gray-200 hover:shadow-md transition-shadow"
          >
            {content.thumbnail && (
              <div className="w-full aspect-video rounded-lg overflow-hidden bg-gray-200 mb-3">
                <img
                  src={content.thumbnail}
                  alt={content.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded">
                {content.contentType === 'audiobook' ? '오디오북' : '웹소설'}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-gray-900 mb-2 line-clamp-2">
              {content.episodeNumber}회, {content.title}
            </h3>
            <button
              onClick={() => handleContentClick(content.contentId, content.episodeNumber)}
              className="w-full px-4 py-2 text-sm font-medium text-primary border border-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
            >
              {content.contentType === 'audiobook' ? '듣기' : '보기'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default RecentContentsSection;
