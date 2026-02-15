import { useEffect, useState } from 'react';

const DURALUX_CSS = [
  '/admin/duralux/css/bootstrap.min.css',
  '/admin/duralux/css/vendors.min.css',
  '/admin/duralux/css/theme.min.css',
];

/**
 * 어드민 전용 Duralux 테마 CSS를 head에 주입하고, 로드 완료 시 isReady를 true로 둡니다.
 * 어드민 페이지 간 이동 시에는 제거하지 않아 깜빡임을 방지하고,
 * 어드민을 벗어날 때는 App 내 AdminDuraluxStyleCleanup에서 제거합니다.
 */
export const useAdminDuraluxStyles = (): { isReady: boolean } => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const existing = document.querySelectorAll('link[data-admin-duralux="true"]');
    if (existing.length > 0) {
      setIsReady(true);
      return;
    }

    let loaded = 0;
    const total = DURALUX_CSS.length;
    const checkAllLoaded = () => {
      loaded += 1;
      if (loaded >= total) setIsReady(true);
    };

    DURALUX_CSS.forEach((href) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.setAttribute('data-admin-duralux', 'true');
      link.onload = checkAllLoaded;
      link.onerror = checkAllLoaded;
      document.head.appendChild(link);
    });
  }, []);

  return { isReady };
};
