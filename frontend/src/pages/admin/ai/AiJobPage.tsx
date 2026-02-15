import { useEffect, useState } from 'react';
import { RefreshCw, Eye, X } from 'lucide-react';
import { getAIJobs, AIJob } from '@/services/aiApi';
import AdminLayout from '@/components/layout/AdminLayout';
import { clsx } from 'clsx';

interface ResultModalProps {
  job: AIJob;
  onClose: () => void;
}

const ResultModal = ({ job, onClose }: ResultModalProps) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-xl font-semibold text-gray-800">AI 작업 결과</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* 작업 정보 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">작업 ID</p>
              <p className="text-lg font-medium">{job.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">작업 타입</p>
              <p className="text-lg font-medium">
                {job.job_type === 'text_to_video' || job.job_type === 'SHORTS_GEN'
                  ? '숏폼 영상 생성'
                  : '오디오 요약'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">상태</p>
              <p className="text-lg font-medium">{job.status}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">진행률</p>
              <p className="text-lg font-medium">{job.progress_percentage}%</p>
            </div>
          </div>

          {/* 비디오 결과 */}
          {job.output_video_url && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">생성된 영상</p>
              <div className="bg-gray-100 rounded-lg p-4">
                {job.output_video_url.startsWith('s3://') ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600 mb-2">S3에 저장된 비디오</p>
                    <p className="text-sm text-gray-500">{job.output_video_url}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      (S3 URL은 직접 재생할 수 없습니다. 다운로드 링크를 제공해야 합니다.)
                    </p>
                  </div>
                ) : (
                  <video
                    src={
                      job.output_video_url.startsWith('http')
                        ? job.output_video_url
                        : `http://localhost:8000${job.output_video_url}`
                    }
                    controls
                    className="w-full rounded-lg"
                  >
                    브라우저가 비디오 태그를 지원하지 않습니다.
                  </video>
                )}
              </div>
            </div>
          )}

          {/* 오디오 결과 */}
          {job.output_audio_url && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">생성된 오디오</p>
              <div className="bg-gray-100 rounded-lg p-4">
                {job.output_audio_url.startsWith('s3://') ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600 mb-2">S3에 저장된 오디오</p>
                    <p className="text-sm text-gray-500">{job.output_audio_url}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      (S3 URL은 직접 재생할 수 없습니다. 다운로드 링크를 제공해야 합니다.)
                    </p>
                  </div>
                ) : (
                  <audio
                    src={
                      job.output_audio_url.startsWith('http')
                        ? job.output_audio_url
                        : `http://localhost:8000${job.output_audio_url}`
                    }
                    controls
                    className="w-full"
                  >
                    브라우저가 오디오 태그를 지원하지 않습니다.
                  </audio>
                )}
              </div>
            </div>
          )}

          {/* 텍스트 결과 */}
          {job.output_text && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">생성된 텍스트</p>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-gray-800 whitespace-pre-wrap">{job.output_text}</p>
              </div>
            </div>
          )}

          {/* 에러 메시지 */}
          {job.error_message && (
            <div>
              <p className="text-sm font-medium text-red-700 mb-2">에러 메시지</p>
              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <p className="text-red-800">{job.error_message}</p>
              </div>
            </div>
          )}

          {/* 메타데이터 */}
          {job.output_metadata && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">메타데이터</p>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <pre className="text-xs text-gray-600 overflow-x-auto">
                  {JSON.stringify(job.output_metadata, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AiJobPage = () => {
  const [jobs, setJobs] = useState<AIJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<AIJob | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        fetchJobs();
      }, 5000); // 5초마다 갱신

      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const fetchJobs = async () => {
    try {
      setError(null);
      const data = await getAIJobs({
        skip: 0,
        limit: 50,
      });
      setJobs(data);
    } catch (err: any) {
      console.error('Failed to fetch AI jobs:', err);
      setError(err.message || 'AI 작업 목록을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: '대기 중',
      processing: '처리 중',
      completed: '완료',
      failed: '실패',
      cancelled: '취소됨',
    };
    return statusMap[status] || status;
  };

  const getJobTypeLabel = (jobType: string) => {
    const typeMap: Record<string, string> = {
      text_to_video: '숏폼 영상 생성',
      SHORTS_GEN: '숏폼 영상 생성',
      audio_to_summary: '오디오 요약',
      SUMMARY_GEN: '오디오 요약',
    };
    return typeMap[jobType] || jobType;
  };

  const handleViewResult = (job: AIJob) => {
    if (job.status === 'completed' && (job.output_video_url || job.output_audio_url || job.output_text)) {
      setSelectedJob(job);
    }
  };

  return (
    <AdminLayout pageTitle="AI 작업 관리">
      <div className="space-y-6">
        {/* 헤더 및 새로고침 */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
              />
              <span className="text-sm text-gray-700">자동 새로고침 (5초)</span>
            </label>
          </div>
          <button
            onClick={fetchJobs}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
            <span>새로고침</span>
          </button>
        </div>

        {/* 작업 목록 */}
        {loading && jobs.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="ml-3 text-gray-700">로딩 중...</p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-700">{error}</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      작업 ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      작업 타입
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      대상 콘텐츠
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      상태
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      진행률
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      생성일
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      작업
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {jobs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                        AI 작업이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    jobs.map((job) => (
                      <tr key={job.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">#{job.id}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {getJobTypeLabel(job.job_type)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {job.content_id ? `콘텐츠 #${job.content_id}` : '-'}
                          </div>
                          {job.episode_id && (
                            <div className="text-xs text-gray-500">에피소드 #{job.episode_id}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={clsx(
                              'inline-flex px-2 py-1 text-xs font-semibold rounded-full',
                              getStatusBadgeColor(job.status)
                            )}
                          >
                            {getStatusLabel(job.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-24 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-primary h-2 rounded-full transition-all"
                                style={{ width: `${job.progress_percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-600">{job.progress_percentage}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(job.created_at).toLocaleString('ko-KR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {job.status === 'completed' &&
                          (job.output_video_url || job.output_audio_url || job.output_text) ? (
                            <button
                              onClick={() => handleViewResult(job)}
                              className="flex items-center gap-1 px-3 py-1 text-primary hover:text-primary-dark transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                              <span>결과 보기</span>
                            </button>
                          ) : job.status === 'processing' ? (
                            <span className="text-gray-400">처리 중...</span>
                          ) : job.status === 'failed' ? (
                            <span className="text-red-600">실패</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 결과 모달 */}
        {selectedJob && (
          <ResultModal job={selectedJob} onClose={() => setSelectedJob(null)} />
        )}
      </div>
    </AdminLayout>
  );
};

export default AiJobPage;
