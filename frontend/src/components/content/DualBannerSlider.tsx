import { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDominantGradient } from '@/hooks/useDominantGradient';
import { PLACEHOLDER_BANNER } from '@/utils/image';

interface Banner {
  id: number;
  title: string;
  description: string;
  image: string;
  link: string;
}

interface DualBannerSliderProps {
  banners: Banner[];
}

const FALLBACK_GRADIENT_LEFT = 'linear-gradient(to bottom, rgb(120 53 15 / 0.9) 0%, rgb(69 26 3 / 0.95) 100%)';
const FALLBACK_GRADIENT_RIGHT = 'linear-gradient(to bottom, rgb(59 130 246 / 0.9) 0%, rgb(49 46 129 / 0.95) 100%)';

const DualBannerSlider = ({ banners }: DualBannerSliderProps) => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const swipeStateRef = useRef<{ startX: number; startY: number } | null>(null);

  const total = banners.length;
  const leftBanner = banners[currentIndex];
  const rightBanner = banners[(currentIndex + 1) % total];
  const gradientLeft = useDominantGradient(leftBanner?.image ?? null);
  const gradientRight = useDominantGradient(rightBanner?.image ?? null);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
    setIsAutoPlay(false);
    setTimeout(() => setIsAutoPlay(true), 10000);
  }, [total]);

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
    setIsAutoPlay(false);
    setTimeout(() => setIsAutoPlay(true), 10000);
  }, [total]);

  useEffect(() => {
    if (!isAutoPlay || total === 0) return;
    const interval = setInterval(() => setCurrentIndex((prev) => (prev + 1) % total), 5000);
    return () => clearInterval(interval);
  }, [isAutoPlay, total]);

  const handleBannerClick = (link: string) => {
    if (link.startsWith('/content/')) navigate(link);
  };

  const handleNavClick = (e: React.MouseEvent, direction: 'prev' | 'next') => {
    e.stopPropagation();
    direction === 'prev' ? goPrev() : goNext();
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    swipeStateRef.current = { startX: t.clientX, startY: t.clientY };
    setIsAutoPlay(false);
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!swipeStateRef.current || total <= 1) {
        swipeStateRef.current = null;
        setIsAutoPlay(true);
        return;
      }
      const t = e.changedTouches[0];
      const dx = t.clientX - swipeStateRef.current.startX;
      const dy = t.clientY - swipeStateRef.current.startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        dx < 0 ? goNext() : goPrev();
      } else {
        setIsAutoPlay(true);
      }
      swipeStateRef.current = null;
    },
    [total, goNext, goPrev]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      swipeStateRef.current = { startX: e.clientX, startY: e.clientY };
      setIsAutoPlay(false);
      const onUp = (up: MouseEvent) => {
        if (!swipeStateRef.current || total <= 1) {
          swipeStateRef.current = null;
          setIsAutoPlay(true);
          document.removeEventListener('mouseup', onUp);
          return;
        }
        const dx = up.clientX - swipeStateRef.current.startX;
        const dy = up.clientY - swipeStateRef.current.startY;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
          dx < 0 ? goNext() : goPrev();
        } else {
          setIsAutoPlay(true);
        }
        swipeStateRef.current = null;
        document.removeEventListener('mouseup', onUp);
      };
      document.addEventListener('mouseup', onUp);
    },
    [total, goNext, goPrev]
  );

  if (banners.length === 0) return null;

  return (
    <div
      className="relative w-full h-[500px] flex gap-4"
      onMouseEnter={() => setIsAutoPlay(false)}
      onMouseLeave={() => setIsAutoPlay(true)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
    >
      {/* 왼쪽 배너: 그라데이션을 카드 전체 한 레이어로 */}
      <div
        className="flex-1 flex flex-col rounded-2xl overflow-hidden cursor-pointer group min-w-0"
        style={{ background: gradientLeft ?? FALLBACK_GRADIENT_LEFT }}
        onClick={() => handleBannerClick(leftBanner.link)}
      >
        {/* 이미지 영역 */}
        <div className="relative flex-1 flex items-center justify-center p-6 min-h-0">
          <img
            src={leftBanner.image || PLACEHOLDER_BANNER}
            alt={leftBanner.title}
            className="max-w-full max-h-full object-contain rounded-xl group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.currentTarget.src = PLACEHOLDER_BANNER; }}
          />
          {total > 1 && (
            <button
              type="button"
              onClick={(e) => handleNavClick(e, 'prev')}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/80 hover:bg-black rounded-full flex items-center justify-center transition-colors z-20"
              aria-label="이전 배너"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleNavClick(e as unknown as React.MouseEvent, 'prev');
                }
              }}
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
          )}
        </div>
        {/* 텍스트 영역 (같은 그라데이션 위에 표시) */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 shrink-0 rounded-b-2xl text-white">
          <h2 className="text-lg font-bold truncate min-w-0">{leftBanner.title}</h2>
          {total > 1 && (
            <span className="bg-black/80 rounded-lg px-3 py-1.5 text-white text-sm font-medium shrink-0">
              {currentIndex + 1}/{total}
            </span>
          )}
        </div>
      </div>

      {/* 오른쪽 배너: 그라데이션을 카드 전체 한 레이어로 */}
      <div
        className="flex-1 flex flex-col rounded-2xl overflow-hidden cursor-pointer group min-w-0"
        style={{ background: gradientRight ?? FALLBACK_GRADIENT_RIGHT }}
        onClick={() => handleBannerClick(rightBanner.link)}
      >
        {/* 이미지 영역 */}
        <div className="relative flex-1 flex items-center justify-center p-6 min-h-0">
          <img
            src={rightBanner.image || PLACEHOLDER_BANNER}
            alt={rightBanner.title}
            className="max-w-full max-h-full object-contain rounded-xl group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.currentTarget.src = PLACEHOLDER_BANNER; }}
          />
          {total > 1 && (
            <button
              type="button"
              onClick={(e) => handleNavClick(e, 'next')}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/80 hover:bg-black rounded-full flex items-center justify-center transition-colors z-20"
              aria-label="다음 배너"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleNavClick(e as unknown as React.MouseEvent, 'next');
                }
              }}
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          )}
        </div>
        {/* 텍스트 영역 (같은 그라데이션 위에 표시) */}
        <div className="flex items-center px-4 py-3 shrink-0 rounded-b-2xl text-white">
          <h2 className="text-lg font-bold truncate min-w-0">{rightBanner.title}</h2>
        </div>
      </div>
    </div>
  );
};

export default DualBannerSlider;
