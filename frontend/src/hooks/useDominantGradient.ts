import { useState, useEffect } from 'react';

/**
 * 이미지 URL에서 대표 색상을 추출해 그라데이션 CSS 문자열로 반환.
 * CORS 등으로 추출 실패 시 null (fallback 배경 사용).
 */
export const useDominantGradient = (imageUrl: string | null): string | null => {
  const [gradient, setGradient] = useState<string | null>(null);

  useEffect(() => {
    if (!imageUrl) {
      setGradient(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setGradient(null);
          return;
        }
        const size = 64;
        canvas.width = size;
        canvas.height = size;
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue;
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        if (count === 0) {
          setGradient(null);
          return;
        }
        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);
        const darken = (v: number, pct: number) => Math.round(Math.max(0, v * (1 - pct)));
        const base = `${r}, ${g}, ${b}`;
        const from = `rgb(${base})`;
        const to = `rgb(${darken(r, 0.4)}, ${darken(g, 0.4)}, ${darken(b, 0.4)})`;
        setGradient(`linear-gradient(to bottom, ${from} 0%, ${to} 100%)`);
      } catch {
        setGradient(null);
      }
    };

    img.onerror = () => {
      if (!cancelled) setGradient(null);
    };

    img.src = imageUrl;
    return () => {
      cancelled = true;
      img.src = '';
    };
  }, [imageUrl]);

  return gradient;
};
