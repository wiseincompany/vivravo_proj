import { X, Heart, MessageCircle, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';

interface ShortsModalProps {
  videoUrl: string;
  title?: string;
  onClose: () => void;
}

const ShortsModal = ({ videoUrl, title, onClose }: ShortsModalProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    // 모달이 열릴 때 비디오 자동 재생
    if (videoRef.current) {
      videoRef.current.play().catch((error) => {
        console.error('Error playing video:', error);
      });
    }

    // ESC 키로 모달 닫기
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden'; // 배경 스크롤 방지

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };
  }, [onClose]);

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
  };

  const handleComment = () => {
    // TODO: 댓글 기능 구현
    alert('댓글 기능은 준비 중입니다.');
  };

  const handleShare = () => {
    // TODO: 공유 기능 구현
    if (navigator.share) {
      navigator.share({
        title: title || 'Vivravo 숏폼',
        url: window.location.href,
      }).catch((error) => {
        console.error('Error sharing:', error);
      });
    } else {
      // 클립보드에 복사
      navigator.clipboard.writeText(window.location.href).then(() => {
        alert('링크가 클립보드에 복사되었습니다.');
      });
    }
  };

  // S3 URL 처리
  const getVideoSrc = () => {
    if (videoUrl.startsWith('s3://')) {
      // S3 URL은 직접 재생 불가, 다운로드 링크 필요
      // 임시로 더미 비디오 사용
      return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    }
    if (videoUrl.startsWith('http')) {
      return videoUrl;
    }
    // 상대 경로인 경우
    return `http://localhost:8000${videoUrl}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
      {/* 닫기 버튼 */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
        aria-label="닫기"
      >
        <X className="w-6 h-6" />
      </button>

      {/* 비디오 컨테이너 (9:16 비율) */}
      <div className="relative w-full max-w-sm h-[90vh] flex items-center justify-center">
        <video
          ref={videoRef}
          src={getVideoSrc()}
          className="w-full h-full object-contain"
          controls
          loop
          playsInline
        >
          브라우저가 비디오 태그를 지원하지 않습니다.
        </video>

        {/* 우측 액션 버튼들 */}
        <div className="absolute right-4 bottom-20 flex flex-col gap-4">
          {/* 좋아요 */}
          <button
            onClick={handleLike}
            className={clsx(
              'flex flex-col items-center gap-1 p-3 rounded-full transition-colors',
              isLiked
                ? 'bg-red-500/20 text-red-500'
                : 'bg-black/50 text-white hover:bg-black/70'
            )}
            aria-label="좋아요"
          >
            <Heart className={clsx('w-6 h-6', isLiked && 'fill-current')} />
            <span className="text-xs font-semibold">{likeCount}</span>
          </button>

          {/* 댓글 */}
          <button
            onClick={handleComment}
            className="flex flex-col items-center gap-1 p-3 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            aria-label="댓글"
          >
            <MessageCircle className="w-6 h-6" />
            <span className="text-xs font-semibold">0</span>
          </button>

          {/* 공유 */}
          <button
            onClick={handleShare}
            className="p-3 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            aria-label="공유"
          >
            <Share2 className="w-6 h-6" />
          </button>
        </div>

        {/* 제목 (하단) */}
        {title && (
          <div className="absolute bottom-4 left-4 right-20">
            <p className="text-white text-sm font-semibold line-clamp-2 drop-shadow-lg">
              {title}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShortsModal;
