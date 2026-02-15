import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { Eye, EyeOff } from 'lucide-react';
import { login } from '@/services/authApi';
import { useAuth } from '@/contexts/AuthContext';
import { loginSchema, type LoginFormData } from '@/lib/validations';
import { clsx } from 'clsx';

const LoginPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login: loginContext } = useAuth();

  // 리다이렉트할 경로 (이전에 접근하려던 페이지)
  const from = (location.state as any)?.from?.pathname || '/';

  const {
    register: registerLogin,
    handleSubmit: handleSubmitLogin,
    formState: { errors: loginErrors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onLogin = async (data: LoginFormData) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await login(data);
      // AuthContext의 login 함수 호출 (토큰 저장 및 유저 정보 업데이트)
      await loginContext(response.access_token, response.refresh_token);
      // 이전에 접근하려던 페이지로 리다이렉트
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.message || '로그인에 실패했습니다');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* 로고 */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">비브라보</h1>
        </div>

        {/* 폼 영역 */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          {/* 탭 메뉴 - 로그인/회원가입 */}
          <div className="border-b border-gray-200 flex justify-center py-4">
            <div
              className="flex relative"
              style={{
                width: 314,
                maxWidth: '100%',
                height: 48,
                padding: 4,
                borderRadius: 60,
                opacity: 1,
                backgroundColor: '#EFF6FF',
              }}
            >
              <span
                className="flex-1 h-full flex items-center justify-center text-sm font-medium rounded-full relative z-10"
                style={{
                  backgroundColor: '#BFDBFE',
                  color: '#1E40AF',
                }}
              >
                로그인
              </span>
              <Link
                to="/signup"
                className="flex-1 h-full flex items-center justify-center text-sm font-medium transition-all rounded-full relative z-10 hover:bg-[#E0E7FF]"
                style={{
                  backgroundColor: '#EFF6FF',
                  color: '#64748B',
                }}
              >
                회원가입
              </Link>
            </div>
          </div>

          <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {/* 로그인 폼 */}
          <form onSubmit={handleSubmitLogin(onLogin)} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-gray-700 mb-2">
                  이메일
                </label>
                <input
                  id="login-email"
                  type="email"
                  {...registerLogin('email')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    loginErrors.email ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="이메일을 입력하세요"
                />
                {loginErrors.email && (
                  <p className="mt-1 text-sm text-red-600">{loginErrors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-gray-700 mb-2">
                  비밀번호
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    {...registerLogin('password')}
                    className={clsx(
                      'w-full px-4 py-2 pr-11 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                      loginErrors.password ? 'border-red-300' : 'border-gray-300'
                    )}
                    placeholder="비밀번호를 입력하세요"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-700 transition-colors"
                    tabIndex={0}
                    aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" aria-hidden />
                    ) : (
                      <Eye className="w-5 h-5" aria-hidden />
                    )}
                  </button>
                </div>
                {loginErrors.password && (
                  <p className="mt-1 text-sm text-red-600">{loginErrors.password.message}</p>
                )}
              </div>

              {/* 로그인 유지 체크박스 */}
              <div className="flex items-center">
                <input
                  id="keep-logged-in"
                  type="checkbox"
                  checked={keepLoggedIn}
                  onChange={(e) => setKeepLoggedIn(e.target.checked)}
                  className="w-4 h-4 border-gray-300 rounded text-primary focus:ring-primary"
                />
                <label htmlFor="keep-logged-in" className="ml-2 text-sm text-gray-700">
                  로그인유지
                </label>
              </div>

              {/* 로그인 버튼 */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full px-4 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? '로그인 중...' : '로그인'}
              </button>
            </form>

            {/* 아이디 찾기 / 비밀번호 찾기 */}
            <div className="mt-4 flex items-center justify-center gap-4 text-sm">
              <Link to={ROUTES.FIND_ID} className="text-gray-600 hover:text-primary transition-colors">
                아이디 찾기
              </Link>
              <span className="text-gray-300">|</span>
              <Link to={ROUTES.FIND_PASSWORD} className="text-gray-600 hover:text-primary transition-colors">
                비밀번호 찾기
              </Link>
            </div>

            {/* SNS 계정으로 회원가입 - 주석처리 */}
            {/* {activeTab === 'login' && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-center text-sm text-gray-600 mb-4">SNS 계정으로 회원가입</p>
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('kakao')}
                    className="w-12 h-12 rounded-full bg-yellow-400 flex items-center justify-center hover:bg-yellow-500 transition-colors shadow-sm"
                    aria-label="카카오 로그인"
                  >
                    <svg
                      className="w-6 h-6 text-gray-900"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M12 3C6.48 3 2 6.48 2 11c0 2.76 1.88 5.18 4.64 6.48L6 21l3.52-1.36C10.18 20.12 11.08 20.5 12 20.5c5.52 0 10-3.48 10-8S17.52 3 12 3z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('google')}
                    className="w-12 h-12 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors shadow-sm"
                    aria-label="구글 로그인"
                  >
                    <svg
                      className="w-6 h-6"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                      />
                      <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                      />
                      <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        fill="#FBBC05"
                      />
                      <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        fill="#EA4335"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSocialLogin('naver')}
                    className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center hover:bg-green-600 transition-colors shadow-sm"
                    aria-label="네이버 로그인"
                  >
                    <span className="text-white font-bold text-lg">N</span>
                  </button>
                </div>
              </div>
            )} */}
          </div>
        </div>

        {/* 관리자 로그인 링크 - 주석처리 */}
        {/* <div className="mt-6 text-center">
          <Link
            to="/admin/login"
            className="text-sm text-gray-600 hover:text-primary transition-colors"
          >
            관리자 로그인
          </Link>
        </div> */}

        {/* 저작권 */}
        <p className="mt-8 text-center text-sm text-gray-500">
          ⓒ 2026. (주)비브라보 Co., Ltd. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
