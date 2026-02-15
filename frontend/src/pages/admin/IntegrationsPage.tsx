import { useState, useEffect } from 'react';
import { Youtube, Twitter, Check, X, Settings, Loader2, ExternalLink, Key } from 'lucide-react';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  getIntegrations,
  connectYoutubeWithApiKey,
  testYoutubeConnection,
  getXAuthUrl,
  disconnectIntegration,
  type Integration,
} from '@/services/integrationsApi';
import { clsx } from 'clsx';

const PROVIDER_CONFIG: Record<
  string,
  { name: string; description: string; icon: React.ReactNode; color: string }
> = {
  youtube: {
    name: 'YouTube',
    description: 'YouTube Data API v3 API Key로 공개 동영상 검색, 채널 정보 조회 등을 할 수 있습니다.',
    icon: <Youtube className="w-10 h-10" />,
    color: 'text-red-600',
  },
  x: {
    name: 'X (Twitter)',
    description: 'X 계정과 연동하여 콘텐츠를 공유하고 인게이지먼트를 관리합니다.',
    icon: <Twitter className="w-10 h-10" />,
    color: 'text-black',
  },
};

const IntegrationsPage = () => {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);
  const [disconnectingProvider, setDisconnectingProvider] = useState<string | null>(null);
  const [logs, setLogs] = useState<{ message: string; timestamp: string }[]>([]);
  const [showYoutubeModal, setShowYoutubeModal] = useState(false);
  const [youtubeApiKey, setYoutubeApiKey] = useState('');
  const [testingYoutube, setTestingYoutube] = useState(false);

  const fetchIntegrations = async () => {
    try {
      setLoading(true);
      const data = await getIntegrations();
      setIntegrations(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '연동 목록을 불러올 수 없습니다.';
      setLogs((prev) => [...prev.slice(-9), { message: msg, timestamp: new Date().toISOString() }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'connected':
        return 'bg-green-100 text-green-800';
      case 'disconnected':
        return 'bg-gray-100 text-gray-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <Check className="w-4 h-4" />;
      case 'disconnected':
      case 'error':
        return <X className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'connected':
        return '연결됨';
      case 'disconnected':
        return '미연결';
      case 'error':
        return '오류';
      default:
        return status;
    }
  };

  const handleConnect = async (provider: string) => {
    if (provider === 'youtube') {
      setShowYoutubeModal(true);
      return;
    }
    try {
      setConnectingProvider(provider);
      if (provider === 'x') {
        const { auth_url } = await getXAuthUrl();
        window.open(auth_url, '_blank', 'width=600,height=700');
        setLogs((prev) => [
          ...prev.slice(-9),
          { message: 'X 인증 창이 열렸습니다. 인증 완료 후 설정을 다시 확인해주세요.', timestamp: new Date().toISOString() },
        ]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '연동 시작에 실패했습니다.';
      alert(msg);
      setLogs((prev) => [...prev.slice(-9), { message: msg, timestamp: new Date().toISOString() }]);
    } finally {
      setConnectingProvider(null);
    }
  };

  const handleTestYoutube = async () => {
    try {
      setTestingYoutube(true);
      await testYoutubeConnection();
      alert('✅ YouTube API 연결이 정상입니다.');
      setLogs((prev) => [
        ...prev.slice(-9),
        { message: 'YouTube 연결 테스트 성공', timestamp: new Date().toISOString() },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '연결 테스트에 실패했습니다.';
      alert(msg);
      setLogs((prev) => [...prev.slice(-9), { message: msg, timestamp: new Date().toISOString() }]);
    } finally {
      setTestingYoutube(false);
    }
  };

  const handleYoutubeApiKeySubmit = async () => {
    const key = youtubeApiKey.trim();
    if (!key) {
      alert('API Key를 입력해주세요.');
      return;
    }
    try {
      setConnectingProvider('youtube');
      await connectYoutubeWithApiKey(key);
      setShowYoutubeModal(false);
      setYoutubeApiKey('');
      await fetchIntegrations();
      setLogs((prev) => [
        ...prev.slice(-9),
        { message: 'YouTube 연동이 완료되었습니다.', timestamp: new Date().toISOString() },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '연동에 실패했습니다.';
      alert(msg);
      setLogs((prev) => [...prev.slice(-9), { message: msg, timestamp: new Date().toISOString() }]);
    } finally {
      setConnectingProvider(null);
    }
  };

  const handleDisconnect = async (provider: string) => {
    if (!window.confirm(`${PROVIDER_CONFIG[provider]?.name || provider} 연동을 해제하시겠습니까?`)) return;
    try {
      setDisconnectingProvider(provider);
      await disconnectIntegration(provider);
      await fetchIntegrations();
      setLogs((prev) => [
        ...prev.slice(-9),
        { message: `${PROVIDER_CONFIG[provider]?.name || provider} 연동이 해제되었습니다.`, timestamp: new Date().toISOString() },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '연동 해제에 실패했습니다.';
      alert(msg);
      setLogs((prev) => [...prev.slice(-9), { message: msg, timestamp: new Date().toISOString() }]);
    } finally {
      setDisconnectingProvider(null);
    }
  };

  const integrationMap = integrations.reduce((acc, i) => {
    acc[i.provider] = i;
    return acc;
  }, {} as Record<string, Integration>);

  const displayIntegrations = ['youtube', 'x'].map((provider) => ({
    provider,
    integration: integrationMap[provider],
    config: PROVIDER_CONFIG[provider],
  }));

  return (
    <AdminLayout
      pageTitle="연동관리"
      pageDescription="외부 서비스(YouTube, X)와의 연동 상태를 확인하고 관리합니다. 새 연동을 추가하거나 기존 연동을 설정할 수 있습니다."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            <div className="col-span-full flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="ml-3 text-gray-600">로딩 중...</span>
            </div>
          ) : (
            displayIntegrations.map(({ provider, integration, config }) => {
              const status = integration?.status ?? 'disconnected';
              const isConnecting = connectingProvider === provider;
              const isDisconnecting = disconnectingProvider === provider;

              return (
                <div
                  key={provider}
                  className="card bg-white border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <div className="card-body">
                    <div className="flex items-start justify-between mb-4">
                      <div className={clsx('p-3 rounded-lg bg-gray-100', config.color)}>
                        {config.icon}
                      </div>
                      <span
                        className={clsx(
                          'px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1',
                          getStatusBadgeClass(status)
                        )}
                      >
                        {getStatusIcon(status)}
                        {getStatusLabel(status)}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{config.name}</h3>
                    <p className="text-sm text-gray-600 mb-4">{config.description}</p>

                    {integration?.last_sync_at && (
                      <p className="text-xs text-gray-500 mb-4">
                        마지막 동기화: {new Date(integration.last_sync_at).toLocaleString('ko-KR')}
                      </p>
                    )}

                    <div className="flex gap-2 flex-wrap">
                      {status === 'connected' ? (
                        <>
                          {provider === 'youtube' && (
                            <button
                              type="button"
                              onClick={handleTestYoutube}
                              disabled={testingYoutube}
                              className="btn btn-sm btn-outline flex-1 inline-flex items-center justify-center gap-2"
                            >
                              {testingYoutube ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                              {testingYoutube ? '테스트 중...' : '연결 테스트'}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled
                            className="btn btn-sm btn-outline flex-1 cursor-not-allowed opacity-60"
                            aria-label="설정 (준비 중)"
                          >
                            <Settings className="w-4 h-4 mr-1" />
                            설정
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDisconnect(provider)}
                            disabled={isDisconnecting}
                            className="btn btn-sm btn-outline flex-1 border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                          >
                            {isDisconnecting ? (
                              <Loader2 className="w-4 h-4 animate-spin mr-1" />
                            ) : null}
                            연결 해제
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnect(provider)}
                          disabled={isConnecting}
                          className="btn btn-sm btn-primary flex-1 inline-flex items-center justify-center gap-2"
                        >
                          {isConnecting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <ExternalLink className="w-4 h-4" />
                          )}
                          {isConnecting ? '연결 중...' : '연동하기'}
                        </button>
                      )}
                    </div>

                    {status === 'disconnected' && (
                      <p className="mt-3 text-xs text-gray-500">
                        {provider === 'youtube' &&
                          'Google Cloud Console에서 YouTube Data API v3를 활성화한 후 API Key를 발급받아 입력해주세요.'}
                        {provider === 'x' &&
                          'X Developer Portal에서 앱을 생성하고 API 키를 설정해주세요.'}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* 연동 로그 */}
        <div className="card">
          <div className="card-header">
            <i className="fas fa-history me-2" />
            연동 로그
          </div>
          <div className="card-body">
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {logs.length === 0 ? (
                <p className="text-center py-8 text-gray-500">연동 로그가 없습니다.</p>
              ) : (
                logs
                  .slice()
                  .reverse()
                  .map((log, i) => (
                    <div
                      key={`${log.timestamp}-${i}`}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-2 px-3 rounded-lg bg-gray-50 text-sm"
                    >
                      <span className="text-gray-700">{log.message}</span>
                      <span className="text-gray-500 text-xs shrink-0">
                        {new Date(log.timestamp).toLocaleString('ko-KR')}
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>

        {/* YouTube API Key 입력 모달 */}
        {showYoutubeModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => !connectingProvider && setShowYoutubeModal(false)}
            role="presentation"
          >
            <div
              className="bg-white rounded-lg shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="youtube-modal-title"
            >
              <h3 id="youtube-modal-title" className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Youtube className="w-6 h-6 text-red-600" />
                YouTube API Key 연동
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Google Cloud Console에서 YouTube Data API v3를 활성화하고 발급받은 API Key를 입력해주세요.
              </p>
              <div className="mb-4">
                <label htmlFor="youtube-api-key" className="block text-sm font-medium text-gray-700 mb-2">
                  API Key
                </label>
                <input
                  id="youtube-api-key"
                  type="password"
                  value={youtubeApiKey}
                  onChange={(e) => setYoutubeApiKey(e.target.value)}
                  placeholder="AIza..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={!!connectingProvider}
                  aria-label="YouTube API Key"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowYoutubeModal(false)}
                  disabled={!!connectingProvider}
                  className="btn btn-outline"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleYoutubeApiKeySubmit}
                  disabled={!!connectingProvider || !youtubeApiKey.trim()}
                  className="btn btn-primary inline-flex items-center gap-2"
                >
                  {connectingProvider ? <Loader2 className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
                  {connectingProvider ? '연결 중...' : '연동하기'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default IntegrationsPage;
