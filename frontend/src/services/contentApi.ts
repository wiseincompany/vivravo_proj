// Vite 프록시를 통해 /api로 시작하는 요청이 자동으로 백엔드로 전달됨
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface ApiResponse<T> {
  data?: T;
  message?: string;
}

export interface ApiError {
  message: string;
  status: number;
}

// 콘텐츠 관련 인터페이스
export interface Episode {
  id: number;
  content_id: number;
  episode_number: number;
  title: string;
  subtitle?: string;
  content_text?: string;
  audio_url?: string;
  video_url?: string;
  thumbnail_url?: string;
  is_free: boolean;
  price?: number;
  duration?: number;
  view_count: number;
  like_count: number;
  is_published: boolean;
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Content {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  thumbnail_url?: string;
  cover_image_url?: string;
  content_type: string;
  author_name: string;
  narrator_name?: string;  // 성우명 (오디오북용)
  publisher?: string;  // 출판사
  author_id?: number;
  status: string;
  age_rating: string;
  is_premium: boolean;
  first_episode_free: boolean;
  view_count: number;
  like_count: number;
  rating: number;
  rating_count: number;
  total_episodes: number;
  word_count?: number;
  estimated_duration?: number;
  genres: Genre[];
  tags: Tag[];
  episodes?: Episode[]; // 선택적 필드
  created_at: string;
  updated_at: string;
  published_at?: string;
}

export interface Genre {
  id: number;
  name: string;
  name_en?: string;
  description?: string;
  created_at: string;
}

export interface Tag {
  id: number;
  name: string;
  created_at: string;
}

export interface ContentCreateRequest {
  title: string;
  subtitle?: string;
  description?: string;
  content_type: string;
  author_name: string;
  author_id?: number;
  age_rating?: string;
  is_premium?: boolean;
  first_episode_free?: boolean;
  genre_ids?: number[];
  tag_ids?: number[];
}

export interface ContentUpdateRequest {
  title?: string;
  subtitle?: string;
  description?: string;
  narrator_name?: string;  // 성우명 (오디오북용)
  status?: string;
  age_rating?: string;
  is_premium?: boolean;
  first_episode_free?: boolean;
  genre_ids?: number[];
  tag_ids?: number[];
}

/**
 * 콘텐츠 목록 조회 (USER-REQ-005, USER-REQ-008)
 */
export const getContents = async (params?: {
  content_type?: string;
  status?: string;
  sort?: string; // 'latest' | 'popular'
  genre?: number; // 장르 ID
  search?: string; // 검색 키워드
  skip?: number;
  limit?: number;
}): Promise<Content[]> => {
  try {
    const token = localStorage.getItem('access_token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const queryParams = new URLSearchParams();
    if (params?.content_type) queryParams.append('content_type', params.content_type);
    if (params?.status) queryParams.append('status', params.status);
    if (params?.sort) queryParams.append('sort', params.sort);
    if (params?.genre !== undefined) queryParams.append('genre', params.genre.toString());
    if (params?.search) queryParams.append('search', params.search);
    if (params?.skip !== undefined) queryParams.append('skip', params.skip.toString());
    if (params?.limit !== undefined) queryParams.append('limit', params.limit.toString());

    // FastAPI trailing slash 필수 (307 리다이렉트 방지)
    const queryString = queryParams.toString();
    const url = `${API_BASE_URL}/contents/${queryString ? '?' + queryString : ''}`;
    const response = await fetch(url, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch contents');
    }

    const data: Content[] = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error fetching contents:', error);
    throw error;
  }
};

export interface LatestEpisodeInfo {
  episode_number: number;
  title: string;
  updated_at: string;
}

export interface ContentAdminItem extends Content {
  latest_episode?: LatestEpisodeInfo;
}

export interface ContentListResponse {
  items: Content[];
  total: number;
}

/**
 * 관리자용 콘텐츠 목록 (페이지네이션, total 포함)
 */
export const getContentsForAdmin = async (params?: {
  content_type?: string;
  status?: string;
  search?: string;
  skip?: number;
  limit?: number;
}): Promise<{ items: ContentAdminItem[]; total: number }> => {
  const token = localStorage.getItem('access_token');
  if (!token) {
    throw new Error('No access token');
  }

  const queryParams = new URLSearchParams();
  if (params?.content_type) queryParams.append('content_type', params.content_type);
  if (params?.status) queryParams.append('status', params.status);
  if (params?.search) queryParams.append('search', params.search);
  if (params?.skip != null) queryParams.append('skip', params.skip.toString());
  if (params?.limit != null) queryParams.append('limit', params.limit.toString());

  const queryString = queryParams.toString();
  const url = `${API_BASE_URL}/contents/admin${queryString ? '?' + queryString : ''}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to fetch contents');
  }

  return response.json();
};

/**
 * 콘텐츠 삭제 (관리자 전용)
 */
export const deleteContent = async (contentId: number): Promise<void> => {
  const token = localStorage.getItem('access_token');
  if (!token) {
    throw new Error('No access token');
  }

  const response = await fetch(`${API_BASE_URL}/contents/${contentId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || '콘텐츠 삭제에 실패했습니다.');
  }
};

/**
 * 콘텐츠 상세 정보 조회
 */
export const getContentDetail = async (contentId: number): Promise<Content> => {
  try {
    const token = localStorage.getItem('access_token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/contents/${contentId}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch content: ${response.statusText}`);
    }

    const data: Content = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching content detail:', error);
    throw error;
  }
};

/**
 * 콘텐츠 생성 (파일 업로드 포함)
 */
export const createContent = async (
  formData: FormData
): Promise<Content> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const response = await fetch(`${API_BASE_URL}/contents/`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        // FormData를 사용할 때는 Content-Type을 설정하지 않음 (브라우저가 자동으로 설정)
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to create content');
    }

    const data: Content = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error creating content:', error);
    throw error;
  }
};

/**
 * 콘텐츠 수정
 * FormData를 받아 이미지 파일 업로드를 지원합니다.
 */
export const updateContent = async (
  contentId: number,
  updateData: ContentUpdateRequest | FormData
): Promise<Content> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const isFormData = updateData instanceof FormData;
    const headers: HeadersInit = {
      'Authorization': `Bearer ${token}`,
    };

    // FormData가 아닌 경우에만 Content-Type 설정
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const body = isFormData ? updateData : JSON.stringify(updateData);

    const response = await fetch(`${API_BASE_URL}/contents/${contentId}`, {
      method: 'PUT',
      headers,
      body,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to update content');
    }

    const data: Content = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error updating content:', error);
    throw error;
  }
};

/**
 * 콘텐츠 좋아요 토글
 */
export const toggleContentLike = async (contentId: number): Promise<boolean> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/contents/${contentId}/like/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to toggle like: ${response.statusText}`);
    }

    const data: ApiResponse<{ isLiked: boolean }> = await response.json();
    return data.data?.isLiked || false;
  } catch (error) {
    console.error('Error toggling like:', error);
    throw error;
  }
};

/**
 * 콘텐츠 구독 토글
 */
export const toggleContentSubscribe = async (contentId: number): Promise<boolean> => {
  try {
    const token = localStorage.getItem('access_token');
    const response = await fetch(`${API_BASE_URL}/contents/${contentId}/subscribe/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to toggle subscribe: ${response.statusText}`);
    }

    const data: ApiResponse<{ isSubscribed: boolean }> = await response.json();
    return data.data?.isSubscribed || false;
  } catch (error) {
    console.error('Error toggling subscribe:', error);
    throw error;
  }
};

/**
 * 에피소드 목록 조회
 */
export const getEpisodes = async (contentId: number): Promise<Episode[]> => {
  try {
    const token = localStorage.getItem('access_token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/contents/${contentId}/episodes/`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch episodes: ${response.statusText}`);
    }

    const data: Episode[] = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching episodes:', error);
    throw error;
  }
};

export interface EpisodeCreateRequest {
  episode_number: number;
  title: string;
  subtitle?: string;
  content_text?: string;
  is_free?: boolean;
  price?: number;
  audio_file?: File;
  thumbnail?: File;
  content_file?: File; // 웹소설 파일 (txt, hwp, doc, docx, pdf, epub)
}

/**
 * 에피소드 생성
 */
export const createEpisode = async (
  contentId: number,
  episodeData: EpisodeCreateRequest
): Promise<Episode> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const formData = new FormData();
    formData.append('episode_number', episodeData.episode_number.toString());
    formData.append('title', episodeData.title);
    if (episodeData.subtitle) formData.append('subtitle', episodeData.subtitle);
    if (episodeData.content_text) formData.append('content_text', episodeData.content_text);
    formData.append('is_free', (episodeData.is_free ?? false).toString());
    formData.append('price', (episodeData.price ?? 0).toString());
    
    if (episodeData.content_file) {
      formData.append('content_file', episodeData.content_file);
    }
    if (episodeData.audio_file) {
      formData.append('audio_file', episodeData.audio_file);
    }
    if (episodeData.thumbnail) {
      formData.append('thumbnail', episodeData.thumbnail);
    }

    const response = await fetch(`${API_BASE_URL}/contents/${contentId}/episodes`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to create episode');
    }

    const data: Episode = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error creating episode:', error);
    throw error;
  }
};

/**
 * 에피소드 삭제
 */
export const deleteEpisode = async (
  contentId: number,
  episodeId: number
): Promise<void> => {
  try {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No access token');
    }

    const response = await fetch(`${API_BASE_URL}/contents/${contentId}/episodes/${episodeId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to delete episode');
    }
  } catch (error: any) {
    console.error('Error deleting episode:', error);
    throw error;
  }
};
