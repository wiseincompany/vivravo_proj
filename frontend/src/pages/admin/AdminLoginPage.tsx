import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminDuraluxStyles } from '@/hooks/useAdminDuraluxStyles';
import { login } from '@/services/authApi';
import { loginSchema, type LoginFormData } from '@/lib/validations';
import { clsx } from 'clsx';

const AdminLoginPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { login: loginContext } = useAuth();

  useAdminDuraluxStyles();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/admin';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await login(data);
      await loginContext(response.access_token, response.refresh_token);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-cover-wrapper">
      <div className="auth-cover-content-inner">
        <div className="auth-cover-content-wrapper">
          <div className="auth-img">
            <img src="/admin/duralux/images/auth/auth-cover-login-bg.svg" alt="" className="img-fluid" />
          </div>
        </div>
      </div>
      <div className="auth-cover-sidebar-inner">
        <div className="auth-cover-card-wrapper">
          <div className="auth-cover-card p-sm-5">
            <div className="wd-50 mb-5">
              <Link to="/admin/login" className="text-decoration-none text-dark">
                <span className="fw-bolder fs-1" style={{ letterSpacing: '0.05em' }}>VIVRAVO</span>
              </Link>
            </div>
            <h2 className="fs-20 fw-bolder mb-4">관리자 로그인</h2>
            <h4 className="fs-13 fw-bold mb-2">VIVRAVO 관리자 시스템</h4>
            <p className="fs-12 fw-medium text-muted mb-4">관리자 계정으로 로그인하세요.</p>

            {error && (
              <div className="alert alert-danger mb-4" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="w-100 mt-2 pt-2">
              <div className="mb-4">
                <input
                  id="admin-email"
                  type="email"
                  {...register('email')}
                  className={clsx('form-control', errors.email && 'is-invalid')}
                  placeholder="이메일"
                  required
                />
                {errors.email && (
                  <div className="invalid-feedback d-block">{errors.email.message}</div>
                )}
              </div>
              <div className="mb-4">
                <input
                  id="admin-password"
                  type="password"
                  {...register('password')}
                  className={clsx('form-control', errors.password && 'is-invalid')}
                  placeholder="비밀번호"
                  required
                />
                {errors.password && (
                  <div className="invalid-feedback d-block">{errors.password.message}</div>
                )}
              </div>
              <div className="mt-5">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn btn-lg btn-primary w-100"
                >
                  {isLoading ? '로그인 중...' : '로그인'}
                </button>
              </div>
            </form>

            <div className="mt-5 text-muted fs-12">
              이 시스템은 관리자 전용입니다. 무단 접근 시 법적 조치를 취할 수 있습니다.
            </div>

            <div className="w-100 mt-4 pt-3 text-center">
              <a href="/login" className="fs-12 text-primary">
                일반 사용자 로그인
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default AdminLoginPage;
