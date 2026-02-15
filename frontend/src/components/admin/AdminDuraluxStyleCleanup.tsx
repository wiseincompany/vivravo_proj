import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * 어드민 경로를 벗어날 때 Duralux CSS 링크를 제거하여 사용자 페이지에 테마가 남지 않도록 합니다.
 * Router 내부에서만 사용해야 합니다.
 */
const AdminDuraluxStyleCleanup = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname.startsWith('/admin')) return;
    document.querySelectorAll('link[data-admin-duralux="true"]').forEach((el) => el.remove());
  }, [pathname]);

  return null;
};

export default AdminDuraluxStyleCleanup;
