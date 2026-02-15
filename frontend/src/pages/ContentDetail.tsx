import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ContentDetailHeader from '@/components/content/ContentDetailHeader';
import ContentTabs from '@/components/content/ContentTabs';
import FloatingActionButtons from '@/components/content/FloatingActionButtons';
import ShortsModal from '@/components/player/ShortsModal';
import { getContentDetail, getEpisodes, Content, Episode } from '@/services/contentApi';
import { generateVideo, generateAudioSummary, getAIJobs } from '@/services/aiApi';
import { useAudioPlayer } from '@/contexts/AudioPlayerContext';
import { useAuth } from '@/contexts/AuthContext';
import { useActiveContentType } from '@/contexts/ActiveContentTypeContext';
import { getMySubscription } from '@/services/paymentApi';
import { requestAdultVerification } from '@/services/userApi';
import { Link } from 'react-router-dom';

const ContentDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { setActiveContentType } = useActiveContentType() ?? { setActiveContentType: () => {} };
  const { playTrack } = useAudioPlayer();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const [content, setContent] = useState<Content | null>(null);
  const [adultModalOpen, setAdultModalOpen] = useState(false);
  const [adultBirthDate, setAdultBirthDate] = useState('');
  const [adultError, setAdultError] = useState<string | null>(null);
  const [adultSubmitting, setAdultSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [shortsModalOpen, setShortsModalOpen] = useState(false);
  const [shortsVideoUrl, setShortsVideoUrl] = useState<string | null>(null);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [_subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [episodes, setEpisodes] = useState<Episode[]>([]);

  useEffect(() => {
    const fetchContent = async () => {
      if (!id) return;

      try {
        setIsLoading(true);
        const data = await getContentDetail(Number(id));
        setContent(data);

        // 헤더 탭 강조: 콘텐츠 타입에 따라 오디오북/웹소설
        if (data.content_type === 'audiobook') {
          setActiveContentType('audiobook');
        } else if (data.content_type === 'web_novel') {
          setActiveContentType('novel');
        } else {
          setActiveContentType(null);
        }
        
        // 에피소드 목록 조회
        try {
          const episodesData = await getEpisodes(Number(id));
          setEpisodes(episodesData);
        } catch (epError) {
          console.error('Error fetching episodes:', epError);
          setEpisodes([]);
        }
      } catch (error: any) {
        console.error('Error fetching content:', error);
        
        // 403 에러인 경우 구독 필요
        if (error.message?.includes('구독이 필요') || error.message?.includes('403')) {
          if (isAuthenticated) {
            // 로그인한 사용자는 구독 페이지로 이동
            navigate('/subscription');
            return;
          } else {
            // 비로그인 사용자는 로그인 페이지로 이동
            navigate('/login');
            return;
          }
        }
        
        // 다른 에러는 에러 메시지 표시
        alert('콘텐츠를 불러오는데 실패했습니다.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchContent();

    return () => {
      setActiveContentType(null);
    };
  }, [id, isAuthenticated, navigate, setActiveContentType]);

  // 구독 상태 확인
  useEffect(() => {
    const checkSubscription = async () => {
      if (!isAuthenticated) {
        setSubscriptionLoading(false);
        return;
      }

      try {
        const subscription = await getMySubscription();
        setHasSubscription(subscription.has_subscription);
      } catch (error) {
        console.error('Error checking subscription:', error);
        setHasSubscription(false);
      } finally {
        setSubscriptionLoading(false);
      }
    };

    checkSubscription();
  }, [isAuthenticated]);

  const handleLike = async () => {
    if (!content || !id) return;

    try {
      // TODO: 실제 API 호출로 교체
      // const isLiked = await toggleContentLike(Number(id));
      // 임시로 로컬 상태만 업데이트
      // setContent({ ...content, isLiked, likeCount: ... });
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleSubscribe = async () => {
    if (!content || !id) return;

    try {
      // TODO: 실제 API 호출로 교체
      // const isSubscribed = await toggleContentSubscribe(Number(id));
      // 임시로 로컬 상태만 업데이트
      // setContent({ ...content, isSubscribed });
    } catch (error) {
      console.error('Error toggling subscribe:', error);
    }
  };

  const handleGenerateVideo = async () => {
    if (!content || !id) return;

    try {
      setIsGenerating(true);
      const response = await generateVideo({
        contentId: Number(id),
        textPrompt: `${content.title} - ${(content.description || '').substring(0, 100)}`,
        imageUrl: content.thumbnail_url || '',
        modelProvider: 'nova_reel',
      });

      // 성공 메시지 표시
      alert(`비디오 생성이 시작되었습니다. 작업 ID: ${response.jobId}`);
      
      // TODO: 작업 상태를 폴링하거나 WebSocket으로 실시간 업데이트
    } catch (error: any) {
      console.error('Error generating video:', error);
      alert(`비디오 생성 실패: ${error.message || '알 수 없는 오류'}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleViewShorts = async () => {
    if (!id) return;

    try {
      // 콘텐츠에 연결된 완료된 AI 작업 조회
      const jobs = await getAIJobs({
        content_id: Number(id),
        job_type: 'SHORTS_GEN',
        status: 'completed',
        limit: 1,
      });

      if (jobs.length > 0 && jobs[0].output_video_url) {
        setShortsVideoUrl(jobs[0].output_video_url);
        setShortsModalOpen(true);
      } else {
        alert('생성된 숏폼이 없습니다. 먼저 AI 숏폼을 생성해주세요.');
      }
    } catch (error: any) {
      console.error('Error fetching shorts:', error);
      alert('숏폼을 불러오는데 실패했습니다.');
    }
  };

  const handlePlayAudioSummary = async () => {
    if (!content || !id) return;

    try {
      setIsPlayingAudio(true);
      
      // 먼저 완료된 오디오 요약이 있는지 확인
      const jobs = await getAIJobs({
        content_id: Number(id),
        job_type: 'SUMMARY_GEN',
        status: 'completed',
        limit: 1,
      });

      if (jobs.length > 0 && jobs[0].output_audio_url) {
        // 완료된 오디오가 있으면 바로 재생
        playTrack({
          id: jobs[0].id,
          title: `${content.title} - 오디오 요약`,
          author: content.author_name,
          audioUrl: jobs[0].output_audio_url.startsWith('http')
            ? jobs[0].output_audio_url
            : `http://localhost:8000${jobs[0].output_audio_url}`,
          thumbnailUrl: content.thumbnail_url || '',
          contentId: Number(id),
        });
      } else {
        // 없으면 새로 생성
        const response = await generateAudioSummary(Number(id));
        alert(`오디오 요약 생성이 시작되었습니다. 작업 ID: ${response.jobId}`);
        // TODO: 작업 상태를 폴링하여 완료되면 자동 재생
      }
    } catch (error: any) {
      console.error('Error generating audio summary:', error);
      alert(`오디오 요약 생성 실패: ${error.message || '알 수 없는 오류'}`);
    } finally {
      setIsPlayingAudio(false);
    }
  };

  const is19Content = content?.age_rating === '19';
  const needAdultVerification = is19Content && isAuthenticated && user && !user.is_adult_verified;
  const needLoginFor19 = is19Content && !isAuthenticated;

  const handleAdultVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adultBirthDate.trim()) {
      setAdultError('생년월일을 입력해 주세요.');
      return;
    }
    try {
      setAdultSubmitting(true);
      setAdultError(null);
      await requestAdultVerification({
        birth_date: adultBirthDate.trim(),
        verification_method: 'birth_date',
      });
      await refreshUser();
      setAdultModalOpen(false);
      setAdultBirthDate('');
    } catch (err: unknown) {
      setAdultError(err instanceof Error ? err.message : '성인 인증에 실패했습니다.');
    } finally {
      setAdultSubmitting(false);
    }
  };

  if (isLoading || !content) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 19세 이용가 콘텐츠: 로그인/성인인증 게이트 */}
      {needLoginFor19 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 text-center">
            <p className="text-lg font-medium text-gray-900 mb-2">19세 이상 이용가 콘텐츠입니다</p>
            <p className="text-gray-600 mb-6">로그인 후 성인 인증을 완료하면 이용하실 수 있습니다.</p>
            <Link
              to="/login"
              className="inline-block w-full py-3 px-4 rounded-lg bg-primary text-white font-medium hover:opacity-90"
            >
              로그인
            </Link>
          </div>
        </div>
      )}
      {needAdultVerification && !adultModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 text-center">
            <p className="text-lg font-medium text-gray-900 mb-2">성인 인증이 필요합니다</p>
            <p className="text-gray-600 mb-6">만 19세 이상만 이용 가능한 콘텐츠입니다. 생년월일로 인증해 주세요.</p>
            <button
              type="button"
              onClick={() => setAdultModalOpen(true)}
              className="w-full py-3 px-4 rounded-lg bg-primary text-white font-medium hover:opacity-90"
            >
              성인 인증하기
            </button>
          </div>
        </div>
      )}
      {adultModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="adult-modal-title">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h2 id="adult-modal-title" className="text-lg font-semibold text-gray-900 mb-4">성인 인증</h2>
            <p className="text-gray-600 text-sm mb-4">만 19세 이상 확인을 위해 생년월일을 입력해 주세요.</p>
            <form onSubmit={handleAdultVerifySubmit}>
              {adultError && (
                <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">{adultError}</div>
              )}
              <input
                type="date"
                value={adultBirthDate}
                onChange={(e) => setAdultBirthDate(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4"
                required
                max={new Date().toISOString().slice(0, 10)}
                aria-label="생년월일"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setAdultModalOpen(false); setAdultError(null); setAdultBirthDate(''); }}
                  className="flex-1 py-2 rounded-lg border border-gray-300 text-gray-700"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={adultSubmitting}
                  className="flex-1 py-2 rounded-lg bg-primary text-white font-medium disabled:opacity-50"
                >
                  {adultSubmitting ? '처리 중...' : '인증하기'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ContentDetailHeader
        content={content}
        onLike={handleLike}
        onSubscribe={handleSubscribe}
      />
      <ContentTabs
        content={content}
        episodes={episodes}
        hasSubscription={hasSubscription}
        onSubscribeClick={() => navigate('/subscription')}
      />
      
      <FloatingActionButtons
        onGenerateVideo={handleGenerateVideo}
        onPlayAudioSummary={handlePlayAudioSummary}
        onViewShorts={handleViewShorts}
        isGenerating={isGenerating}
        isPlayingAudio={isPlayingAudio}
      />

      {/* 숏폼 모달 */}
      {shortsModalOpen && shortsVideoUrl && (
        <ShortsModal
          videoUrl={shortsVideoUrl}
          title={content.title}
          onClose={() => {
            setShortsModalOpen(false);
            setShortsVideoUrl(null);
          }}
        />
      )}
    </div>
  );
};

export default ContentDetailPage;
