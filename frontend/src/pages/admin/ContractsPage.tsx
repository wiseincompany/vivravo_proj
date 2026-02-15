import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Upload, Download, Edit2, FileSignature, BookOpen, Building2, User, Trash2, MoreVertical, Check, AlertCircle, Clock, X, List, History, Mail, Bell, ChevronDown, ChevronRight } from 'lucide-react';
import Pagination from '@/components/ui/Pagination';
import AuthorRegisterModal from '@/components/admin/AuthorRegisterModal';
import PublisherRegisterModal from '@/components/admin/PublisherRegisterModal';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  getWorks,
  getPublishers,
  getAuthors,
  updateAuthorStatus,
  updatePublisherStatus,
  bulkUploadWorks,
  bulkUploadPreview,
  downloadWorkTemplate,
  deletePublisher,
  deleteWork,
  getNotificationPrefs,
  updateNotificationPref,
  getNotificationTemplates,
  updateNotificationTemplate,
  getNotificationLogs,
  type WorkListItem,
  type ContractInfo,
  type Publisher,
  type AuthorOption,
  type BulkUploadPreviewResponse,
  type ContractNotificationPrefItem,
  type NotificationTemplatesResponse,
  type ContractNotificationLogItem,
} from '@/services/contractsApi';
import { clsx } from 'clsx';

type TabId = 'contract' | 'work' | 'publisher' | 'author';
type ContractSubTabId = 'status' | 'alerts';

const FORMAT_LABELS: Record<string, string> = {
  web_novel: '웹소설',
  audiobook: '오디오북',
  webtoon: '웹툰',
  ebook: '전자도서',
  paperback: '출판도서',
  other: '기타',
};

const STATUS_LABELS: Record<string, string> = {
  active: '진행중',
  ended: '종료',
};

const CONTRACT_TYPE_LABELS: Record<string, string> = {
  exclusive: '단독',
  paid: '유료',
  free: '무료',
};

/** 90일 전 알림 이메일 템플릿 기본 본문 (백엔드와 동일). 치환자: {contract_title}, {contract_exp_date} */
const DEFAULT_TEMPLATE_90_BODY = `안녕하세요,

{contract_title} 계약이 90일 후 종료될 예정입니다.

계약 정보:
- 계약명: {contract_title}
- 종료일: {contract_exp_date}
- 남은 기간: 약 90일

계약 연장 또는 변경이 필요하신 경우, 미리 연락 주시기 바랍니다.

감사합니다.`;

/** 30일 전 알림 이메일 템플릿 기본 본문 (백엔드와 동일). 치환자: {contract_title}, {contract_exp_date} */
const DEFAULT_TEMPLATE_30_BODY = `안녕하세요,

{contract_title} 계약이 30일 후 종료될 예정입니다.

계약 정보:
- 계약명: {contract_title}
- 종료일: {contract_exp_date}
- 남은 기간: 약 30일

긴급한 사항이므로 빠른 조치를 부탁드립니다.

감사합니다.`;

interface EmailTemplateEditModalProps {
  type: 'template90' | 'template30';
  template: { subject: string; body: string };
  onClose: () => void;
  onSave: (subject: string, body: string) => void;
}

const EmailTemplateEditModal = ({ type, template, onClose, onSave }: EmailTemplateEditModalProps) => {
  const [subject, setSubject] = useState(template.subject);
  const [body, setBody] = useState(template.body);

  useEffect(() => {
    setSubject(template.subject);
    setBody(template.body);
  }, [template, type]);

  const handleSave = () => {
    onSave(subject, body);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-modal-title"
      >
        <div className="p-6 border-b border-gray-200">
          <h3 id="template-modal-title" className="text-lg font-semibold text-gray-900">
            {type === 'template90' ? '90일 전' : '30일 전'} 알림 템플릿 수정
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">제목</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="[계약 상기] {contract_title} 계약 종료 안내"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">본문</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
              placeholder={type === 'template90' ? DEFAULT_TEMPLATE_90_BODY : DEFAULT_TEMPLATE_30_BODY}
            />
            <p className="mt-1 text-xs text-gray-500">
              사용 가능한 치환자: {'{contract_title}'} (계약명), {'{contract_exp_date}'} (계약 종료일)
            </p>
          </div>
        </div>
        <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn btn-outline">
            취소
          </button>
          <button type="button" onClick={handleSave} className="btn btn-primary">
            저장
          </button>
        </div>
      </div>
    </div>
  );
};

const ContractsPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>('contract');
  const [contractSubTab, setContractSubTab] = useState<ContractSubTabId>('status');
  const [contractSearchQuery, setContractSearchQuery] = useState('');
  const [editingTemplateType, setEditingTemplateType] = useState<'template90' | 'template30' | null>(null);
  const [template90Open, setTemplate90Open] = useState(false);
  const [template30Open, setTemplate30Open] = useState(false);

  // Works/Contract data
  const [works, setWorks] = useState<WorkListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [workPage, setWorkPage] = useState(1);
  const [workTotal, setWorkTotal] = useState(0);
  const WORK_PAGE_SIZE = 20;
  const [showExcelUpload, setShowExcelUpload] = useState(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelPreview, setExcelPreview] = useState<BulkUploadPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    created_count: number;
    error_count: number;
    errors: string[];
  } | null>(null);

  // Publishers data
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [publishersLoading, setPublishersLoading] = useState(false);
  const [publisherSearch, setPublisherSearch] = useState('');
  const [publisherPage, setPublisherPage] = useState(1);
  const [publisherTotal, setPublisherTotal] = useState(0);
  const PUBLISHER_PAGE_SIZE = 20;

  // Authors data
  const [authors, setAuthors] = useState<AuthorOption[]>([]);
  const [authorsLoading, setAuthorsLoading] = useState(false);
  const [authorSearch, setAuthorSearch] = useState('');
  const [authorPage, setAuthorPage] = useState(1);
  const [authorTotal, setAuthorTotal] = useState(0);
  const AUTHOR_PAGE_SIZE = 20;
  const [showAuthorModal, setShowAuthorModal] = useState(false);
  const [showPublisherModal, setShowPublisherModal] = useState(false);
  const [editingPublisher, setEditingPublisher] = useState<Publisher | null>(null);
  const [openPublisherMenuId, setOpenPublisherMenuId] = useState<number | null>(null);
  const [updatingAuthorId, setUpdatingAuthorId] = useState<number | null>(null);
  const [updatingPublisherId, setUpdatingPublisherId] = useState<number | null>(null);
  const publisherMenuRef = useRef<HTMLDivElement>(null);

  const [notificationPrefsMap, setNotificationPrefsMap] = useState<Record<number, ContractNotificationPrefItem>>({});
  const [emailTemplates, setEmailTemplates] = useState<NotificationTemplatesResponse | null>(null);
  const [notificationLogs, setNotificationLogs] = useState<ContractNotificationLogItem[]>([]);
  const [notificationLogsTotal, setNotificationLogsTotal] = useState(0);
  const [notificationLogsPage, setNotificationLogsPage] = useState(1);
  const NOTIFICATION_LOGS_PAGE_SIZE = 20;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (publisherMenuRef.current && !publisherMenuRef.current.contains(e.target as Node)) {
        setOpenPublisherMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchWorks = async (page = workPage) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getWorks({
        search: searchQuery.trim() || undefined,
        status_filter: statusFilter !== 'all' ? statusFilter : undefined,
        skip: (page - 1) * WORK_PAGE_SIZE,
        limit: WORK_PAGE_SIZE,
      });
      setWorks(data.items);
      setWorkTotal(data.total);
      setWorkPage(page);
      if (data.items.length > 0 && activeTab === 'contract') {
        try {
          const prefList = await getNotificationPrefs(data.items.map((w) => w.id));
          const map: Record<number, ContractNotificationPrefItem> = {};
          prefList.forEach((p) => { map[p.work_id] = p; });
          setNotificationPrefsMap((prev) => ({ ...prev, ...map }));
        } catch {
          // 알림 설정만 실패해도 계약 목록은 표시 (prefs는 기본값으로 표시)
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmailTemplates = async () => {
    try {
      const data = await getNotificationTemplates();
      setEmailTemplates(data);
    } catch {
      // ignore
    }
  };

  const fetchNotificationLogs = async (page = 1) => {
    try {
      const data = await getNotificationLogs({
        page,
        page_size: NOTIFICATION_LOGS_PAGE_SIZE,
      });
      setNotificationLogs(data.items);
      setNotificationLogsTotal(data.total);
      setNotificationLogsPage(page);
    } catch {
      setNotificationLogs([]);
      setNotificationLogsTotal(0);
    }
  };

  const fetchPublishers = async (page = publisherPage) => {
    try {
      setPublishersLoading(true);
      const data = await getPublishers({
        search: publisherSearch.trim() || undefined,
        skip: (page - 1) * PUBLISHER_PAGE_SIZE,
        limit: PUBLISHER_PAGE_SIZE,
      });
      setPublishers(data.items);
      setPublisherTotal(data.total);
      setPublisherPage(page);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setPublishersLoading(false);
    }
  };

  const fetchAuthors = async (page = authorPage) => {
    try {
      setAuthorsLoading(true);
      const data = await getAuthors({
        search: authorSearch.trim() || undefined,
        skip: (page - 1) * AUTHOR_PAGE_SIZE,
        limit: AUTHOR_PAGE_SIZE,
      });
      setAuthors(data.items);
      setAuthorTotal(data.total);
      setAuthorPage(page);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setAuthorsLoading(false);
    }
  };

  const handleAuthorStatusChange = async (authorId: number, currentActive: boolean) => {
    if (!confirm(`작가를 ${currentActive ? '비활성' : '활성'}으로 변경하시겠습니까?`)) return;
    try {
      setUpdatingAuthorId(authorId);
      await updateAuthorStatus(authorId, !currentActive);
      await fetchAuthors();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '상태 변경에 실패했습니다.');
    } finally {
      setUpdatingAuthorId(null);
    }
  };

  useEffect(() => {
    if (activeTab === 'contract' || activeTab === 'work') {
      setWorkPage(1);
      fetchWorks(1);
    }
  }, [activeTab, statusFilter]);

  useEffect(() => {
    if (activeTab === 'publisher') {
      setPublisherPage(1);
      fetchPublishers(1);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'author') {
      setAuthorPage(1);
      fetchAuthors(1);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'contract' && contractSubTab === 'alerts') {
      fetchEmailTemplates();
      fetchNotificationLogs(1);
    }
  }, [activeTab, contractSubTab]);

  const handleSearch = () => {
    setWorkPage(1);
    fetchWorks(1);
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await downloadWorkTemplate();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'work_upload_template.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '템플릿 다운로드에 실패했습니다.');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setExcelFile(file);
    setExcelPreview(null);
    setUploadResult(null);
    if (!file) return;
    try {
      setPreviewLoading(true);
      const preview = await bulkUploadPreview(file);
      setExcelPreview(preview);
    } catch (err: unknown) {
      console.error('Preview failed:', err);
      setExcelPreview({
        message: err instanceof Error ? err.message : '파싱 실패',
        tables: {},
        total_rows: 0,
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleExcelUpload = async () => {
    if (!excelFile) {
      alert('엑셀 파일을 선택해주세요.');
      return;
    }
    try {
      setUploading(true);
      setUploadResult(null);
      const result = await bulkUploadWorks(excelFile);
      setUploadResult(result);
      if (result.created_count > 0) {
        setWorkPage(1);
        await fetchWorks(1);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '엑셀 업로드에 실패했습니다.');
    } finally {
      setUploading(false);
    }
  };

  const renderContractSummary = (contract?: ContractInfo) => {
    if (!contract) return '-';
    const parts: string[] = [];
    if (contract.base_years != null) {
      parts.push(`기존 ${contract.base_years}년`);
    }
    if (contract.extension_years != null && contract.extension_years > 0) {
      parts.push(`+ 추가 ${contract.extension_years}년`);
    }
    return parts.length > 0 ? parts.join(' ') : '-';
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'ended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getDaysRemaining = (endDateStr: string): number => {
    const end = new Date(endDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getContractDisplayStatus = (row: WorkListItem): 'active' | 'warning' | 'ended' => {
    const c = row.contract;
    if (!c) return 'active';
    if (c.status === 'ended') return 'ended';
    const days = getDaysRemaining(c.end_date);
    return days <= 30 ? 'warning' : 'active';
  };

  const getContractStatusLabel = (row: WorkListItem): string => {
    const s = getContractDisplayStatus(row);
    if (s === 'ended') return '종료';
    if (s === 'warning') return '주의';
    return '활성';
  };

  const contractWorks = works.filter((w) => w.contract);
  const filteredContractWorks = contractWorks.filter((w) => {
    if (!contractSearchQuery.trim()) return true;
    const q = contractSearchQuery.trim().toLowerCase();
    if (w.title_ko.toLowerCase().includes(q)) return true;
    if (w.contract?.end_date?.includes(q)) return true;
    if (w.contract?.start_date?.includes(q)) return true;
    return false;
  });

  const contractSummary = {
    total: contractWorks.length,
    active: contractWorks.filter((w) => getContractDisplayStatus(w) === 'active').length,
    warning: contractWorks.filter((w) => getContractDisplayStatus(w) === 'warning').length,
    ended: contractWorks.filter((w) => getContractDisplayStatus(w) === 'ended').length,
  };

  const warningContracts31to90 = contractWorks.filter((w) => {
    if (!w.contract || w.contract.status === 'ended') return false;
    const days = getDaysRemaining(w.contract.end_date);
    return days >= 31 && days <= 90;
  });

  const formatSentAt = (iso: string) => {
    try {
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('ko-KR');
    } catch {
      return iso;
    }
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'contract', label: '계약', icon: <FileSignature className="w-4 h-4" /> },
    { id: 'work', label: '작품', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'publisher', label: '출판사', icon: <Building2 className="w-4 h-4" /> },
    { id: 'author', label: '작가', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <AdminLayout
      pageTitle="계약관리"
      pageDescription="계약, 작품, 출판사, 작가를 조회하고 관리합니다."
    >
      <div className="space-y-6 flex flex-col">
        {/* 탭 네비게이션 */}
        <div className="border-b border-gray-200 flex items-center justify-between">
          <nav className="flex gap-1" aria-label="탭">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                  activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                )}
                aria-selected={activeTab === tab.id}
                aria-label={`${tab.label} 탭`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
          {activeTab === 'work' && (
            <div className="flex gap-2 pb-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors whitespace-nowrap text-sm"
              >
                <Download className="w-4 h-4 shrink-0" />
                엑셀 템플릿
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExcelUpload(true);
                  setExcelFile(null);
                  setExcelPreview(null);
                  setUploadResult(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 font-medium hover:bg-gray-50 transition-colors whitespace-nowrap text-sm"
              >
                <Upload className="w-4 h-4 shrink-0" />
                엑셀 업로드
              </button>
            </div>
          )}
        </div>

        {/* 계약 탭 - 계약현황 UI */}
        {activeTab === 'contract' && (
          <>
            {/* 계약 탭 - 알림 관련 DB 테이블 연동
             * contract_notification_prefs (ContractNotificationPref): 계약현황 > 계약 목록의 30일/90일 알림 토글·이메일, 알림 모달
             * contract_email_templates (ContractEmailTemplate): 알림 > 이메일 템플릿 설정 (90일/30일), 수정 모달
             * contract_notification_logs (ContractNotificationLog): 알림 > 알림 발송 이력 테이블
             */}
            {/* 계약현황 / 알림 서브탭 */}
            <div className="flex gap-2 border-b border-gray-200 pb-2">
              <button
                type="button"
                onClick={() => setContractSubTab('status')}
                className={clsx(
                  'flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-colors',
                  contractSubTab === 'status'
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-500 hover:text-gray-700'
                )}
              >
                <Check className="w-4 h-4" />
                계약현황
              </button>
              <button
                type="button"
                onClick={() => setContractSubTab('alerts')}
                className={clsx(
                  'flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-medium transition-colors relative',
                  contractSubTab === 'alerts'
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-500 hover:text-gray-700'
                )}
              >
                <AlertCircle className="w-4 h-4" />
                알림
                {(contractSummary.warning + warningContracts31to90.length) > 0 && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full">
                    {contractSummary.warning + warningContracts31to90.length}
                  </span>
                )}
              </button>
            </div>

            {contractSubTab === 'status' && (
              <>
                {/* 계약 조회 및 검색 */}
                <div className="bg-white rounded-lg shadow border border-gray-200 p-6">
                  <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Search className="w-5 h-5 text-gray-600" aria-hidden />
                    계약 조회 및 검색
                  </h3>
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        placeholder="계약명이나 종료일(YYYY-MM-DD)로 검색..."
                        value={contractSearchQuery}
                        onChange={(e) => setContractSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setContractSearchQuery('');
                        setWorkPage(1);
                        fetchWorks(1);
                      }}
                      className="btn btn-outline shrink-0"
                    >
                      초기화
                    </button>
                  </div>

                  {/* 요약 카드 */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                      <p className="text-sm text-gray-600 mb-1">전체 계약</p>
                      <p className="text-2xl font-bold text-gray-900">{contractSummary.total}</p>
                    </div>
                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                      <p className="text-sm text-gray-600 mb-1">활성 계약</p>
                      <p className="text-2xl font-bold text-green-600">{contractSummary.active}</p>
                    </div>
                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                      <p className="text-sm text-gray-600 mb-1">곧 종료</p>
                      <p className="text-2xl font-bold text-red-600">{contractSummary.warning}</p>
                    </div>
                    <div className="bg-white rounded-lg border border-gray-200 p-4">
                      <p className="text-sm text-gray-600 mb-1">종료된 계약</p>
                      <p className="text-2xl font-bold text-gray-900">{contractSummary.ended}</p>
                    </div>
                  </div>
                </div>

                {/* 계약 목록 */}
                <div className="bg-white rounded-lg shadow border border-gray-200">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                      <List className="w-5 h-5 text-gray-600" aria-hidden />
                      계약 목록
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    {loading ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                        <span className="ml-3 text-gray-600">로딩 중...</span>
                      </div>
                    ) : error ? (
                      <div className="flex flex-col items-center justify-center py-12 px-4">
                        <p className="text-red-600 text-center mb-4">{error}</p>
                        <button
                          type="button"
                          onClick={() => fetchWorks(1)}
                          className="px-4 py-2 rounded-lg font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                        >
                          다시 불러오기
                        </button>
                      </div>
                    ) : filteredContractWorks.length === 0 ? (
                      <p className="text-center py-12 text-gray-500">등록된 계약이 없습니다.</p>
                    ) : (
                      <table className="min-w-full border-collapse">
                        <thead>
                          <tr className="bg-gray-50 border-b">
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약명</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약 시작일</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약 종료일</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">남은 일 수</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">상태</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">30일 알림</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">90일 알림</th>
                            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">알림 이메일</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredContractWorks.map((row) => {
                            const c = row.contract!;
                            const daysLeft = getDaysRemaining(c.end_date);
                            const displayStatus = getContractDisplayStatus(row);
                            const isEnded = displayStatus === 'ended';
                            const prefs = notificationPrefsMap[row.id] ?? {
                              work_id: row.id,
                              notify_30: false,
                              notify_90: false,
                              email: null,
                              updated_at: '',
                            };
                            return (
                              <tr key={row.id} className="border-b hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm text-gray-900 font-medium">{row.title_ko}</td>
                                <td className="px-4 py-3 text-sm text-gray-600">{c.start_date}</td>
                                <td className="px-4 py-3 text-sm text-gray-600">{c.end_date}</td>
                                <td className="px-4 py-3 text-sm">
                                  <span
                                    className={clsx(
                                      'font-medium',
                                      daysLeft > 90 && 'text-green-600',
                                      daysLeft <= 90 && daysLeft > 30 && 'text-gray-700',
                                      daysLeft <= 30 && daysLeft > 0 && 'text-orange-600',
                                      daysLeft <= 0 && 'text-gray-500'
                                    )}
                                  >
                                    {daysLeft > 0 ? `${daysLeft}일` : '0일'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <span
                                    className={clsx(
                                      'px-2 py-1 rounded text-xs font-medium',
                                      displayStatus === 'active' && 'bg-green-100 text-green-800',
                                      displayStatus === 'warning' && 'bg-orange-100 text-orange-800',
                                      displayStatus === 'ended' && 'bg-gray-100 text-gray-800'
                                    )}
                                  >
                                    {getContractStatusLabel(row)}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={prefs.notify_30}
                                    disabled={isEnded}
                                    onClick={async () => {
                                      if (isEnded) return;
                                      try {
                                        const updated = await updateNotificationPref(row.id, {
                                          notify_30: !prefs.notify_30,
                                        });
                                        setNotificationPrefsMap((prev) => ({ ...prev, [row.id]: updated }));
                                      } catch {
                                        // ignore
                                      }
                                    }}
                                    className={clsx(
                                      'relative inline-flex h-6 w-10 shrink-0 cursor-pointer rounded-full border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                                      isEnded && 'opacity-50 cursor-not-allowed',
                                      prefs.notify_30 ? 'border-primary bg-primary' : 'border-gray-300 bg-gray-200'
                                    )}
                                  >
                                    <span
                                      className={clsx(
                                        'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition',
                                        prefs.notify_30 ? 'translate-x-4' : 'translate-x-0.5'
                                      )}
                                    />
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={prefs.notify_90}
                                    disabled={isEnded}
                                    onClick={async () => {
                                      if (isEnded) return;
                                      try {
                                        const updated = await updateNotificationPref(row.id, {
                                          notify_90: !prefs.notify_90,
                                        });
                                        setNotificationPrefsMap((prev) => ({ ...prev, [row.id]: updated }));
                                      } catch {
                                        // ignore
                                      }
                                    }}
                                    className={clsx(
                                      'relative inline-flex h-6 w-10 shrink-0 cursor-pointer rounded-full border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                                      isEnded && 'opacity-50 cursor-not-allowed',
                                      prefs.notify_90 ? 'border-primary bg-primary' : 'border-gray-300 bg-gray-200'
                                    )}
                                  >
                                    <span
                                      className={clsx(
                                        'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition',
                                        prefs.notify_90 ? 'translate-x-4' : 'translate-x-0.5'
                                      )}
                                    />
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-sm">
                                  <input
                                    type="email"
                                    value={prefs.email ?? ''}
                                    onChange={(e) => {
                                      const v = e.target.value;
                                      setNotificationPrefsMap((prev) => ({
                                        ...prev,
                                        [row.id]: {
                                          ...(prev[row.id] ?? {
                                            work_id: row.id,
                                            notify_30: false,
                                            notify_90: false,
                                            email: null,
                                            updated_at: '',
                                          }),
                                          email: v || null,
                                        },
                                      }));
                                      updateNotificationPref(row.id, { email: v || null }).then((updated) =>
                                        setNotificationPrefsMap((prev) => ({ ...prev, [row.id]: updated }))
                                      ).catch(() => {});
                                    }}
                                    disabled={isEnded}
                                    placeholder="이메일"
                                    className={clsx(
                                      'px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary w-40',
                                      isEnded && 'opacity-50 cursor-not-allowed bg-gray-100'
                                    )}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                  {filteredContractWorks.length > 0 && (
                    <div className="px-4 py-3 border-t border-gray-200 text-sm text-gray-600">
                      1 - {filteredContractWorks.length} / 총 {filteredContractWorks.length}개
                    </div>
                  )}
                </div>
              </>
            )}

            {contractSubTab === 'alerts' && (
              <div className="space-y-6">
                {/* 상단 경고 섹션 - 31~90일 이내 종료 */}
                {warningContracts31to90.length > 0 &&
                  warningContracts31to90.map((row) => {
                    const c = row.contract!;
                    const daysLeft = getDaysRemaining(c.end_date);
                    const prefs = notificationPrefsMap[row.id] ?? {
                      work_id: row.id,
                      notify_30: false,
                      notify_90: false,
                      email: null,
                      updated_at: '',
                    };
                    return (
                      <div
                        key={row.id}
                        className="relative rounded-lg border border-amber-300 bg-amber-50 p-6"
                      >
                        <span className="absolute right-4 top-4 rounded px-2 py-1 text-xs font-medium bg-amber-200 text-amber-900">
                          주의
                        </span>
                        <div className="flex items-center gap-2 mb-4">
                          <Clock className="w-5 h-5 text-amber-600" />
                          <h3 className="text-base font-semibold text-amber-900">
                            주의 - 31~90일 이내 종료
                          </h3>
                        </div>
                        <p className="text-gray-900 font-medium mb-1">{row.title_ko}</p>
                        <p className="text-sm text-gray-600 mb-2">계약 종료일: {c.end_date}</p>
                        <p className="flex items-center gap-2 text-sm text-amber-800 mb-4">
                          <Clock className="w-4 h-4" />
                          {daysLeft}일 남음
                        </p>
                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-700">
                            90일 전 알림 메일
                          </label>
                          <div className="flex items-center gap-3">
                            <input
                              type="email"
                              value={prefs.email ?? ''}
                              onChange={(e) => {
                                const v = e.target.value;
                                setNotificationPrefsMap((prev) => ({
                                  ...prev,
                                  [row.id]: {
                                    ...(prev[row.id] ?? {
                                      work_id: row.id,
                                      notify_30: false,
                                      notify_90: false,
                                      email: null,
                                      updated_at: '',
                                    }),
                                    email: v || null,
                                  },
                                }));
                                updateNotificationPref(row.id, { email: v || null }).then((updated) =>
                                  setNotificationPrefsMap((prev) => ({ ...prev, [row.id]: updated }))
                                ).catch(() => {});
                              }}
                              placeholder="이메일 입력"
                              className="flex-1 max-w-xs px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            <button
                              type="button"
                              role="switch"
                              aria-checked={prefs.notify_90}
                              onClick={async () => {
                                try {
                                  const updated = await updateNotificationPref(row.id, {
                                    notify_90: !prefs.notify_90,
                                  });
                                  setNotificationPrefsMap((prev) => ({ ...prev, [row.id]: updated }));
                                } catch {
                                  // ignore
                                }
                              }}
                              className={clsx(
                                'relative inline-flex h-6 w-10 shrink-0 cursor-pointer rounded-full border-2 transition-colors',
                                prefs.notify_90 ? 'border-primary bg-primary' : 'border-gray-300 bg-gray-200'
                              )}
                            >
                              <span
                                className={clsx(
                                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition',
                                  prefs.notify_90 ? 'translate-x-4' : 'translate-x-0.5'
                                )}
                              />
                            </button>
                          </div>
                          {(prefs.email ?? '') && (
                            <p className="flex items-center gap-2 text-sm text-green-600">
                              <Check className="w-4 h-4" />
                              {(prefs.email ?? '')}로 알림 발송됩니다
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                {/* 30일 이내 종료 경고 */}
                {contractWorks
                  .filter((w) => getContractDisplayStatus(w) === 'warning')
                  .map((row) => {
                    const c = row.contract!;
                    const daysLeft = getDaysRemaining(c.end_date);
                    const prefs = notificationPrefsMap[row.id] ?? {
                      work_id: row.id,
                      notify_30: false,
                      notify_90: false,
                      email: null,
                      updated_at: '',
                    };
                    return (
                      <div
                        key={row.id}
                        className="relative rounded-lg border border-red-300 bg-red-50 p-6"
                      >
                        <span className="absolute right-4 top-4 rounded px-2 py-1 text-xs font-medium bg-red-200 text-red-900">
                          긴급
                        </span>
                        <div className="flex items-center gap-2 mb-4">
                          <Clock className="w-5 h-5 text-red-600" />
                          <h3 className="text-base font-semibold text-red-900">
                            긴급 - 30일 이내 종료
                          </h3>
                        </div>
                        <p className="text-gray-900 font-medium mb-1">{row.title_ko}</p>
                        <p className="text-sm text-gray-600 mb-2">계약 종료일: {c.end_date}</p>
                        <p className="flex items-center gap-2 text-sm text-red-800 mb-4">
                          <Clock className="w-4 h-4" />
                          {daysLeft}일 남음
                        </p>
                        <div className="space-y-2">
                          <label className="block text-sm font-medium text-gray-700">
                            30일 전 알림 메일
                          </label>
                          <div className="flex items-center gap-3">
                            <input
                              type="email"
                              value={prefs.email ?? ''}
                              onChange={(e) => {
                                const v = e.target.value;
                                setNotificationPrefsMap((prev) => ({
                                  ...prev,
                                  [row.id]: {
                                    ...(prev[row.id] ?? {
                                      work_id: row.id,
                                      notify_30: false,
                                      notify_90: false,
                                      email: null,
                                      updated_at: '',
                                    }),
                                    email: v || null,
                                  },
                                }));
                                updateNotificationPref(row.id, { email: v || null }).then((updated) =>
                                  setNotificationPrefsMap((prev) => ({ ...prev, [row.id]: updated }))
                                ).catch(() => {});
                              }}
                              placeholder="이메일 입력"
                              className="flex-1 max-w-xs px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            <button
                              type="button"
                              role="switch"
                              aria-checked={prefs.notify_30}
                              onClick={async () => {
                                try {
                                  const updated = await updateNotificationPref(row.id, {
                                    notify_30: !prefs.notify_30,
                                  });
                                  setNotificationPrefsMap((prev) => ({ ...prev, [row.id]: updated }));
                                } catch {
                                  // ignore
                                }
                              }}
                              className={clsx(
                                'relative inline-flex h-6 w-10 shrink-0 cursor-pointer rounded-full border-2 transition-colors',
                                prefs.notify_30 ? 'border-primary bg-primary' : 'border-gray-300 bg-gray-200'
                              )}
                            >
                              <span
                                className={clsx(
                                  'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition',
                                  prefs.notify_30 ? 'translate-x-4' : 'translate-x-0.5'
                                )}
                              />
                            </button>
                          </div>
                          {prefs.email && (
                            <p className="flex items-center gap-2 text-sm text-green-600">
                              <Check className="w-4 h-4" />
                              {prefs.email}로 알림 발송됩니다
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                {warningContracts31to90.length === 0 &&
                  contractWorks.filter((w) => getContractDisplayStatus(w) === 'warning').length === 0 && (
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center text-gray-500">
                      현재 경고할 계약이 없습니다.
                    </div>
                  )}

                {/* 알림 발송 이력 */}
                <div className="bg-white rounded-lg shadow border border-gray-200">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                      <History className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                      알림 발송 이력
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">최근 알림 발송 현황</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약명</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">수신자 이메일</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">발송일시</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">알림 유형</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">내용 미리보기</th>
                        </tr>
                      </thead>
                      <tbody>
                        {notificationLogs.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                              발송 이력이 없습니다.
                            </td>
                          </tr>
                        ) : (
                          notificationLogs.map((h) => (
                            <tr key={h.id} className="border-b hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm text-gray-900">{h.work_title ?? '-'}</td>
                              <td className="px-4 py-3 text-sm text-gray-600">{h.recipient_email}</td>
                              <td className="px-4 py-3 text-sm text-gray-600">{formatSentAt(h.sent_at)}</td>
                              <td className="px-4 py-3 text-sm">
                                <span
                                  className={clsx(
                                    'px-2 py-1 rounded text-xs font-medium',
                                    h.template_type === '30'
                                      ? 'bg-red-100 text-red-800'
                                      : 'bg-gray-100 text-gray-800'
                                  )}
                                >
                                  {h.template_type === '30' ? '30일 전' : '90일 전'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">-</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {notificationLogsTotal > 0 && (
                    <div className="px-4 py-3 border-t border-gray-200 flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        총 {notificationLogsTotal}건
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={notificationLogsPage <= 1}
                          onClick={() => fetchNotificationLogs(notificationLogsPage - 1)}
                          className="text-sm text-primary disabled:opacity-50"
                        >
                          이전
                        </button>
                        <span className="text-sm text-gray-600">
                          {notificationLogsPage} / {Math.max(1, Math.ceil(notificationLogsTotal / NOTIFICATION_LOGS_PAGE_SIZE))}
                        </span>
                        <button
                          type="button"
                          disabled={notificationLogsPage >= Math.ceil(notificationLogsTotal / NOTIFICATION_LOGS_PAGE_SIZE)}
                          onClick={() => fetchNotificationLogs(notificationLogsPage + 1)}
                          className="text-sm text-primary disabled:opacity-50"
                        >
                          다음
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 이메일 템플릿 설정 */}
                <div className="space-y-6">
                  <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                    <Mail className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                    이메일 템플릿 설정
                  </h3>

                  {/* 90일 전 알림 템플릿 */}
                  <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setTemplate90Open((prev) => !prev)}
                      className="w-full flex items-center justify-between gap-2 p-4 text-left hover:bg-gray-50 transition-colors"
                      aria-expanded={template90Open}
                      aria-controls="template90-content"
                      id="template90-heading"
                    >
                      <span className="flex items-center gap-2">
                        {template90Open ? (
                          <ChevronDown className="w-5 h-5 text-gray-500 shrink-0" aria-hidden />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-500 shrink-0" aria-hidden />
                        )}
                        <Bell className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                        <h4 className="text-sm font-semibold text-gray-900">90일 전 알림 템플릿</h4>
                      </span>
                      <span onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setEditingTemplateType('template90')}
                          className="shrink-0 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                        >
                          수정
                        </button>
                      </span>
                    </button>
                    <div
                      id="template90-content"
                      role="region"
                      aria-labelledby="template90-heading"
                      className={template90Open ? 'border-t border-gray-200 p-6' : 'hidden'}
                    >
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-medium text-gray-600 mb-1">제목</p>
                          <p className="text-sm text-gray-700 bg-gray-50 px-3 py-2 rounded border border-gray-200">
                            {(emailTemplates?.template90?.subject ?? '[계약 상기] {contract_title} 계약 종료 안내')}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600 mb-1">본문</p>
                          <pre className="text-sm text-gray-700 bg-gray-50 px-3 py-2 rounded border border-gray-200 whitespace-pre-wrap font-sans">
                            {(emailTemplates?.template90?.body?.trim() || DEFAULT_TEMPLATE_90_BODY)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 30일 전 알림 템플릿 */}
                  <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setTemplate30Open((prev) => !prev)}
                      className="w-full flex items-center justify-between gap-2 p-4 text-left hover:bg-gray-50 transition-colors"
                      aria-expanded={template30Open}
                      aria-controls="template30-content"
                      id="template30-heading"
                    >
                      <span className="flex items-center gap-2">
                        {template30Open ? (
                          <ChevronDown className="w-5 h-5 text-gray-500 shrink-0" aria-hidden />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-500 shrink-0" aria-hidden />
                        )}
                        <Bell className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                        <h4 className="text-sm font-semibold text-gray-900">30일 전 알림 템플릿</h4>
                      </span>
                      <span onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setEditingTemplateType('template30')}
                          className="shrink-0 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                        >
                          수정
                        </button>
                      </span>
                    </button>
                    <div
                      id="template30-content"
                      role="region"
                      aria-labelledby="template30-heading"
                      className={template30Open ? 'border-t border-gray-200 p-6' : 'hidden'}
                    >
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm font-medium text-gray-600 mb-1">제목</p>
                          <p className="text-sm text-gray-700 bg-gray-50 px-3 py-2 rounded border border-gray-200">
                            {(emailTemplates?.template30?.subject ?? '[긴급] {contract_title} 계약 종료 30일 전 알림')}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600 mb-1">본문</p>
                          <pre className="text-sm text-gray-700 bg-gray-50 px-3 py-2 rounded border border-gray-200 whitespace-pre-wrap font-sans">
                            {(emailTemplates?.template30?.body?.trim() || DEFAULT_TEMPLATE_30_BODY)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 템플릿 수정 모달 */}
                {editingTemplateType && (
                  <EmailTemplateEditModal
                    type={editingTemplateType}
                    template={
                      editingTemplateType
                        ? {
                            subject: emailTemplates?.[editingTemplateType]?.subject?.trim() ||
                              (editingTemplateType === 'template90' ? '[계약 상기] {contract_title} 계약 종료 안내' : '[긴급] {contract_title} 계약 종료 30일 전 알림'),
                            body: emailTemplates?.[editingTemplateType]?.body?.trim() ||
                              (editingTemplateType === 'template90' ? DEFAULT_TEMPLATE_90_BODY : DEFAULT_TEMPLATE_30_BODY),
                          }
                        : { subject: '', body: '' }
                    }
                    onClose={() => setEditingTemplateType(null)}
                    onSave={async (subject, body) => {
                      if (!editingTemplateType) return;
                      try {
                        await updateNotificationTemplate(
                          editingTemplateType === 'template90' ? '90' : '30',
                          { subject, body }
                        );
                        await fetchEmailTemplates();
                        setEditingTemplateType(null);
                      } catch {
                        // ignore
                      }
                    }}
                  />
                )}
              </div>
            )}
          </>
        )}

        {/* 작품 탭 */}
        {activeTab === 'work' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="작품명, 출판사, CP사 검색..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="all">전체</option>
                  <option value="active">진행중</option>
                  <option value="ended">종료</option>
                </select>
                <button type="button" onClick={handleSearch} className="btn btn-primary inline-flex items-center gap-2">
                  <Search className="w-4 h-4 shrink-0" />
                  검색
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/contracts/works/new')}
                  className="btn btn-primary inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>작품 등록</span>
                </button>
              </div>
            </div>

            {showExcelUpload && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                onClick={() => {
                  setShowExcelUpload(false);
                  setExcelFile(null);
                  setExcelPreview(null);
                  setUploadResult(null);
                }}
                role="presentation"
              >
                <div
                  className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col"
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="excel-upload-modal-title"
                >
                  <div className="flex items-center justify-between p-6 border-b border-gray-200 shrink-0">
                    <h3 id="excel-upload-modal-title" className="text-lg font-semibold text-gray-900">
                      엑셀 일괄 업로드
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExcelUpload(false);
                        setExcelFile(null);
                        setExcelPreview(null);
                        setUploadResult(null);
                      }}
                      className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                      aria-label="닫기"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-6 overflow-y-auto flex-1">
                    <div className="flex gap-3 items-center">
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleFileSelect}
                        className="text-sm"
                      />
                      <button
                        type="button"
                        onClick={handleExcelUpload}
                        disabled={!excelFile || uploading}
                        className="btn btn-primary"
                      >
                        {uploading ? '업로드 중...' : '업로드'}
                      </button>
                    </div>
                    {previewLoading && (
                      <p className="mt-3 text-sm text-gray-600">테이블별 분리 확인 중...</p>
                    )}
                    {excelPreview && !previewLoading && (
                      <div className="mt-4 space-y-4">
                        <p className="text-sm font-medium text-gray-700">
                          {excelPreview.message} (총 {excelPreview.total_rows}행)
                        </p>
                        {Object.entries(excelPreview.tables).map(([tableName, table]) => (
                          <div key={tableName} className="border border-gray-200 rounded-lg overflow-hidden">
                            <div className="bg-gray-50 px-4 py-2 font-medium text-gray-900">
                              {tableName} ({table.count}건)
                            </div>
                            <div className="overflow-x-auto max-h-48 overflow-y-auto">
                              <table className="min-w-full text-sm">
                                <thead className="bg-gray-100">
                                  <tr>
                                    {table.columns.map((col) => (
                                      <th key={col} className="px-3 py-2 text-left font-medium text-gray-700 whitespace-nowrap">
                                        {col}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {table.rows.slice(0, 5).map((row, ri) => (
                                    <tr key={ri} className="border-t border-gray-100">
                                      {table.columns.map((col) => (
                                        <td key={col} className="px-3 py-2 text-gray-600 whitespace-nowrap max-w-[200px] truncate">
                                          {row[col] ?? '-'}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                            {table.rows.length > 5 && (
                              <p className="px-4 py-2 text-xs text-gray-500">외 {table.rows.length - 5}건...</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    {uploadResult && (
                      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                        <p className="text-sm">
                          <span className="font-medium text-green-600">생성: {uploadResult.created_count}건</span>
                          {uploadResult.error_count > 0 && (
                            <span className="ml-2 font-medium text-red-600">오류: {uploadResult.error_count}건</span>
                          )}
                        </p>
                        {uploadResult.errors.length > 0 && (
                          <ul className="mt-2 text-sm text-red-600 list-disc list-inside">
                            {uploadResult.errors.slice(0, 5).map((e, i) => (
                              <li key={i}>{e}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 작품 목록 */}
            <div className="card flex-1">
              <div className="card-header text-base font-semibold text-gray-900 flex items-center justify-start w-full" style={{ textAlign: 'left' }}>
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                  작품 목록
                </span>
              </div>
              <div className="card-body h-[30rem] flex flex-col justify-between">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-gray-600">로딩 중...</span>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center py-12 px-4">
                    <p className="text-red-600 text-center mb-4">{error}</p>
                    <button
                      type="button"
                      onClick={() => fetchWorks(1)}
                      className="px-4 py-2 rounded-lg font-medium text-white bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                    >
                      다시 불러오기
                    </button>
                  </div>
                ) : works.length === 0 ? (
                  <p className="text-center py-12 text-gray-500">등록된 계약 작품이 없습니다.</p>
                ) : (
                  <>
                  <div className="overflow-x-auto overflow-y-hidden">
                    <table className="min-w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">작품명</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">포맷</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">출판사/CP</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약 기간</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약 조건</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">상태</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">유형</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">수정일</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">관리</th>
                        </tr>
                      </thead>
                      <tbody>
                        {works.map((row) => (
                          <tr key={row.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900 font-medium">{row.title_ko}</td>
                            <td className="px-4 py-3 text-sm">
                              <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
                                {row.format_label || FORMAT_LABELS[row.format] || row.format}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{row.publisher_name || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {row.contract ? `${row.contract.start_date} ~ ${row.contract.end_date}` : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {renderContractSummary(row.contract)}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              {row.contract?.status ? (
                                <span
                                  className={clsx(
                                    'px-2 py-1 rounded text-xs font-medium',
                                    getStatusBadgeClass(row.contract.status)
                                  )}
                                >
                                  {STATUS_LABELS[row.contract.status] || row.contract.status}
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {row.contract?.contract_type
                                ? CONTRACT_TYPE_LABELS[row.contract.contract_type] || row.contract.contract_type
                                : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500">
                              {row.contract?.updated_at
                                ? new Date(row.contract.updated_at).toLocaleDateString('ko-KR')
                                : row.updated_at
                                  ? new Date(row.updated_at).toLocaleDateString('ko-KR')
                                  : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => navigate(`/admin/contracts/works/${row.id}/edit`)}
                                  className="btn btn-sm btn-outline"
                                  aria-label="수정"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!window.confirm(`"${row.title_ko}" 작품을 삭제하시겠습니까?`)) return;
                                    try {
                                      await deleteWork(row.id);
                                      const totalOnPage = works.length;
                                      const nextPage = totalOnPage <= 1 && workPage > 1 ? workPage - 1 : workPage;
                                      await fetchWorks(nextPage);
                                    } catch (err: unknown) {
                                      alert(err instanceof Error ? err.message : '작품 삭제에 실패했습니다.');
                                    }
                                  }}
                                  className="btn btn-sm btn-outline text-red-600 border-red-200 hover:bg-red-50"
                                  aria-label="삭제"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {!loading && workTotal > 0 && (
                    <div className="flex justify-center mt-4 pt-4 border-t border-gray-200">
                      <Pagination
                        currentPage={workPage}
                        totalPages={Math.ceil(workTotal / WORK_PAGE_SIZE) || 1}
                        onPageChange={(p) => fetchWorks(p)}
                      />
                    </div>
                  )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 출판사 탭 */}
        {activeTab === 'publisher' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="출판사/CP사명 검색..."
                    value={publisherSearch}
                    onChange={(e) => setPublisherSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchPublishers(1)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => fetchPublishers(1)} className="btn btn-primary inline-flex items-center gap-2">
                  <Search className="w-4 h-4 shrink-0" />
                  검색
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPublisher(null);
                    setShowPublisherModal(true);
                  }}
                  className="btn btn-primary inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>출판사 등록</span>
                </button>
              </div>
            </div>

            <div className="card flex-1">
              <div className="card-header text-base font-semibold text-gray-900 flex items-center justify-start w-full" style={{ textAlign: 'left' }}>
                <span className="inline-flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                  출판사 목록
                </span>
              </div>
              <div className="card-body h-[30rem] flex flex-col justify-between">
                {publishersLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-gray-600">로딩 중...</span>
                  </div>
                ) : publishers.length === 0 ? (
                  <p className="text-center py-12 text-gray-500">등록된 출판사가 없습니다.</p>
                ) : (
                  <div className="overflow-x-auto overflow-y-hidden">
                    <table className="min-w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">정산 출판사명</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">사업자등록번호</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계산서 이메일</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">은행/계좌</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약 담당자</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">계약 담당 이메일</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">상태</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 w-24">관리</th>
                        </tr>
                      </thead>
                      <tbody>
                        {publishers.map((p) => (
                          <tr key={p.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                              {p.settlement_publisher_name || p.cp_name}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{p.business_number || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{p.invoice_email || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {p.bank_name && p.bank_account
                                ? `${p.bank_name} ${p.bank_account}`
                                : p.bank_name || p.bank_account || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{p.contract_contact_name || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{p.contract_contact_email || '-'}</td>
                            <td className="px-4 py-3 text-sm">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    setUpdatingPublisherId(p.id);
                                    await updatePublisherStatus(p.id, p.is_active !== true);
                                    fetchPublishers();
                                  } catch (err) {
                                    alert(err instanceof Error ? err.message : '상태 변경에 실패했습니다.');
                                  } finally {
                                    setUpdatingPublisherId(null);
                                  }
                                }}
                                disabled={updatingPublisherId === p.id}
                                className={clsx(
                                  'px-2 py-1 rounded text-xs font-medium cursor-pointer transition-opacity hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed',
                                  p.is_active !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                )}
                                aria-label={`상태 변경: ${p.is_active !== false ? '활성' : '비활성'}`}
                              >
                                {updatingPublisherId === p.id
                                  ? '변경 중...'
                                  : p.is_active !== false
                                    ? '활성'
                                    : '비활성'}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div
                                ref={openPublisherMenuId === p.id ? publisherMenuRef : undefined}
                                className="relative inline-block"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenPublisherMenuId(openPublisherMenuId === p.id ? null : p.id)
                                  }
                                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                  aria-label="관리 메뉴"
                                  aria-expanded={openPublisherMenuId === p.id}
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                                {openPublisherMenuId === p.id && (
                                  <div
                                    className={clsx(
                                      'absolute right-0 z-10 w-36 py-1 bg-white rounded-lg shadow-lg border border-gray-200',
                                      p.id === publishers[publishers.length - 1]?.id
                                        ? 'bottom-full mb-1'
                                        : 'top-full mt-1'
                                    )}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenPublisherMenuId(null);
                                        setEditingPublisher(p);
                                        setShowPublisherModal(true);
                                      }}
                                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-900 hover:bg-gray-50 transition-colors"
                                    >
                                      <Edit2 className="w-4 h-4 text-gray-700" />
                                      수정
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        setOpenPublisherMenuId(null);
                                        if (!window.confirm(`"${p.settlement_publisher_name || p.cp_name}" 출판사를 삭제하시겠습니까?`))
                                          return;
                                        try {
                                          await deletePublisher(p.id);
                                          fetchPublishers();
                                        } catch (err) {
                                          alert(err instanceof Error ? err.message : '삭제에 실패했습니다.');
                                        }
                                      }}
                                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                      삭제
                                    </button>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {!publishersLoading && publisherTotal > 0 && (
                  <div className="flex justify-center mt-4 pt-4 border-t border-gray-200">
                    <Pagination
                      currentPage={publisherPage}
                      totalPages={Math.ceil(publisherTotal / PUBLISHER_PAGE_SIZE) || 1}
                      onPageChange={(p) => fetchPublishers(p)}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 작가 탭 */}
        {activeTab === 'author' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="작가명 검색..."
                    value={authorSearch}
                    onChange={(e) => setAuthorSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (setAuthorPage(1), fetchAuthors(1))}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setAuthorPage(1); fetchAuthors(1); }} className="btn btn-primary inline-flex items-center gap-2">
                  <Search className="w-4 h-4 shrink-0" />
                  검색
                </button>
                <button
                  type="button"
                  onClick={() => setShowAuthorModal(true)}
                  className="btn btn-primary inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>작가 등록</span>
                </button>
              </div>
            </div>

            <div className="card">
              <div className="card-header text-base font-semibold text-gray-900 flex items-center justify-start w-full" style={{ textAlign: 'left' }}>
                <span className="inline-flex items-center gap-2">
                  <User className="w-5 h-5 text-gray-600 shrink-0" aria-hidden />
                  작가 목록
                </span>
              </div>
              <div className="card-body h-[30rem] flex flex-col justify-between">
                {authorsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="ml-3 text-gray-600">로딩 중...</span>
                  </div>
                ) : authors.length === 0 ? (
                  <p className="text-center py-12 text-gray-500">등록된 작가가 없습니다.</p>
                ) : (
                  <>
                  <div className="overflow-x-auto overflow-y-hidden">
                    <table className="min-w-full border-collapse">
                      <thead>
                          <tr className="bg-gray-50 border-b">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">ID</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">실명</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">이메일</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">연락처</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">상태</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">등록일</th>
                        </tr>
                      </thead>
                      <tbody>
                        {authors.map((a) => (
                          <tr key={a.id} className="border-b hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-600">{a.id}</td>
                            <td className="px-4 py-3 text-sm text-gray-900 font-medium">{a.name}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{a.email || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{a.phone || '-'}</td>
                            <td className="px-4 py-3 text-sm">
                              <button
                                type="button"
                                onClick={() => handleAuthorStatusChange(a.id, a.is_active !== false)}
                                disabled={updatingAuthorId === a.id}
                                className={clsx(
                                  'px-2 py-1 rounded text-xs font-medium cursor-pointer transition-opacity hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed',
                                  a.is_active !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                )}
                                aria-label={`상태 변경: ${a.is_active !== false ? '활성' : '비활성'}`}
                              >
                                {updatingAuthorId === a.id ? '변경 중...' : (a.is_active !== false ? '활성' : '비활성')}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-500">
                              {a.created_at ? new Date(a.created_at).toLocaleDateString('ko-KR') : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {!authorsLoading && authorTotal > 0 && (
                    <div className="flex justify-center mt-4 pt-4 border-t border-gray-200">
                      <Pagination
                        currentPage={authorPage}
                        totalPages={Math.ceil(authorTotal / AUTHOR_PAGE_SIZE) || 1}
                        onPageChange={(p) => fetchAuthors(p)}
                      />
                    </div>
                  )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 작가 등록 모달 */}
        <AuthorRegisterModal
          isOpen={showAuthorModal}
          onClose={() => setShowAuthorModal(false)}
          onSuccess={() => fetchAuthors(1)}
        />

        {/* 출판사 등록/수정 모달 */}
        <PublisherRegisterModal
          isOpen={showPublisherModal}
          onClose={() => {
            setShowPublisherModal(false);
            setEditingPublisher(null);
          }}
          onSuccess={fetchPublishers}
          initialData={editingPublisher}
        />
      </div>
    </AdminLayout>
  );
};

export default ContractsPage;
