export interface NavItem {
  label: string;
  href: string;
}

export interface SiteConfig {
  /** 사이트 브랜드명 (브라우저 탭 접미사, 로고, JSON-LD 등에 사용) */
  name: string;
  /** 홈 타이틀 기본값 */
  title: string;
  /** 기본 메타 설명 */
  description: string;
  /**
   * 배포 도메인 (단일 진실 원천)
   * 이 값 하나만 변경하면 astro.config, canonical, OG URL, sitemap, robots.txt, RSS에 모두 반영됩니다.
   */
  siteUrl: string;
  /** HTML lang 속성 */
  lang: string;
  /** Open Graph 및 날짜 포맷용 로캘 */
  locale: string;
  /** URL 끝 슬래시 정책 */
  trailingSlash: "always" | "never";
  /** public/ 기준 기본 공유 이미지 경로 (실제 파일이 존재해야 함) */
  defaultOgImage: string;
  /** 기본 공유 이미지 대체 텍스트 */
  defaultOgImageAlt: string;
  /** 기본 작성자 ID (src/content/authors/ 내 파일명) */
  defaultAuthorId: string;
  /** 상단 네비게이션 메뉴 */
  nav: NavItem[];
  /** 소셜 / 외부 링크 (선택) */
  social: {
    github?: string;
    x?: string;
    email?: string;
  };
  /** 배포 시 남아있으면 안 되는 금지 예시 도메인 목록 (선택적 검증용) */
  forbiddenDomains: string[];
}

export const SITE: SiteConfig = {
  name: "Skyfall SEO",
  title: "Skyfall SEO — 한국어 콘텐츠와 기술적 SEO에 집중한 Astro 블로그",
  description:
    "사용자는 좋은 글에 집중하고, 테마는 정확한 메타데이터·구조화 데이터·공개 정책을 책임지는 한국어 Astro SEO 블로그 템플릿입니다.",
  siteUrl: "https://your-domain.example.com",
  lang: "ko",
  locale: "ko-KR",
  trailingSlash: "always",
  defaultOgImage: "/og-default.png",
  defaultOgImageAlt: "Skyfall SEO 기본 공유 이미지",
  defaultAuthorId: "skyfall-editor",
  nav: [
    { label: "홈", href: "/" },
    { label: "블로그", href: "/blog/" },
    { label: "소개", href: "/about/" },
  ],
  social: {
    github: "https://github.com/your-username/your-blog",
    email: "hello@example.com",
  },
  forbiddenDomains: [
    "astro-seo-theme.vercel.app",
    "yourdomain.com",
    "my-site.example",
  ],
};
