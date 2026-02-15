// Vite 프록시를 통해 /api로 시작하는 요청이 자동으로 백엔드로 전달됨
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface GenerateVideoRequest {
  contentId: number;
  episodeId?: number;
  textPrompt?: string;
  imageUrl?: string;
  modelProvider?: 'nova_reel' | 'stable_video';
}

export interface GenerateVideoResponse {
  jobId: number;
  status: string;
  message?: string;
}

export interface ApiResponse<T> {
  data?: T;
  message?: string;
}

export interface AIJob {
  id: number;
  user_id?: number;
  content_id?: number;
  episode_id?: number;
  job_type: string;
  status: string;
  provider?: string;
  input_text?: string;
  input_audio_url?: string;
  input_metadata?: Record<string, any>;
  output_video_url?: string;
  output_audio_url?: string;
  output_text?: string;
  output_metadata?: Record<string, any>;
  aws_job_id?: string;
  error_message?: string;
  progress_percentage: number;
  estimated_cost?: number;
  actual_cost?: number;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AIJobCreateRequest {
  job_type: string;
  content_id?: number;
  episode_id?: number;
  input_text?: string;
  input_audio_url?: string;
  input_metadata?: Record<string, any>;
  provider?: string;
}

/**
 * AI 작업 생성
 */
export const createAIJob = async (jobData: AIJobCreateRequest): Promise<AIJob> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const response = await fetch(`${API_BASE_URL}/ai/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(jobData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to create AI job');
    }

    const data: AIJob = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error creating AI job:', error);
    throw error;
  }
};

/**
 * AI 작업 목록 조회
 */
export const getAIJobs = async (params?: {
  job_type?: string;
  status?: string;
  content_id?: number;
  user_id?: number;
  skip?: number;
  limit?: number;
}): Promise<AIJob[]> => {
  try {
    const token = localStorage.getItem('access_token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const queryParams = new URLSearchParams();
    if (params?.job_type) queryParams.append('job_type', params.job_type);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.content_id) queryParams.append('content_id', params.content_id.toString());
    if (params?.user_id) queryParams.append('user_id', params.user_id.toString());
    if (params?.skip !== undefined) queryParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined) queryParams.append('limit', params.limit.toString());

    const response = await fetch(`${API_BASE_URL}/ai/jobs?${queryParams.toString()}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch AI jobs');
    }

    const data: AIJob[] = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error fetching AI jobs:', error);
    throw error;
  }
};

/**
 * AI 작업 상세 조회
 */
export const getAIJob = async (jobId: number): Promise<AIJob> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const response = await fetch(`${API_BASE_URL}/ai/jobs/${jobId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch AI job');
    }

    const data: AIJob = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error fetching AI job:', error);
    throw error;
  }
};

/**
 * 숏폼 영상 생성 요청 (레거시 - createAIJob 사용 권장)
 */
export const generateVideo = async (request: GenerateVideoRequest): Promise<GenerateVideoResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    // AI 작업 생성
    const job = await createAIJob({
      job_type: 'SHORTS_GEN',
      content_id: request.contentId,
      episode_id: request.episodeId,
      input_text: request.textPrompt,
      input_metadata: {
        image_url: request.imageUrl,
        model_provider: request.modelProvider || 'nova_reel',
      },
      provider: request.modelProvider === 'stable_video' ? 'bedrock_stable_video' : 'bedrock_nova_reel',
    });

    return {
      jobId: job.id,
      status: job.status,
      message: 'AI 작업이 생성되었습니다.',
    };
  } catch (error: any) {
    console.error('Error generating video:', error);
    throw error;
  }
};

/**
 * 오디오 요약 생성 요청
 */
export const generateAudioSummary = async (contentId: number): Promise<GenerateVideoResponse> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    // AI 작업 생성
    const job = await createAIJob({
      job_type: 'SUMMARY_GEN',
      content_id: contentId,
      provider: 'bedrock_claude',
    });

    return {
      jobId: job.id,
      status: job.status,
      message: 'AI 작업이 생성되었습니다.',
    };
  } catch (error: any) {
    console.error('Error generating audio summary:', error);
    throw error;
  }
};
