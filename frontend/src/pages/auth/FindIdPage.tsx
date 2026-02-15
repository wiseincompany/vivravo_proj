import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { Mail } from 'lucide-react';
import { findEmail } from '@/services/authApi';
import { findIdSchema, type FindIdFormData } from '@/lib/validations';
import { clsx } from 'clsx';

const FindIdPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FindIdFormData>({
    resolver: zodResolver(findIdSchema),
  });

  const onSubmit = async (data: FindIdFormData) => {
    try {
      setIsLoading(true);
      setError(null);
      setResult(null);
      const response = await findEmail({
        username: data.username.trim(),
        phone_number: data.phone_number.trim(),
      });
      setResult(response.masked_email);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '일치하는 회원 정보를 찾을 수 없습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* 로고 */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">비브라보</h1>
          <p className="mt-2 text-gray-600">아이디(이메일) 찾기</p>
        </div>

        {/* 폼 영역 */}
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
          <div className="p-6">
            {result ? (
              /* 결과 표시 */
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mb-4">
                  <Mail className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900 mb-2">등록된 이메일</h2>
                <p className="text-xl font-medium text-primary mb-6 break-all">{result}</p>
                <p className="text-sm text-gray-500 mb-6">
                  가입 시 등록한 이메일입니다.
                </p>
                <div className="flex gap-3 justify-center">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    다시 찾기
                  </button>
                  <Link
                    to={ROUTES.LOGIN}
                    className="px-4 py-2 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors inline-block"
                  >
                    로그인
                  </Link>
                </div>
              </div>
            ) : (
              /* 입력 폼 */
              <>
                <p className="text-sm text-gray-600 mb-6">
                  가입 시 등록한 이름과 휴대폰 번호를 입력해주세요.
                </p>

                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label htmlFor="find-id-username" className="block text-sm font-medium text-gray-700 mb-2">
                      이름
                    </label>
                    <input
                      id="find-id-username"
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
                    <label htmlFor="find-id-phone" className="block text-sm font-medium text-gray-700 mb-2">
                      휴대폰 번호
                    </label>
                    <input
                      id="find-id-phone"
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
                    {isLoading ? '찾는 중...' : '이메일 찾기'}
                  </button>
                </form>
              </>
            )}

            {/* 로그인 링크 */}
            <div className="mt-6 pt-6 border-t border-gray-200 flex justify-center gap-4 text-sm">
              <Link to={ROUTES.FIND_PASSWORD} className="text-gray-600 hover:text-primary transition-colors">
                비밀번호 찾기
              </Link>
              <span className="text-gray-300">|</span>
              <Link to={ROUTES.LOGIN} className="text-gray-600 hover:text-primary transition-colors">
                로그인으로 돌아가기
              </Link>
            </div>
          </div>
        </div>

        {/* 저작권 */}
        <p className="mt-8 text-center text-sm text-gray-500">
          ⓒ 2026. (주)비브라보 Co., Ltd. All rights reserved.
        </p>
      </div>
    </div>
  );
};

export default FindIdPage;
