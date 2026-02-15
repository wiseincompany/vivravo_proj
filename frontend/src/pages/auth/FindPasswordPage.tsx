import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { requestPasswordReset } from '@/services/authApi';
import { findPasswordSchema, type FindPasswordFormData } from '@/lib/validations';
import { clsx } from 'clsx';
import { ROUTES } from '@/constants/routes';

const FindPasswordPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FindPasswordFormData>({
    resolver: zodResolver(findPasswordSchema),
  });

  const onSubmit = async (data: FindPasswordFormData) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await requestPasswordReset({
        email: data.email.trim(),
        username: data.username.trim(),
        phone_number: data.phone_number.trim(),
      });
      navigate(`${ROUTES.RESET_PASSWORD}?token=${encodeURIComponent(response.reset_token)}`, {
        replace: true,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '일치하는 회원 정보를 찾을 수 없습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">비브라보</h1>
          <p className="mt-2 text-gray-600">비밀번호 찾기</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-6">
            <p className="text-sm text-gray-600 mb-6">
              가입 시 등록한 이메일, 이름, 휴대폰 번호를 입력해주세요.
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="find-pw-email" className="block text-sm font-medium text-gray-700 mb-2">
                  이메일
                </label>
                <input
                  id="find-pw-email"
                  type="email"
                  {...register('email')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.email ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="가입 시 등록한 이메일"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="find-pw-username" className="block text-sm font-medium text-gray-700 mb-2">
                  이름
                </label>
                <input
                  id="find-pw-username"
                  type="text"
                  {...register('username')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.username ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="가입 시 등록한 이름"
                />
                {errors.username && (
                  <p className="mt-1 text-sm text-red-600">{errors.username.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="find-pw-phone" className="block text-sm font-medium text-gray-700 mb-2">
                  휴대폰 번호
                </label>
                <input
                  id="find-pw-phone"
                  type="tel"
                  {...register('phone_number')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.phone_number ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="가입 시 등록한 휴대폰 번호 (숫자만 입력)"
                />
                {errors.phone_number && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone_number.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full px-4 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? '확인 중...' : '비밀번호 재설정'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-200 flex justify-center gap-4 text-sm">
              <Link to={ROUTES.FIND_ID} className="text-gray-600 hover:text-primary transition-colors">
                아이디 찾기
              </Link>
              <span className="text-gray-300">|</span>
              <Link to={ROUTES.LOGIN} className="text-gray-600 hover:text-primary transition-colors">
                로그인으로 돌아가기
              </Link>
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-gray-500">
          ⓒ 2026. (주)비브라보 Co., Ltd. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default FindPasswordPage;
