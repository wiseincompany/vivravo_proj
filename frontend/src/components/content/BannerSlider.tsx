import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Banner } from '@/mocks/homeData';

interface BannerSliderProps {
  banners: Banner[];
}

const BannerSlider = ({ banners }: BannerSliderProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(true);

  useEffect(() => {
    if (!isAutoPlay || banners.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 5000); // 5초마다 자동 전환

    return () => clearInterval(interval);
  }, [isAutoPlay, banners.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setIsAutoPlay(false);
    setTimeout(() => setIsAutoPlay(true), 10000); // 10초 후 자동 재생 재개
  };

  const goToPrevious = () => {
    goToSlide((currentIndex - 1 + banners.length) % banners.length);
  };

  const goToNext = () => {
    goToSlide((currentIndex + 1) % banners.length);
  };

  if (banners.length === 0) return null;

  return (
    <div
      className="relative w-full h-[400px] rounded-lg overflow-hidden bg-gray-200"
      onMouseEnter={() => setIsAutoPlay(false)}
      onMouseLeave={() => setIsAutoPlay(true)}
    >
      {/* 배너 이미지 */}
      <div className="relative w-full h-full">
        {banners.map((banner, index) => (
          <div
            key={banner.id}
            className={`absolute inset-0 transition-opacity duration-500 ${
              index === currentIndex ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={banner.image}
              alt={banner.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent" />
            <div className="absolute left-8 bottom-8 text-white max-w-md">
              <h2 className="text-3xl font-bold mb-2">{banner.title}</h2>
              <p className="text-lg mb-4">{banner.description}</p>
              <a
                href={banner.link}
                className="inline-block px-6 py-2 bg-point text-white font-semibold rounded-lg hover:bg-point-dark transition-colors"
              >
                자세히 보기
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* 이전/다음 버튼 */}
      <button
        onClick={goToPrevious}
        className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-lg transition-colors"
        aria-label="이전 배너"
      >
        <ChevronLeft className="w-5 h-5 text-gray-700" />
      </button>
      <button
        onClick={goToNext}
        className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/80 hover:bg-white rounded-full shadow-lg transition-colors"
        aria-label="다음 배너"
      >
        <ChevronRight className="w-5 h-5 text-gray-700" />
      </button>

      {/* 인디케이터 */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2">
        {banners.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentIndex
                ? 'bg-point w-8'
                : 'bg-white/50 hover:bg-white/80'
            }`}
            aria-label={`배너 ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
};

export default BannerSlider;
