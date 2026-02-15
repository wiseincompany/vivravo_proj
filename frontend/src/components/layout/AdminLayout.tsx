import { ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminDuraluxStyles } from '@/hooks/useAdminDuraluxStyles';
import { clsx } from 'clsx';

interface AdminLayoutProps {
  children: ReactNode;
  pageTitle: string;
  pageDescription?: string;
  headerActions?: ReactNode;
}

interface MenuItem {
  path: string;
  label: string;
  iconClass: string;
}

const menuItems: MenuItem[] = [
  { path: '/admin/dashboard', label: '대시보드', iconClass: 'feather-airplay' },
  { path: '/admin/users', label: '회원 관리', iconClass: 'feather-users' },
  { path: '/admin/banners', label: '배너 관리', iconClass: 'feather-image' },
  { path: '/admin/contents', label: '콘텐츠 관리', iconClass: 'feather-book' },
  { path: '/admin/ai-jobs', label: 'AI 작업 관리', iconClass: 'feather-zap' },
  { path: '/admin/contracts', label: '계약관리', iconClass: 'feather-file-text' },
  { path: '/admin/master', label: '마스터관리', iconClass: 'feather-sliders' },
  { path: '/admin/integrations', label: '연동관리', iconClass: 'feather-link-2' },
];

const AdminLayout = ({ children, pageTitle, pageDescription, headerActions }: AdminLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useAdminDuraluxStyles();

  useEffect(() => {
    return () => {
      document.body.classList.remove('nxl-navigation-open');
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="vivravo-admin-duralux">
      {/* Sidebar */}
      <nav className="nxl-navigation">
        <div className="navbar-wrapper">
          <div className="m-header">
            <Link to="/admin/dashboard" className="b-brand text-decoration-none text-dark d-flex align-items-center">
              <span className="logo logo-lg fw-bolder" style={{ letterSpacing: '0.05em' }}>VIVRAVO</span>
              <span className="logo logo-sm fw-bolder">V</span>
            </Link>
          </div>
          <div className="navbar-content">
            <ul className="nxl-navbar">
              <li className="nxl-item nxl-caption">
                <label>메뉴</label>
              </li>
              {menuItems.map((item) => {
                const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                return (
                  <li key={item.path} className="nxl-item">
                    <Link
                      to={item.path}
                      className={clsx('nxl-link', isActive && 'active')}
                    >
                      <span className="nxl-micon">
                        <i className={item.iconClass}></i>
                      </span>
                      <span className="nxl-mtext">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="card text-center mt-3 mx-3">
              <div className="card-body py-3">
                <p className="fs-11 text-muted mb-0">{user?.username || '관리자'}</p>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Header */}
      <header className="nxl-header d-flex align-items-center">
        <div className="header-wrapper d-flex align-items-center w-100">
          <div className="header-left d-flex align-items-center gap-3">
            <a
              href="#"
              className="nxl-head-mobile-toggler d-lg-none"
              onClick={(e) => { e.preventDefault(); document.body.classList.toggle('nxl-navigation-open'); }}
              aria-label="메뉴 열기"
            >
              <div className="hamburger hamburger--arrowturn">
                <div className="hamburger-box">
                  <div className="hamburger-inner"></div>
                </div>
              </div>
            </a>
          </div>
          <div className="header-right ms-auto d-flex align-items-center">
            <div className="dropdown d-flex align-items-center" ref={dropdownRef}>
              <a
                href="#"
                className="avatar-text avatar-md bg-primary text-white"
                onClick={(e) => { e.preventDefault(); setDropdownOpen((prev) => !prev); }}
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                <i className="feather-user"></i>
              </a>
              <div
                className={clsx('dropdown-menu dropdown-menu-start', dropdownOpen && 'show')}
                style={{ right: 0, left: 'auto', minWidth: 'auto', width: 'max-content' }}
              >
                <Link to="/admin/login" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                  <i className="feather-log-in me-2"></i>
                  로그인
                </Link>
                <div className="dropdown-divider"></div>
                <a
                  href="#"
                  className="dropdown-item"
                  onClick={(e) => { e.preventDefault(); setDropdownOpen(false); handleLogout(); }}
                >
                  <i className="feather-log-out me-2"></i>
                  로그아웃
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="nxl-container">
        <div className="nxl-content">
          <div className="page-header">
            <div className="page-header-left d-flex align-items-center flex-wrap gap-2">
              <div className="page-header-title">
                <h5 className="m-b-10">{pageTitle}</h5>
                {pageDescription && <p className="text-muted fs-12 mb-0">{pageDescription}</p>}
              </div>
            </div>
            {headerActions && <div className="page-header-right ms-auto">{headerActions}</div>}
          </div>
          <div className="main-content">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
