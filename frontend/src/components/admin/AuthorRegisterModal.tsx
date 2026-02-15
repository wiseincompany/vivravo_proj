import { useState, useCallback, useEffect } from 'react';
import { X } from 'lucide-react';
import { createAuthor, updateAuthor, type AuthorOption } from '@/services/contractsApi';
import { clsx } from 'clsx';

interface AuthorRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** 수정 모드일 때 기존 작가 데이터 */
  initialData?: AuthorOption | null;
}

const AuthorRegisterModal = ({ isOpen, onClose, onSuccess, initialData }: AuthorRegisterModalProps) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleReset = useCallback(() => {
    setName('');
    setEmail('');
    setPhone('');
    setBio('');
    setIsActive(true);
    setErrors({});
  }, []);

  useEffect(() => {
    if (isOpen && initialData) {
      setName(initialData.name ?? '');
      setEmail(initialData.email ?? '');
      setPhone(initialData.phone ?? '');
      setBio(initialData.bio ?? '');
      setIsActive(initialData.is_active !== false);
      setErrors({});
    } else if (isOpen && !initialData) {
      handleReset();
    }
  }, [isOpen, initialData]);

  const handleClose = useCallback(() => {
    handleReset();
    onClose();
  }, [handleReset, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!name.trim()) {
      err.name = '실명을 입력해주세요.';
    }
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    try {
      setSubmitting(true);
      const payload = {
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        bio: bio.trim() || undefined,
        is_active: isActive,
      };
      if (initialData?.id) {
        await updateAuthor(initialData.id, payload);
        alert('작가 정보가 수정되었습니다.');
      } else {
        await createAuthor(payload);
      }
      handleReset();
      onSuccess();
      onClose();
    } catch (error) {
      alert(error instanceof Error ? error.message : initialData ? '작가 수정에 실패했습니다.' : '작가 등록에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="author-register-title"
    >
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 id="author-register-title" className="text-lg font-semibold text-gray-900">
            {initialData ? '작가 수정' : '작가 등록'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="author-name" className="block text-sm font-medium text-gray-700 mb-1">
              실명 <span className="text-red-500">*</span>
            </label>
            <input
              id="author-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
              className={clsx(
                'w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                errors.name ? 'border-red-500' : 'border-gray-300'
              )}
            />
            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="author-email" className="block text-sm font-medium text-gray-700 mb-1">
              이메일
            </label>
            <input
              id="author-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="author@example.com"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label htmlFor="author-phone" className="block text-sm font-medium text-gray-700 mb-1">
              연락처
            </label>
            <input
              id="author-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="010-1234-5678"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label htmlFor="author-status" className="block text-sm font-medium text-gray-700 mb-1">
              상태
            </label>
            <select
              id="author-status"
              value={isActive ? 'active' : 'inactive'}
              onChange={(e) => setIsActive(e.target.value === 'active')}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="active">활성</option>
              <option value="inactive">비활성</option>
            </select>
          </div>

          <div>
            <label htmlFor="author-bio" className="block text-sm font-medium text-gray-700 mb-1">
              소개
            </label>
            <textarea
              id="author-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="작가 소개를 입력하세요..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-y"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (initialData ? '수정 중...' : '등록 중...') : (initialData ? '수정' : '등록')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AuthorRegisterModal;
