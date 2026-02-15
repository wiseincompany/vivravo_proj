import { ChevronRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useSwipe } from '@/hooks/useSwipe';

interface Episode {
  id: number;
  episodeNumber: number;
  title: string;
  contentId: number;
  thumbnail?: string;
}

interface Playlist {
  id: number;
  title: string;
  episodes: Episode[];
}

interface PlaylistSectionProps {
  playlists: Playlist[];
  showMoreLink?: string;
}

const PlaylistSection = ({ playlists, showMoreLink }: PlaylistSectionProps) => {
  const navigate = useNavigate();
  const { containerRef, handleTouchStart, handleTouchMove, handleTouchEnd, handleMouseDown } = useSwipe({
    threshold: 50,
    scrollStep: 300,
  });

  const handleEpisodeClick = (contentId: number, episodeId: number) => {
    navigate(`/content/${contentId}?episode=${episodeId}`);
  };

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-bold text-gray-900">플레이 리스트</h2>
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

      <div
        ref={containerRef}
        className="overflow-x-auto scrollbar-hide cursor-grab active:cursor-grabbing"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
      >
        <div className="flex gap-6 pb-4" style={{ width: 'max-content' }}>
          {playlists.map((playlist) => {
            return (
              <div key={playlist.id} className="flex-shrink-0 w-80 rounded-lg p-4 border border-gray-200 flex-shrink-0" style={{ width: '280px' }}>
                <h3 className="text-sm font-semibold text-gray-900 mb-4">{playlist.title}</h3>
                <div className="space-y-2">
                  {playlist.episodes.map((episode) => (
                    <button
                      key={episode.id}
                      onClick={() => handleEpisodeClick(episode.contentId, episode.id)}
                      className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors text-left group"
                    >
                      <div className="flex items-center gap-2">
                        {episode.thumbnail && (
                          <div className="flex-shrink-0 w-8 h-8 rounded overflow-hidden bg-gray-200">
                            <img
                              src={episode.thumbnail}
                              alt={episode.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <span className="text-sm text-gray-700 group-hover:text-primary transition-colors">
                          {episode.episodeNumber}회, {episode.title}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">보기</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default PlaylistSection;
