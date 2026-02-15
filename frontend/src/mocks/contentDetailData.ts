export interface Episode {
  id: number;
  episodeNumber: number;
  title: string;
  isFree: boolean;
  viewCount: number;
  duration?: number; // 분 단위
  publishedAt: string;
}

export interface Review {
  id: number;
  userId: number;
  username: string;
  rating: number;
  content: string;
  createdAt: string;
  likeCount: number;
}

export interface ContentDetail {
  id: number;
  title: string;
  subtitle?: string;
  author: string;
  authorId: number;
  thumbnail: string;
  coverImage?: string;
  description: string;
  genres: string[];
  tags: string[];
  viewCount: number;
  likeCount: number;
  rating: number;
  ratingCount: number;
  isSubscribed: boolean;
  isLiked: boolean;
  totalEpisodes: number;
  status: 'ongoing' | 'completed' | 'suspended';
  ageRating: 'all' | '12' | '15' | '19';
  episodes: Episode[];
  reviews: Review[];
}

export const mockContentDetail: ContentDetail = {
  id: 1,
  title: '마법사의 귀환',
  subtitle: '전설이 다시 시작된다',
  author: '작가A',
  authorId: 1,
  thumbnail: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=600&fit=crop',
  coverImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1200&h=400&fit=crop',
  description: `천 년 전, 대마법사 아르카누스는 어둠의 군주와의 전쟁에서 승리했지만, 그 대가로 자신의 생명을 바쳤다. 
  
하지만 그의 영혼은 완전히 소멸하지 않았고, 천 년 후 평범한 고등학생의 몸에 환생하게 된다. 

과거의 기억과 마법을 되찾은 아르카누스는 현대 세계에서 다시 한 번 어둠의 세력과 맞서야 한다. 

하지만 이번에는 혼자가 아니다. 새로운 동료들과 함께, 그리고 과거의 적들까지 등장하며 복잡한 운명이 펼쳐진다.`,
  genres: ['판타지', '액션', '학원'],
  tags: ['환생', '마법', '강함', '복수'],
  viewCount: 125000,
  likeCount: 8500,
  rating: 4.8,
  ratingCount: 3200,
  isSubscribed: false,
  isLiked: false,
  totalEpisodes: 150,
  status: 'ongoing',
  ageRating: '15',
  episodes: [
    {
      id: 1,
      episodeNumber: 1,
      title: '프롤로그: 천 년의 잠',
      isFree: true,
      viewCount: 45000,
      duration: 15,
      publishedAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 2,
      episodeNumber: 2,
      title: '각성',
      isFree: true,
      viewCount: 38000,
      duration: 18,
      publishedAt: '2024-01-02T00:00:00Z',
    },
    {
      id: 3,
      episodeNumber: 3,
      title: '첫 번째 시험',
      isFree: false,
      viewCount: 32000,
      duration: 20,
      publishedAt: '2024-01-03T00:00:00Z',
    },
    {
      id: 4,
      episodeNumber: 4,
      title: '숨겨진 적',
      isFree: false,
      viewCount: 28000,
      duration: 22,
      publishedAt: '2024-01-04T00:00:00Z',
    },
    {
      id: 5,
      episodeNumber: 5,
      title: '동료들',
      isFree: false,
      viewCount: 25000,
      duration: 19,
      publishedAt: '2024-01-05T00:00:00Z',
    },
  ],
  reviews: [
    {
      id: 1,
      userId: 10,
      username: '독자A',
      rating: 5,
      content: '정말 재미있어요! 환생물 중에서도 최고입니다. 작가님의 문체도 좋고 스토리 전개도 탄탄해요.',
      createdAt: '2024-01-10T00:00:00Z',
      likeCount: 120,
    },
    {
      id: 2,
      userId: 11,
      username: '독자B',
      rating: 4,
      content: '좋은 작품이지만 가끔 설명이 너무 길어서 지루할 때가 있어요. 그래도 전체적으로는 추천합니다!',
      createdAt: '2024-01-09T00:00:00Z',
      likeCount: 85,
    },
    {
      id: 3,
      userId: 12,
      username: '독자C',
      rating: 5,
      content: '마법 배틀 장면이 정말 멋져요! 작화도 좋고 스토리도 흥미진진합니다.',
      createdAt: '2024-01-08T00:00:00Z',
      likeCount: 95,
    },
  ],
};
