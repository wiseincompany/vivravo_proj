export interface Content {
  id: number;
  title: string;
  author: string;
  thumbnail: string;
  tags: string[];
  viewCount: number;
  likeCount: number;
  rating: number;
  isNew?: boolean;
  isHot?: boolean;
}

export interface Banner {
  id: number;
  title: string;
  description: string;
  image: string;
  link: string;
}

export interface AudioContent {
  id: number;
  title: string;
  duration: string;
  thumbnail?: string;
}

export interface CurationColumn {
  title: string;
  contents: AudioContent[];
}

export interface ShortsVideo {
  id: number;
  title: string;
  thumbnail: string;
  contentId: number;
  duration?: string;
}

export interface Episode {
  id: number;
  episodeNumber: number;
  title: string;
  contentId: number;
}

export interface Playlist {
  id: number;
  title: string;
  episodes: Episode[];
}

export interface RecentContent {
  id: number;
  contentId: number;
  episodeNumber: number;
  title: string;
  contentType: 'audiobook' | 'novel';
  thumbnail?: string;
}

export interface HomeData {
  banners: Banner[];
  popularContents: Content[];
  newContents: Content[];
  aiCuratedContents: Content[];
  aiCurationColumns: CurationColumn[];
  aiShortsVideos: ShortsVideo[];
  playlists: Playlist[];
  recentContents: RecentContent[];
}

export const homeData: HomeData = {
  banners: [
    {
      id: 1,
      title: "혼불 네번째 밤",
      description: "오디오북 : 홍블 네번째 방",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=400&fit=crop",
      link: "/content/1",
    },
    {
      id: 2,
      title: "맨해튼 로맨스 PART.1",
      description: "(일반판) 맨해튼 로맨스 PART1",
      image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&h=400&fit=crop",
      link: "/content/2",
    },
  ],
  popularContents: [
    {
      id: 1,
      title: "글 안쓰는 천재작가",
      author: "작가A",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
      tags: ["판타지", "액션"],
      viewCount: 125000,
      likeCount: 8500,
      rating: 4.8,
      isHot: true,
    },
    {
      id: 2,
      title: "탑스타 여배우와 하룻밤을 보냈다",
      author: "작가B",
      thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
      tags: ["로맨스"],
      viewCount: 98000,
      likeCount: 7200,
      rating: 4.7,
      isHot: true,
    },
    {
      id: 3,
      title: "방구석 재민이",
      author: "작가C",
      thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
      tags: ["일상", "코미디"],
      viewCount: 87000,
      likeCount: 6500,
      rating: 4.6,
    },
    {
      id: 4,
      title: "전지적 독자시점",
      author: "작가D",
      thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
      tags: ["판타지", "액션"],
      viewCount: 76000,
      likeCount: 5800,
      rating: 4.5,
    },
    {
      id: 5,
      title: "표절의혹",
      author: "작가E",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
      tags: ["드라마"],
      viewCount: 68000,
      likeCount: 5200,
      rating: 4.4,
    },
  ],
  newContents: [
    {
      id: 6,
      title: "1초들고 시작하는 과학고 회귀생활",
      author: "작가F",
      thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
      tags: ["판타지", "학원"],
      viewCount: 12000,
      likeCount: 850,
      rating: 4.3,
      isNew: true,
    },
    {
      id: 7,
      title: "이세계 영주가 밥을 잘먹임",
      author: "작가G",
      thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
      tags: ["판타지", "이세계"],
      viewCount: 9800,
      likeCount: 720,
      rating: 4.2,
      isNew: true,
    },
    {
      id: 8,
      title: "조선왕자가 미국 갔다 안돌아옴",
      author: "작가H",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
      tags: ["판타지", "역사"],
      viewCount: 8700,
      likeCount: 650,
      rating: 4.1,
      isNew: true,
    },
    {
      id: 9,
      title: "무한 방치보상으로 초월급 헌터",
      author: "작가I",
      thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
      tags: ["판타지", "액션"],
      viewCount: 7600,
      likeCount: 580,
      rating: 4.0,
      isNew: true,
    },
    {
      id: 10,
      title: "대심해의 크라켄이 되었다",
      author: "작가J",
      thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
      tags: ["판타지", "모험"],
      viewCount: 6800,
      likeCount: 520,
      rating: 3.9,
      isNew: true,
    },
  ],
  aiCuratedContents: [
    {
      id: 11,
      title: "AI 추천: 당신을 위한 특별한 이야기",
      author: "작가K",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
      tags: ["AI추천", "판타지"],
      viewCount: 45000,
      likeCount: 3200,
      rating: 4.7,
    },
    {
      id: 12,
      title: "AI 큐레이션: 감동적인 로맨스",
      author: "작가L",
      thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
      tags: ["AI추천", "로맨스"],
      viewCount: 38000,
      likeCount: 2800,
      rating: 4.6,
    },
    {
      id: 13,
      title: "AI가 선택한 베스트",
      author: "작가M",
      thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=400&fit=crop",
      tags: ["AI추천", "액션"],
      viewCount: 32000,
      likeCount: 2400,
      rating: 4.5,
    },
    {
      id: 14,
      title: "개인화 추천 콘텐츠",
      author: "작가N",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop",
      tags: ["AI추천", "SF"],
      viewCount: 28000,
      likeCount: 2100,
      rating: 4.4,
    },
    {
      id: 15,
      title: "AI 알고리즘 추천",
      author: "작가O",
      thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=400&fit=crop",
      tags: ["AI추천", "판타지"],
      viewCount: 25000,
      likeCount: 1900,
      rating: 4.3,
    },
  ],
  aiCurationColumns: [
    {
      title: "초등학생 독서 습관 잡아줄 유쾌한 책",
      contents: [
        {
          id: 1,
          title: "구장한 구드래곤",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
        },
        {
          id: 2,
          title: "1일 1페이지, 세상에서 가장 짧은 심리",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=100&h=100&fit=crop",
        },
        {
          id: 3,
          title: "생각이 너무 많은 나에게",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=100&h=100&fit=crop",
        },
      ],
    },
    {
      title: "출근길 아침 10분 영어 루틴",
      contents: [
        {
          id: 4,
          title: "사랑하게 된거야, 너를",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
        },
        {
          id: 5,
          title: "분명히 쉬운 단어로 1분 영어 말하기",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=100&h=100&fit=crop",
        },
        {
          id: 6,
          title: "나혼자 영어회화 훈련",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=100&h=100&fit=crop",
        },
      ],
    },
    {
      title: "출근길 아침 10분 영어 루틴",
      contents: [
        {
          id: 7,
          title: "사랑하게 된거야, 너를",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
        },
        {
          id: 8,
          title: "분명히 쉬운 단어로 1분 영어 말하기",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=100&h=100&fit=crop",
        },
        {
          id: 9,
          title: "나혼자 영어회화 훈련",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=100&h=100&fit=crop",
        },
      ],
    },
    {
      title: "초등학생 독서 습관 잡아줄 유쾌한 책",
      contents: [
        {
          id: 10,
          title: "구장한 구드래곤",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
        },
        {
          id: 11,
          title: "1일 1페이지, 세상에서 가장 짧은 심리",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=100&h=100&fit=crop",
        },
        {
          id: 12,
          title: "생각이 너무 많은 나에게",
          duration: "01:00",
          thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=100&h=100&fit=crop",
        },
      ],
    },
  ],
  aiShortsVideos: [
    {
      id: 1,
      title: "글 안쓰는 천재작가",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=600&fit=crop",
      contentId: 1,
      duration: "01:30",
    },
    {
      id: 2,
      title: "글 안쓰는 천재작가",
      thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=400&h=600&fit=crop",
      contentId: 1,
      duration: "01:30",
    },
    {
      id: 3,
      title: "글 안쓰는 천재작가",
      thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=600&fit=crop",
      contentId: 1,
      duration: "01:30",
    },
  ],
  playlists: [
    {
      id: 1,
      title: "1분영어 말하기",
      episodes: [
        { id: 1, episodeNumber: 10, title: "에피소드 10", contentId: 1 },
        { id: 2, episodeNumber: 11, title: "에피소드 11", contentId: 1 },
        { id: 3, episodeNumber: 12, title: "에피소드 12", contentId: 1 },
        { id: 4, episodeNumber: 13, title: "에피소드 13", contentId: 1 },
      ],
    },
    {
      id: 2,
      title: "아무것도 하지 않으면 아무것...",
      episodes: [
        { id: 5, episodeNumber: 7, title: "에피소드 7", contentId: 2 },
        { id: 6, episodeNumber: 8, title: "에피소드 8", contentId: 2 },
        { id: 7, episodeNumber: 9, title: "에피소드 9", contentId: 2 },
        { id: 8, episodeNumber: 10, title: "에피소드 10", contentId: 2 },
      ],
    },
    {
      id: 3,
      title: "아무것도 하지 않으면 아무것...",
      episodes: [
        { id: 9, episodeNumber: 7, title: "에피소드 7", contentId: 2 },
        { id: 10, episodeNumber: 8, title: "에피소드 8", contentId: 2 },
        { id: 11, episodeNumber: 9, title: "에피소드 9", contentId: 2 },
        { id: 12, episodeNumber: 10, title: "에피소드 10", contentId: 2 },
      ],
    },
    {
      id: 4,
      title: "1분영어 말하기",
      episodes: [
        { id: 13, episodeNumber: 10, title: "에피소드 10", contentId: 1 },
        { id: 14, episodeNumber: 11, title: "에피소드 11", contentId: 1 },
        { id: 15, episodeNumber: 12, title: "에피소드 12", contentId: 1 },
        { id: 16, episodeNumber: 13, title: "에피소드 13", contentId: 1 },
      ],
    },
  ],
  recentContents: [
    {
      id: 1,
      contentId: 1,
      episodeNumber: 12,
      title: "누구란 질문엔 답이 없다/하편",
      contentType: "audiobook",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=200&fit=crop",
    },
    {
      id: 2,
      contentId: 2,
      episodeNumber: 12,
      title: "미래를 보는 정치인 강도준",
      contentType: "audiobook",
      thumbnail: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=300&h=200&fit=crop",
    },
    {
      id: 3,
      contentId: 3,
      episodeNumber: 12,
      title: "아무것도 하지 않으면 아무것도 달라지지 않는다",
      contentType: "novel",
      thumbnail: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=200&fit=crop",
    },
    {
      id: 4,
      contentId: 3,
      episodeNumber: 12,
      title: "아무것도 하지 않으면 아무것도 달라지지 않는다",
      contentType: "novel",
      thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=200&fit=crop",
    },
  ],
};
