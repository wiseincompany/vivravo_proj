import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import { resetPassword } from '@/services/authApi';
import { resetPasswordSchema, type ResetPasswordFormData } from '@/lib/validations';
import { clsx } from 'clsx';
import { ROUTES } from '@/constants/routes';

const ResetPasswordPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) {
      setError('유효하지 않은 링크입니다. 비밀번호 찾기를 다시 시도해주세요.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      await resetPassword({
        reset_token: token,
        new_password: data.new_password,
      });
      setSuccess(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '비밀번호 변경에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">비브라보</h1>
          <p className="text-gray-600 mb-6">
            유효하지 않은 링크입니다. 비밀번호 찾기를 다시 시도해주세요.
          </p>
          <Link
            to={ROUTES.FIND_PASSWORD}
            className="inline-block px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors"
          >
            비밀번호 찾기
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">비브라보</h1>
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 text-green-600 mb-4">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">비밀번호가 변경되었습니다</h2>
          <p className="text-gray-600 mb-6">새 비밀번호로 로그인해주세요.</p>
          <Link
            to={ROUTES.LOGIN}
            className="inline-block px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors"
          >
            로그인
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">비브라보</h1>
          <p className="mt-2 text-gray-600">새 비밀번호 설정</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-6">
            <p className="text-sm text-gray-600 mb-6">
              사용할 새 비밀번호를 입력해주세요. (최소 8자)
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label htmlFor="new-password" className="block text-sm font-medium text-gray-700 mb-2">
                  새 비밀번호
                </label>
                <input
                  id="new-password"
                  type="password"
                  {...register('new_password')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.new_password ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="새 비밀번호 (최소 8자)"
                />
                {errors.new_password && (
                  <p className="mt-1 text-sm text-red-600">{errors.new_password.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium text-gray-700 mb-2">
                  비밀번호 확인
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  {...register('confirm_password')}
                  className={clsx(
                    'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.confirm_password ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="비밀번호 확인"
                />
                {errors.confirm_password && (
                  <p className="mt-1 text-sm text-red-600">{errors.confirm_password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full px-4 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? '변경 중...' : '비밀번호 변경'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-200 text-center">
              <Link to={ROUTES.LOGIN} className="text-sm text-gray-600 hover:text-primary transition-colors">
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

export default ResetPasswordPage;
