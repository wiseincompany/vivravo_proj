/**
 * 메인/카드/배너 등에서 사용하는 기본 placeholder 이미지 URL.
 * 외부 placeholder 서비스 대신 고정 URL 사용 (로드 실패 시 대체용).
 */
export const PLACEHOLDER_THUMBNAIL = 'https://picsum.photos/seed/vivravo/300/400';
export const PLACEHOLDER_BANNER = 'https://picsum.photos/seed/vivravo-banner/800/400';

/**
 * API에서 받은 이미지 URL이 비어있거나 유효하지 않으면 placeholder 반환.
 * 상대 경로(/uploads/...)는 그대로 반환 (프록시로 백엔드에서 제공).
 */
export const resolveImageUrl = (
  url: string | null | undefined,
  fallback: string = PLACEHOLDER_THUMBNAIL
): string => {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  if (!trimmed) return fallback;
  return trimmed;
};
