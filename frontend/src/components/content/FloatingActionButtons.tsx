import { Video, Headphones, Loader2, Play } from 'lucide-react';
import { useState } from 'react';

interface FloatingActionButtonsProps {
  onGenerateVideo: () => Promise<void>;
  onPlayAudioSummary: () => Promise<void>;
  onViewShorts?: () => Promise<void>;
  isGenerating?: boolean;
  isPlayingAudio?: boolean;
}

const FloatingActionButtons = ({
  onGenerateVideo,
  onPlayAudioSummary,
  onViewShorts,
  isGenerating = false,
  isPlayingAudio = false,
}: FloatingActionButtonsProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* 메인 버튼 */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-14 h-14 bg-primary text-white rounded-full shadow-lg hover:bg-primary-dark transition-all flex items-center justify-center mb-3"
        aria-label="AI 기능 메뉴"
      >
        <span className={isExpanded ? 'hidden' : 'text-2xl'}>+</span>
        <span className={isExpanded ? 'text-2xl' : 'hidden'}>×</span>
      </button>

      {/* 확장된 버튼들 */}
      {isExpanded && (
        <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2">
          {/* 숏폼 보기 */}
          {onViewShorts && (
            <button
              onClick={async () => {
                await onViewShorts();
                setIsExpanded(false);
              }}
              className="flex items-center gap-3 w-full px-4 py-3 bg-white text-gray-900 rounded-lg shadow-lg hover:bg-gray-50 transition-colors"
            >
              <Play className="w-5 h-5 text-primary" />
              <span className="font-semibold">숏폼 보기</span>
            </button>
          )}

          {/* AI 숏폼 생성 */}
          <button
            onClick={async () => {
              await onGenerateVideo();
              setIsExpanded(false);
            }}
            disabled={isGenerating}
            className="flex items-center gap-3 w-full px-4 py-3 bg-white text-gray-900 rounded-lg shadow-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            ) : (
              <Video className="w-5 h-5 text-primary" />
            )}
            <span className="font-semibold">
              {isGenerating ? '생성 중...' : 'AI 숏폼 생성'}
            </span>
          </button>

          {/* 오디오 요약 듣기 */}
          <button
            onClick={async () => {
              await onPlayAudioSummary();
              setIsExpanded(false);
            }}
            disabled={isPlayingAudio}
            className="flex items-center gap-3 w-full px-4 py-3 bg-white text-gray-900 rounded-lg shadow-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPlayingAudio ? (
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            ) : (
              <Headphones className="w-5 h-5 text-primary" />
            )}
            <span className="font-semibold">
              {isPlayingAudio ? '생성 중...' : '오디오 요약 듣기'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export default FloatingActionButtons;
