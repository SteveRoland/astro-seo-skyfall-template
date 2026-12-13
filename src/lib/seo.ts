import { SITE } from "../config/site";
import { toAbsoluteUrl } from "./urls";

export interface SeoInput {
  title?: string;
  description?: string;
  /** 현재 페이지의 상대 경로 (예: Astro.url.pathname) */
  pathname: string;
  /** 외부 원본 등 별도 대표 URL이 필요할 때만 지정 */
  canonicalUrl?: string;
  ogType?: "website" | "article";
  /** public/ 기준 경로 또는 절대 URL */
  ogImage?: string;
  ogImageAlt?: string;
  noindex?: boolean;
  nofollow?: boolean;
  publishedTime?: Date;
  modifiedTime?: Date;
  authorName?: string;
  tags?: string[];
}

export interface ResolvedSeo {
  title: string;
  description: string;
  canonical: string;
  robots: string | null;
  ogType: "website" | "article";
  ogLocale: string;
  ogImage: string;
  ogImageAlt: string;
  publishedIso?: string;
  modifiedIso?: string;
  authorName?: string;
  tags: string[];
}

export interface BreadcrumbItem {
  label: string;
  href: string;
}

/**
 * 페이지별 SEO 입력값을 SITE 기본값과 병합해 일관된 메타데이터로 정규화합니다.
 */
export function resolveSeoMeta(input: SeoInput): ResolvedSeo {
  const rawTitle = input.title?.trim();
  const title = !rawTitle
    ? SITE.title
    : rawTitle.includes(SITE.name)
      ? rawTitle
      : `${rawTitle} | ${SITE.name}`;

  const description = (input.description?.trim() || SITE.description).replace(/\s+/g, " ");
  const canonical = toAbsoluteUrl(input.canonicalUrl ?? input.pathname);

  const directives: string[] = [];
  if (input.noindex) directives.push("noindex");
  if (input.nofollow) directives.push("nofollow");
  const robots = directives.length > 0 ? directives.join(", ") : null;

  const ogImage = toAbsoluteUrl(input.ogImage || SITE.defaultOgImage);
  const ogImageAlt = input.ogImageAlt?.trim() || rawTitle || SITE.defaultOgImageAlt;

  return {
    title,
    description,
    canonical,
    robots,
    ogType: input.ogType ?? "website",
    ogLocale: SITE.locale.replace("-", "_"),
    ogImage,
    ogImageAlt,
    publishedIso: input.publishedTime?.toISOString(),
    modifiedIso: (input.modifiedTime ?? input.publishedTime)?.toISOString(),
    authorName: input.authorName,
    tags: input.tags ?? [],
  };
}

/**
 * JSON-LD를 HTML <script> 내부에 안전하게 삽입하기 위해 특수 문자를 이스케이프합니다.
 * </script> 종료 태그 주입이나 HTML 파싱 오류를 원천 방지합니다.
 */
export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function buildWebsiteSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: toAbsoluteUrl("/"),
    description: SITE.description,
    inLanguage: SITE.lang,
  };
}

export interface ArticleSchemaInput {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl: string;
  publishedTime: Date;
  modifiedTime?: Date;
  authorName: string;
  authorUrl?: string;
  tags?: string[];
}

export function buildBlogPostingSchema(input: ArticleSchemaInput): Record<string, unknown> {
  const author: Record<string, unknown> = {
    "@type": "Person",
    name: input.authorName,
  };
  if (input.authorUrl) {
    author.url = input.authorUrl;
  }

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title,
    description: input.description,
    url: input.canonicalUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": input.canonicalUrl,
    },
    image: [input.imageUrl],
    datePublished: input.publishedTime.toISOString(),
    dateModified: (input.modifiedTime ?? input.publishedTime).toISOString(),
    inLanguage: SITE.lang,
    author,
    publisher: {
      "@type": "Organization",
      name: SITE.name,
      url: toAbsoluteUrl("/"),
    },
    ...(input.tags && input.tags.length > 0 ? { keywords: input.tags.join(", ") } : {}),
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: toAbsoluteUrl(item.href),
    })),
  };
}
