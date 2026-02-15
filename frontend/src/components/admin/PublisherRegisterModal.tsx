import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { createPublisher, updatePublisher, type Publisher } from '@/services/contractsApi';
import { useAuth } from '@/contexts/AuthContext';
import { clsx } from 'clsx';

interface PublisherRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  /** 수정 모드일 때 기존 출판사 데이터 */
  initialData?: Publisher | null;
}

const BANK_OPTIONS = [
  '은행 선택',
  '국민은행',
  '신한은행',
  '우리은행',
  '하나은행',
  '농협은행',
  '기업은행',
  '카카오뱅크',
  '토스뱅크',
  'SC제일은행',
  '씨티은행',
  '케이뱅크',
  '새마을금고',
  '신협',
  '우체국',
  '기타',
];

const PublisherRegisterModal = ({ isOpen, onClose, onSuccess, initialData }: PublisherRegisterModalProps) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const isEditMode = !!initialData?.id;
  const [settlementPublisherName, setSettlementPublisherName] = useState('');
  const [businessNumber, setBusinessNumber] = useState('');
  const [invoiceEmail, setInvoiceEmail] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [settlementContactName, setSettlementContactName] = useState('');
  const [settlementContactPhone, setSettlementContactPhone] = useState('');
  const [settlementContactEmail, setSettlementContactEmail] = useState('');
  const [contractContactName, setContractContactName] = useState('');
  const [contractContactPhone, setContractContactPhone] = useState('');
  const [contractContactEmail, setContractContactEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const populateFromPublisher = useCallback((p: Publisher) => {
    setSettlementPublisherName(p.settlement_publisher_name || p.cp_name || '');
    setBusinessNumber(p.business_number || '');
    setInvoiceEmail(p.invoice_email || '');
    setBankName(p.bank_name || '');
    setBankAccount(p.bank_account || '');
    setSettlementContactName(p.settlement_contact_name || '');
    setSettlementContactPhone(p.settlement_contact_phone || '');
    setSettlementContactEmail(p.settlement_contact_email || '');
    setContractContactName(p.contract_contact_name || '');
    setContractContactPhone(p.contract_contact_phone || '');
    setContractContactEmail(p.contract_contact_email || '');
  }, []);

  const handleReset = useCallback(() => {
    setSettlementPublisherName('');
    setBusinessNumber('');
    setInvoiceEmail('');
    setBankName('');
    setBankAccount('');
    setSettlementContactName('');
    setSettlementContactPhone('');
    setSettlementContactEmail('');
    setContractContactName('');
    setContractContactPhone('');
    setContractContactEmail('');
    setErrors({});
  }, []);

  useEffect(() => {
    if (isOpen && initialData) {
      populateFromPublisher(initialData);
    } else if (isOpen && !initialData) {
      handleReset();
    }
  }, [isOpen, initialData, populateFromPublisher, handleReset]);

  const handleClose = useCallback(() => {
    handleReset();
    onClose();
  }, [handleReset, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!settlementPublisherName.trim()) {
      err.settlementPublisherName = '정산 출판사명을 입력해주세요.';
    }
    if (!businessNumber.trim()) {
      err.businessNumber = '사업자등록번호를 입력해주세요.';
    }
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    const payload = {
      cp_name: settlementPublisherName.trim(),
      settlement_publisher_name: settlementPublisherName.trim(),
      business_number: businessNumber.trim(),
      is_active: true,
      invoice_email: invoiceEmail.trim() || undefined,
      bank_name: bankName && bankName !== '은행 선택' ? bankName : undefined,
      bank_account: bankAccount.trim() || undefined,
      settlement_contact_name: settlementContactName.trim() || undefined,
      settlement_contact_phone: settlementContactPhone.trim() || undefined,
      settlement_contact_email: settlementContactEmail.trim() || undefined,
      contract_contact_name: contractContactName.trim() || undefined,
      contract_contact_phone: contractContactPhone.trim() || undefined,
      contract_contact_email: contractContactEmail.trim() || undefined,
    };

    try {
      setSubmitting(true);
      if (isEditMode && initialData) {
        await updatePublisher(initialData.id, payload);
      } else {
        await createPublisher(payload);
      }
      handleReset();
      onSuccess();
      onClose();
    } catch (error) {
      const msg = error instanceof Error ? error.message : '출판사 등록에 실패했습니다.';
      if (msg.includes('로그인이 만료')) {
        await logout();
        onClose();
        navigate('/admin/login', { state: { from: { pathname: '/admin/contracts' } } });
        return;
      }
      alert(msg);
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
      aria-labelledby="publisher-register-title"
    >
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 id="publisher-register-title" className="text-lg font-semibold text-gray-900">
            {isEditMode ? '출판사 수정' : '출판사 등록'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* 기본 정보 */}
          <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">기본 정보</h3>
            <div className="space-y-3">
              <div>
                <label htmlFor="settlement-publisher-name" className="block text-sm font-medium text-gray-700 mb-1">
                  정산 출판사명 <span className="text-red-500">*</span>
                </label>
                <input
                  id="settlement-publisher-name"
                  type="text"
                  value={settlementPublisherName}
                  onChange={(e) => setSettlementPublisherName(e.target.value)}
                  placeholder="주식회사 비브라보"
                  className={clsx(
                    'w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.settlementPublisherName ? 'border-red-500' : 'border-gray-300'
                  )}
                />
                {errors.settlementPublisherName && (
                  <p className="text-red-500 text-sm mt-1">{errors.settlementPublisherName}</p>
                )}
              </div>
              <div>
                <label htmlFor="business-number" className="block text-sm font-medium text-gray-700 mb-1">
                  사업자등록번호 <span className="text-red-500">*</span>
                </label>
                <input
                  id="business-number"
                  type="text"
                  value={businessNumber}
                  onChange={(e) => setBusinessNumber(e.target.value)}
                  placeholder="123-45-67890"
                  className={clsx(
                    'w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary',
                    errors.businessNumber ? 'border-red-500' : 'border-gray-300'
                  )}
                />
                {errors.businessNumber && <p className="text-red-500 text-sm mt-1">{errors.businessNumber}</p>}
              </div>
              <div>
                <label htmlFor="invoice-email" className="block text-sm font-medium text-gray-700 mb-1">
                  계산서발행이메일
                </label>
                <input
                  id="invoice-email"
                  type="email"
                  value={invoiceEmail}
                  onChange={(e) => setInvoiceEmail(e.target.value)}
                  placeholder="invoice@example.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label htmlFor="bank-name" className="block text-sm font-medium text-gray-700 mb-1">
                  은행
                </label>
                <select
                  id="bank-name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {[...BANK_OPTIONS, ...(bankName && !BANK_OPTIONS.includes(bankName) ? [bankName] : [])].map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bank-account" className="block text-sm font-medium text-gray-700 mb-1">
                  계좌번호
                </label>
                <input
                  id="bank-account"
                  type="text"
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  placeholder="110-123-456789"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </section>

          {/* 정산 담당자 정보 */}
          <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">정산 담당자 정보</h3>
            <div className="space-y-3">
              <div>
                <label htmlFor="settlement-contact-name" className="block text-sm font-medium text-gray-700 mb-1">
                  정산 담당자명
                </label>
                <input
                  id="settlement-contact-name"
                  type="text"
                  value={settlementContactName}
                  onChange={(e) => setSettlementContactName(e.target.value)}
                  placeholder="홍길동"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label htmlFor="settlement-contact-phone" className="block text-sm font-medium text-gray-700 mb-1">
                  정산 담당자 전화번호
                </label>
                <input
                  id="settlement-contact-phone"
                  type="text"
                  value={settlementContactPhone}
                  onChange={(e) => setSettlementContactPhone(e.target.value)}
                  placeholder="010-1234-5678"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label htmlFor="settlement-contact-email" className="block text-sm font-medium text-gray-700 mb-1">
                  정산 담당자 이메일
                </label>
                <input
                  id="settlement-contact-email"
                  type="email"
                  value={settlementContactEmail}
                  onChange={(e) => setSettlementContactEmail(e.target.value)}
                  placeholder="settlement@example.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </section>

          {/* 계약 담당자 정보 */}
          <section>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">계약 담당자 정보</h3>
            <div className="space-y-3">
              <div>
                <label htmlFor="contract-contact-name" className="block text-sm font-medium text-gray-700 mb-1">
                  계약 담당자명
                </label>
                <input
                  id="contract-contact-name"
                  type="text"
                  value={contractContactName}
                  onChange={(e) => setContractContactName(e.target.value)}
                  placeholder="김철수"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label htmlFor="contract-contact-phone" className="block text-sm font-medium text-gray-700 mb-1">
                  계약 담당자 전화번호
                </label>
                <input
                  id="contract-contact-phone"
                  type="text"
                  value={contractContactPhone}
                  onChange={(e) => setContractContactPhone(e.target.value)}
                  placeholder="010-2345-6789"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label htmlFor="contract-contact-email" className="block text-sm font-medium text-gray-700 mb-1">
                  계약 담당자 이메일
                </label>
                <input
                  id="contract-contact-email"
                  type="email"
                  value={contractContactEmail}
                  onChange={(e) => setContractContactEmail(e.target.value)}
                  placeholder="contract@example.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </section>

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
              {submitting ? (isEditMode ? '수정 중...' : '등록 중...') : isEditMode ? '수정' : '등록'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PublisherRegisterModal;
