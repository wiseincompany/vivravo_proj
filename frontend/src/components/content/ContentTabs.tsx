import { useState } from 'react';
import { clsx } from 'clsx';
import { Content, Episode } from '@/services/contentApi';

type TabType = 'intro' | 'episodes';

interface ContentTabsProps {
  content: Content;
  episodes?: Episode[];
  hasSubscription?: boolean;
  onSubscribeClick?: () => void;
}

const ContentTabs = ({ content, episodes = [], hasSubscription = false, onSubscribeClick }: ContentTabsProps) => {
  const [activeTab, setActiveTab] = useState<TabType>('episodes');

  const tabs = [
    { id: 'episodes' as TabType, label: `목차 (${episodes.length})` },
    { id: 'intro' as TabType, label: '작품소개' },
  ];

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDuration = (minutes?: number): string => {
    if (!minutes) return '';
    return `${minutes}분`;
  };

  return (
    <div className="bg-white">
      {/* 탭 메뉴 */}
      <div
        className="border-b border-gray-200"
        style={{ borderBottomWidth: 1 }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            className="flex items-center opacity-100"
            style={{
              width: 1232,
              maxWidth: '100%',
              height: 40,
              gap: 21,
            }}
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'h-full px-4 text-sm font-medium transition-colors relative',
                  activeTab === tab.id
                    ? 'text-primary'
                    : 'text-gray-600 hover:text-gray-900'
                )}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 탭 컨텐츠 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 목차 */}
        {activeTab === 'episodes' && (
          <div className="space-y-4">
            {/* 유료 콘텐츠이고 구독이 없는 경우 구독 안내 */}
            {content.is_premium && !hasSubscription && (
              <div className="bg-gradient-to-r from-primary/10 to-point/10 border-2 border-primary/20 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-3">프리미엄 콘텐츠</h3>
                <p className="text-gray-700 mb-4">
                  이 콘텐츠는 프리미엄 구독 후 전체 이용이 가능합니다.
                </p>
                <button
                  onClick={onSubscribeClick}
                  className="px-6 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark transition-colors"
                >
                  구독하고 전체 듣기
                </button>
              </div>
            )}

            {/* 에피소드 목록 */}
            <div className="space-y-2">
              {episodes && episodes.length > 0 ? (
                episodes.map((episode) => {
                  const isFree = episode.is_free || (content.first_episode_free && episode.episode_number === 1);
                  const canAccess = isFree || hasSubscription || !content.is_premium;

                  return (
                    <div
                      key={episode.id}
                      className={clsx(
                        'flex items-center justify-between p-4 border border-gray-200 rounded-lg transition-colors',
                        canAccess ? 'hover:bg-gray-50 cursor-pointer' : 'opacity-60'
                      )}
                      onClick={() => {
                        if (canAccess) {
                          // 에피소드 재생 로직
                          if (episode.audio_url) {
                            // 오디오 재생
                            // TODO: 오디오 플레이어에 추가
                          } else {
                            // 텍스트 읽기
                            window.location.href = `/episode/${episode.id}`;
                          }
                        } else if (onSubscribeClick) {
                          onSubscribeClick();
                        }
                      }}
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <span className="font-semibold text-gray-900">
                          {episode.episode_number || episode.id}화
                        </span>
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{episode.title}</h3>
                          <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                            {episode.duration && (
                              <span>{formatDuration(episode.duration)}</span>
                            )}
                            <span>{formatDate(episode.created_at || episode.updated_at)}</span>
                          </div>
                        </div>
                      </div>
                      {!canAccess && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onSubscribeClick) {
                              onSubscribeClick();
                            }
                          }}
                          className="px-4 py-2 text-sm font-semibold text-white bg-point rounded-md hover:bg-yellow-500 transition-colors"
                        >
                          구독하고 듣기
                        </button>
                      )}
                      {isFree && (
                        <span className="px-3 py-1 text-xs font-semibold text-white bg-green-500 rounded-md">
                          무료
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-gray-500">
                  등록된 에피소드가 없습니다.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 작품소개 */}
        {activeTab === 'intro' && (
          <div className="prose max-w-none">
            <div className="whitespace-pre-line text-gray-700 leading-relaxed">
              {content.description}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


export default ContentTabs;
