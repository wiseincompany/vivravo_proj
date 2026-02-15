/**
 * 앱 전체에서 사용하는 라우트 경로 상수
 * 회원가입, 푸터 등 여러 곳에서 동일한 이용약관/개인정보처리방침 페이지로 연결
 */
export const ROUTES = {
  TERMS: '/terms',
  PRIVACY: '/privacy',
  YOUTH_PROTECTION: '/youth-protection',
  SIGNUP: '/signup',
  LOGIN: '/login',
  FIND_ID: '/find-id',
  FIND_PASSWORD: '/find-password',
  RESET_PASSWORD: '/reset-password',
  HOME: '/',
} as const;
