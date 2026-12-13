import { SITE } from "../config/site";

/**
 * 사이트의 trailingSlash 정책에 맞게 내부 경로를 정규화합니다.
 * 확장자가 있는 정적 리소스(예: /og-default.png, /rss.xml)에는 슬래시를 붙이지 않습니다.
 */
export function normalizePath(pathname: string): string {
  const trimmed = pathname.trim();
  if (!trimmed || trimmed === "/") {
    return "/";
  }

  const withLeadingSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const cleanPath = withLeadingSlash.replace(/\/{2,}/g, "/");

  // 파일 확장자가 있는 경로는 그대로 유지
  const lastSegment = cleanPath.split("/").pop() ?? "";
  if (lastSegment.includes(".")) {
    return cleanPath;
  }

  if (SITE.trailingSlash === "always") {
    return cleanPath.endsWith("/") ? cleanPath : `${cleanPath}/`;
  }

  return cleanPath.endsWith("/") ? cleanPath.slice(0, -1) : cleanPath;
}

/**
 * 블로그 글의 슬러그로부터 일관된 상대 URL 경로를 생성합니다.
 * 상세 페이지, 목록, RSS, JSON-LD 모두 이 함수를 공유합니다.
 */
export function getPostPath(slug: string): string {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, "");
  return normalizePath(`/blog/${cleanSlug}`);
}

/**
 * 상대 경로 또는 절대 URL을 SITE.siteUrl 기준의 절대 URL 문자열로 변환합니다.
 */
export function toAbsoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const base = SITE.siteUrl.endsWith("/") ? SITE.siteUrl : `${SITE.siteUrl}/`;
  const normalized = normalizePath(pathOrUrl);
  return new URL(normalized, base).toString();
}
