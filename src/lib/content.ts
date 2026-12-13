import { getCollection, type CollectionEntry } from "astro:content";
import { getPostPath } from "./urls";

export type BlogEntry = CollectionEntry<"blog">;

/**
 * 프로덕션 빌드에서 공개 가능한 글인지 판별합니다.
 * - draft: true 제외
 * - 예약 발행(pubDate > 현재 시각) 제외
 */
export function isPublishedPost(post: BlogEntry, now = new Date()): boolean {
  if (post.data.draft) {
    return false;
  }
  if (post.data.pubDate.getTime() > now.getTime()) {
    return false;
  }
  return true;
}

/**
 * 검색엔진 색인 및 공개 목록/RSS/사이트맵에 노출할 글인지 판별합니다.
 * - 공개 상태이면서 noindex가 false인 글만 포함
 */
export function isIndexablePost(post: BlogEntry, now = new Date()): boolean {
  return isPublishedPost(post, now) && !post.data.noindex;
}

/**
 * 상세 HTML 페이지를 생성할 대상 글 목록을 최신순으로 반환합니다.
 * (draft 및 미래 예약 글은 프로덕션 빌드에서 제외, noindex 글은 HTML은 생성)
 */
export async function getPublishedPosts(now = new Date()): Promise<BlogEntry[]> {
  const posts = await getCollection("blog");
  return posts
    .filter((post) => isPublishedPost(post, now))
    .sort((a, b) => b.data.pubDate.getTime() - a.data.pubDate.getTime());
}

/**
 * 블로그 목록, 홈 최신 글, RSS 피드에 노출할 색인 허용 글 목록을 최신순으로 반환합니다.
 */
export async function getIndexablePosts(now = new Date()): Promise<BlogEntry[]> {
  const posts = await getPublishedPosts(now);
  return posts.filter((post) => !post.data.noindex);
}

/**
 * 한국어 날짜 문자열로 포맷합니다. (예: 2026년 12월 13일)
 */
export function formatKoreanDate(date: Date): string {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Seoul",
  }).format(date);
}

/**
 * 마크다운 본문 기준 대략적인 한국어 읽기 시간(분)을 계산합니다.
 */
export function estimateReadingMinutes(body: string | undefined): number {
  if (!body) return 1;
  const plain = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_~>\-\[\]()!]/g, " ")
    .trim();
  const charCount = plain.replace(/\s+/g, "").length;
  return Math.max(1, Math.ceil(charCount / 450));
}

/**
 * 글 목록에서 각 글의 경로를 가져오는 헬퍼
 */
export function getPostSlugPath(post: BlogEntry): string {
  return getPostPath(post.id);
}
