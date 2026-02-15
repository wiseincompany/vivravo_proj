import { ChevronRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSwipe } from '@/hooks/useSwipe';
import { PLACEHOLDER_THUMBNAIL } from '@/utils/image';

interface AudioContent {
  id: number;
  title: string;
  duration: string; // "01:00" 형식
  thumbnail?: string;
}

interface CurationColumn {
  title: string;
  contents: AudioContent[];
}

interface AICurationSectionProps {
  columns: CurationColumn[];
  showMoreLink?: string;
}

const AICurationSection = ({ columns, showMoreLink }: AICurationSectionProps) => {
  const { containerRef, handleTouchStart, handleTouchMove, handleTouchEnd, handleMouseDown } = useSwipe({
    threshold: 50,
    scrollStep: 300,
  });

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-900">AI 큐레이션</h2>
      </div>

      <div
        ref={containerRef}
        className="overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
      >
        <div className="flex gap-6 pb-4" style={{ width: 'max-content' }}>
          {columns.map((column, columnIndex) => {
            return (
              <div key={columnIndex} className="bg-white rounded-lg p-4 border border-gray-200 flex-shrink-0" style={{ width: '280px' }}>
                <h3 className="text-sm font-semibold text-gray-900 mb-4">{column.title}</h3>
                <div className="space-y-3">
                  {column.contents.map((content) => (
                    <div
                      key={content.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors group"
                    >
                      <div className="flex-shrink-0 w-12 h-12 rounded overflow-hidden bg-gray-200">
                        <img
                          src={content.thumbnail || PLACEHOLDER_THUMBNAIL}
                          alt={content.title}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.src = PLACEHOLDER_THUMBNAIL; }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate group-hover:text-primary transition-colors">
                          {content.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs text-gray-500">{content.duration}</span>
                        <button className="p-1.5 rounded-full bg-primary text-white hover:bg-primary-dark transition-colors">
                          <Play className="w-3 h-3" fill="currentColor" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <Link
                  to={showMoreLink || '#'}
                  className="mt-4 inline-flex items-center gap-1 text-xs text-gray-600 hover:text-primary transition-colors"
                >
                  더보기
                  <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AICurationSection;
