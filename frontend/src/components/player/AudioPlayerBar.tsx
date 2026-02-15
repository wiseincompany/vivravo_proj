import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { useAudioPlayer } from '@/contexts/AudioPlayerContext';
import { useRef, useState } from 'react';

const AudioPlayerBar = () => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    togglePlayPause,
    seek,
    setVolume,
    playNext,
    playPrevious,
    pause,
  } = useAudioPlayer();

  const [isVolumeVisible, setIsVolumeVisible] = useState(false);
  const [_isDragging, _setIsDragging] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // 진행 바 클릭으로 시크
  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressBarRef.current || !duration) return;

    const rect = progressBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const newTime = percentage * duration;
    seek(newTime);
  };

  // 시간 포맷팅
  const formatTime = (seconds: number): string => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // 볼륨 슬라이더 드래그
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
  };

  // 트랙이 없으면 플레이어 숨김
  if (!currentTrack) {
    return null;
  }

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center gap-4">
          {/* 트랙 정보 */}
          <div className="flex items-center gap-3 flex-shrink-0 min-w-0">
            {currentTrack.thumbnailUrl && (
              <img
                src={currentTrack.thumbnailUrl}
                alt={currentTrack.title}
                className="w-12 h-12 rounded object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-900 truncate">
                {currentTrack.title}
              </p>
              {currentTrack.author && (
                <p className="text-xs text-gray-500 truncate">{currentTrack.author}</p>
              )}
            </div>
          </div>

          {/* 재생 컨트롤 */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={playPrevious}
              className="p-2 text-gray-700 hover:text-primary transition-colors"
              aria-label="이전 트랙"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={togglePlayPause}
              className="p-2 bg-primary text-white rounded-full hover:bg-primary-dark transition-colors"
              aria-label={isPlaying ? '일시정지' : '재생'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5" />
              )}
            </button>

            <button
              onClick={playNext}
              className="p-2 text-gray-700 hover:text-primary transition-colors"
              aria-label="다음 트랙"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* 진행 바 */}
          <div className="flex-1 min-w-0">
            <div
              ref={progressBarRef}
              onClick={handleProgressClick}
              className="relative h-2 bg-gray-200 rounded-full cursor-pointer group"
            >
              <div
                className="absolute top-0 left-0 h-full bg-primary rounded-full transition-all"
                style={{ width: `${progressPercentage}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ left: `calc(${progressPercentage}% - 6px)` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* 볼륨 컨트롤 */}
          <div className="relative flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setIsVolumeVisible(!isVolumeVisible)}
              className="p-2 text-gray-700 hover:text-primary transition-colors"
              aria-label="볼륨 조절"
            >
              {volume === 0 ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>

            {isVolumeVisible && (
              <div className="absolute bottom-full right-0 mb-2 p-3 bg-white border border-gray-200 rounded-lg shadow-lg">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={handleVolumeChange}
                  className="w-24"
                />
                <p className="text-xs text-gray-500 text-center mt-1">
                  {Math.round(volume * 100)}%
                </p>
              </div>
            )}
          </div>

          {/* 닫기 버튼 */}
          <button
            onClick={pause}
            className="p-2 text-gray-700 hover:text-red-600 transition-colors flex-shrink-0"
            aria-label="플레이어 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AudioPlayerBar;
