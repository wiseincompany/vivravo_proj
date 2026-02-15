import { useRef, useState, useCallback } from 'react';

interface UseSwipeOptions {
  threshold?: number; // 최소 스와이프 거리 (px)
  scrollStep?: number; // 스크롤 이동 거리 (px)
}

interface UseSwipeReturn {
  containerRef: React.RefObject<HTMLDivElement>;
  handleTouchStart: (e: React.TouchEvent) => void;
  handleTouchMove: (e: React.TouchEvent) => void;
  handleTouchEnd: (e: React.TouchEvent) => void;
  handleMouseDown: (e: React.MouseEvent) => void;
}

export const useSwipe = (options: UseSwipeOptions = {}): UseSwipeReturn => {
  const { threshold = 50, scrollStep = 300 } = options;
  const containerRef = useRef<HTMLDivElement>(null);
  const [_startX, setStartX] = useState<number | null>(null);
  const [_startY, setStartY] = useState<number | null>(null);
  const [_startScrollLeft, setStartScrollLeft] = useState<number>(0);
  const [_isDragging, setIsDragging] = useState(false);

  const touchStateRef = useRef<{
    startX: number;
    startY: number;
    startScrollLeft: number;
    isDragging: boolean;
  } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!containerRef.current) return;
    const touch = e.touches[0];
    const startScrollLeftValue = containerRef.current.scrollLeft;
    
    touchStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startScrollLeft: startScrollLeftValue,
      isDragging: true,
    };
    
    setStartX(touch.clientX);
    setStartY(touch.clientY);
    setStartScrollLeft(startScrollLeftValue);
    setIsDragging(true);
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStateRef.current || !containerRef.current) return;
      
      const touch = e.touches[0];
      const { startX: startXValue, startY: startYValue, startScrollLeft: startScrollLeftValue } = touchStateRef.current;
      
      const deltaX = touch.clientX - startXValue;
      const deltaY = touch.clientY - startYValue;

      // 수직 스크롤이 더 크면 스와이프로 인식하지 않음
      if (Math.abs(deltaY) > Math.abs(deltaX)) {
        return;
      }

      // 스크롤을 직접 조작
      e.preventDefault();
      containerRef.current.scrollLeft = startScrollLeftValue - deltaX;
    },
    []
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStateRef.current || !containerRef.current) {
        touchStateRef.current = null;
        setIsDragging(false);
        setStartX(null);
        setStartY(null);
        return;
      }

      const touch = e.changedTouches[0];
      const { startX: startXValue } = touchStateRef.current;
      const deltaX = touch.clientX - startXValue;

      // 스와이프 거리가 threshold보다 크면 추가 스크롤
      if (Math.abs(deltaX) > threshold) {
        const currentScroll = containerRef.current.scrollLeft;
        if (deltaX < 0) {
          // 왼쪽으로 스와이프 (오른쪽으로 스크롤)
          containerRef.current.scrollTo({
            left: currentScroll + scrollStep,
            behavior: 'smooth',
          });
        } else {
          // 오른쪽으로 스와이프 (왼쪽으로 스크롤)
          containerRef.current.scrollTo({
            left: currentScroll - scrollStep,
            behavior: 'smooth',
          });
        }
      }

      touchStateRef.current = null;
      setIsDragging(false);
      setStartX(null);
      setStartY(null);
    },
    [threshold, scrollStep]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!containerRef.current) return;
      const startXValue = e.clientX;
      const startYValue = e.clientY;
      const startScrollLeftValue = containerRef.current.scrollLeft;
      
      setStartX(startXValue);
      setStartY(startYValue);
      setStartScrollLeft(startScrollLeftValue);
      setIsDragging(true);

      const handleMouseMove = (e: MouseEvent) => {
        if (!containerRef.current) return;
        
        const deltaX = e.clientX - startXValue;
        const deltaY = e.clientY - startYValue;

        // 수직 스크롤이 더 크면 스와이프로 인식하지 않음
        if (Math.abs(deltaY) > Math.abs(deltaX)) {
          return;
        }

        // 스크롤을 직접 조작
        containerRef.current.scrollLeft = startScrollLeftValue - deltaX;
      };

      const handleMouseUp = (e: MouseEvent) => {
        if (!containerRef.current) {
          setIsDragging(false);
          setStartX(null);
          setStartY(null);
          document.removeEventListener('mousemove', handleMouseMove);
          document.removeEventListener('mouseup', handleMouseUp);
          return;
        }

        const deltaX = e.clientX - startXValue;

        // 스와이프 거리가 threshold보다 크면 추가 스크롤
        if (Math.abs(deltaX) > threshold) {
          const currentScroll = containerRef.current.scrollLeft;
          if (deltaX < 0) {
            // 왼쪽으로 스와이프 (오른쪽으로 스크롤)
            containerRef.current.scrollTo({
              left: currentScroll + scrollStep,
              behavior: 'smooth',
            });
          } else {
            // 오른쪽으로 스와이프 (왼쪽으로 스크롤)
            containerRef.current.scrollTo({
              left: currentScroll - scrollStep,
              behavior: 'smooth',
            });
          }
        }

        setIsDragging(false);
        setStartX(null);
        setStartY(null);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    },
    [threshold, scrollStep]
  );

  return {
    containerRef,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleMouseDown,
  };
};
