import { ChevronRight, Play } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import FilterButtons from './FilterButtons';
import { useState } from 'react';

type FilterType = 'all' | 'series' | 'romance' | 'fantasy' | 'martial';

interface ShortsVideo {
  id: number;
  title: string;
  thumbnail: string;
  contentId: number;
  duration?: string;
}

interface AIShortsSectionProps {
  videos: ShortsVideo[];
  showMoreLink?: string;
}

const AIShortsSection = ({ videos, showMoreLink }: AIShortsSectionProps) => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [selectedCategory, setSelectedCategory] = useState('전체');

  const handleVideoClick = (contentId: number) => {
    navigate(`/content/${contentId}`);
  };

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-gray-900">AI 숏폼</h2>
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
            더보기
            <ChevronRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      <div className="mb-4">
        <FilterButtons activeFilter={activeFilter} onFilterChange={setActiveFilter} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {videos.map((video) => (
          <div
            key={video.id}
            className="relative aspect-video rounded-lg overflow-hidden bg-gray-200 cursor-pointer group"
            onClick={() => handleVideoClick(video.contentId)}
          >
            <img
              src={video.thumbnail}
              alt={video.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/30 group-hover:bg-black/20 transition-colors" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-primary/80 group-hover:bg-primary flex items-center justify-center transition-colors">
                <Play className="w-8 h-8 text-white ml-1" fill="currentColor" />
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
              <p className="text-sm font-medium text-white line-clamp-2">{video.title}</p>
              {video.duration && (
                <p className="text-xs text-white/80 mt-1">{video.duration}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default AIShortsSection;
