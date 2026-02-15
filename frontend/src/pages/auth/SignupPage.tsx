import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { register as registerApi } from '@/services/authApi';
import { signupSchema, type SignupFormData } from '@/lib/validations';
import { ROUTES } from '@/constants/routes';
import { clsx } from 'clsx';

const SignupPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      termsAgreed: false,
      privacyAgreed: false,
    },
  });

  const onSubmit = async (data: SignupFormData) => {
    try {
      setIsLoading(true);
      setError(null);
      await registerApi({
        email: data.email,
        password: data.password,
        username: data.username,
        gender: data.gender?.trim() || undefined,
        birth_date: data.birth_date?.trim() || undefined,
        phone_number: data.phone_number?.trim() || undefined,
      });
      navigate('/login', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '회원가입에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">비브라보</h1>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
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
              <Link
                to="/login"
                className="flex-1 h-full flex items-center justify-center text-sm font-medium transition-all rounded-full relative z-10 hover:bg-[#E0E7FF]"
                style={{
                  backgroundColor: '#EFF6FF',
                  color: '#64748B',
                }}
              >
                로그인
              </Link>
              <span
                className="flex-1 h-full flex items-center justify-center text-sm font-medium rounded-full relative z-10"
                style={{
                  backgroundColor: '#BFDBFE',
                  color: '#1E40AF',
                }}
              >
                회원가입
              </span>
            </div>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-3">
                <p className="text-sm font-medium text-gray-700">약관 동의</p>
                <label
                  className={clsx(
                    'flex items-center gap-2 cursor-pointer text-sm text-gray-700',
                    errors.termsAgreed && 'text-red-600'
                  )}
                  htmlFor="signup-termsAgreed"
                >
                  <input
                    id="signup-termsAgreed"
                    type="checkbox"
                    {...register('termsAgreed')}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                    aria-describedby={errors.termsAgreed ? 'signup-termsAgreed-error' : undefined}
                  />
                  <span>
                    <Link to={`${ROUTES.TERMS}?from=signup`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      이용약관
                    </Link>
                    에 동의합니다. <span className="text-red-500">(필수)</span>
                  </span>
                </label>
                {errors.termsAgreed && (
                  <p id="signup-termsAgreed-error" className="mt-1 text-sm text-red-600">
                    {errors.termsAgreed.message}
                  </p>
                )}
                <label
                  className={clsx(
                    'flex items-center gap-2 cursor-pointer text-sm text-gray-700',
                    errors.privacyAgreed && 'text-red-600'
                  )}
                  htmlFor="signup-privacyAgreed"
                >
                  <input
                    id="signup-privacyAgreed"
                    type="checkbox"
                    {...register('privacyAgreed')}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                    aria-describedby={errors.privacyAgreed ? 'signup-privacyAgreed-error' : undefined}
                  />
                  <span>
                    <Link to={`${ROUTES.PRIVACY}?from=signup`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      개인정보처리방침
                    </Link>
                    에 동의합니다. <span className="text-red-500">(필수)</span>
                  </span>
                </label>
                {errors.privacyAgreed && (
                  <p id="signup-privacyAgreed-error" className="mt-1 text-sm text-red-600">
                    {errors.privacyAgreed.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-sm font-medium text-gray-700 mb-2">
                  이메일
                </label>
                <input
                  id="signup-email"
                  type="email"
                  {...register('email')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.email ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="이메일을 입력하세요"
                  autoComplete="email"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-username" className="block text-sm font-medium text-gray-700 mb-2">
                  이름
                </label>
                <input
                  id="signup-username"
                  type="text"
                  {...register('username')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.username ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="이름을 입력하세요"
                  autoComplete="name"
                />
                {errors.username && (
                  <p className="mt-1 text-sm text-red-600">{errors.username.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-sm font-medium text-gray-700 mb-2">
                  비밀번호
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                    className={clsx(
                      'w-full px-4 py-2 pr-10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                      errors.password ? 'border-red-300' : 'border-gray-300'
                    )}
                    placeholder="비밀번호 (8자 이상)"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                  비밀번호 확인
                </label>
                <input
                  id="signup-confirmPassword"
                  type="password"
                  {...register('confirmPassword')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="비밀번호를 다시 입력하세요"
                  autoComplete="new-password"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-gender" className="block text-sm font-medium text-gray-700 mb-2">
                  성별 <span className="text-gray-400 font-normal">(선택)</span>
                </label>
                <select
                  id="signup-gender"
                  {...register('gender')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary bg-white',
                    errors.gender ? 'border-red-300' : 'border-gray-300'
                  )}
                  aria-label="성별 선택"
                >
                  <option value="">선택 안 함</option>
                  <option value="male">남성</option>
                  <option value="female">여성</option>
                  <option value="other">기타</option>
                </select>
                {errors.gender && (
                  <p className="mt-1 text-sm text-red-600">{errors.gender.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-birth_date" className="block text-sm font-medium text-gray-700 mb-2">
                  생년월일 <span className="text-gray-400 font-normal">(선택)</span>
                </label>
                <input
                  id="signup-birth_date"
                  type="date"
                  {...register('birth_date')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.birth_date ? 'border-red-300' : 'border-gray-300'
                  )}
                  aria-label="생년월일"
                />
                {errors.birth_date && (
                  <p className="mt-1 text-sm text-red-600">{errors.birth_date.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="signup-phone_number" className="block text-sm font-medium text-gray-700 mb-2">
                  휴대폰 번호 <span className="text-gray-400 font-normal">(선택)</span>
                </label>
                <input
                  id="signup-phone_number"
                  type="tel"
                  {...register('phone_number')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.phone_number ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="010-0000-0000"
                  autoComplete="tel"
                  maxLength={20}
                  aria-label="휴대폰 번호"
                />
                {errors.phone_number && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone_number.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 rounded-lg font-medium text-white bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                {isLoading ? '가입 중...' : '회원가입'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
