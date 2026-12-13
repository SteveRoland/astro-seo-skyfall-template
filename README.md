# astro-seo-skyfall

한국어 콘텐츠 가독성과 **기술적 SEO 정확성**에 집중한 무료 Astro 7 정적 블로그 템플릿입니다.

> **핵심 원칙**: 사용자는 콘텐츠를 쓰고, 테마는 그 콘텐츠를 알맞은 HTML 태그·구조화 데이터·URL·공개 정책으로 정확히 전달합니다.

## 주요 특징

- **단일 진실 원천 (SSOT)**: `src/config/site.ts` 한 곳에서 도메인, 사이트명, 언어, 기본 OG 이미지를 관리하며 `astro.config.mjs`, `canonical`, `robots.txt`, `rss.xml`, `sitemap`, `JSON-LD`에 모두 자동 반영됩니다.
- **명확한 공개·색인 정책**: `공개`, `초안(draft)`, `색인 제외(noindex)`, `예약 발행` 상태를 공통 필터로 일관되게 처리합니다.
- **배포 전 자동 SEO 검증**: `npm run verify` 명령으로 타입 검사(`astro check`), 프로덕션 빌드, 그리고 `dist/` 산출물의 SEO 무결성(중복 타이틀, 누락된 OG 이미지, 초안 유출, `noindex`-사이트맵 충돌, JSON-LD 파싱 등)을 자동 검증합니다.
- **Warm Editorial 한국어 디자인**: 따뜻한 크림(`#fff9f2`) · 플럼 차콜(`#322633`) · 크림슨 로즈(`#d62e4a`) 라이트/다크 테마와 Pretendard 기반 한국어 타이포그래피(`word-break: keep-all`, `70ch` 본문 폭)를 제공합니다.
- **최소 JavaScript**: React 등 무거운 UI 런타임 없이 순수 정적 HTML과 경량 다크모드 스크립트만으로 동작합니다.

## 요구 사항

- **Node.js**: `>= 22.0.0`
- **Astro**: `^7.5.1`

## 빠른 시작

```bash
# 1. 의존성 설치
npm install

# 2. 로컬 개발 서버 실행
npm run dev

# 3. 타입 검사 + 빌드 + 자동 SEO 검증
npm run verify
```

## 사이트 설정 변경 (필수)

배포 전 `src/config/site.ts`에서 본인 사이트 정보만 수정하면 됩니다.

```ts
export const SITE: SiteConfig = {
  name: "내 블로그 이름",
  title: "내 블로그 이름 — 한 줄 소개",
  description: "블로그의 기본 설명을 입력하세요.",
  siteUrl: "https://your-domain.kr",
  lang: "ko",
  locale: "ko-KR",
  trailingSlash: "always",
  defaultOgImage: "/og-default.png",
  // ...
};
```

- 기본 공유 이미지는 `public/og-default.png` 파일을 교체하면 됩니다.
- 색상 테마는 `src/styles/tokens.css`의 CSS 변수를 수정해 손쉽게 커스터마이징할 수 있습니다.

## 새 글 작성 방법

`src/content/blog/` 폴더에 `.md` 또는 `.mdx` 파일을 추가합니다.

```markdown
---
title: "글 제목을 입력하세요"
description: "검색 결과와 공유 카드에 표시될 요약 설명입니다."
pubDate: 2026-12-13
author: skyfall-editor
category: "SEO 가이드"
tags: ["Astro", "SEO"]
draft: false
noindex: false
featured: false
---

여기에 본문을 작성합니다.
```

### 공개 및 색인 정책

| 상태 | 상세 HTML 생성 | 목록 / RSS | 사이트맵 |
| --- | :---: | :---: | :---: |
| 기본 공개 | 생성 | 포함 | 포함 |
| `draft: true` | **미생성** | 제외 | 제외 |
| `noindex: true` | 생성 (`noindex` 출력) | 제외 | **제외** |
| 미래 날짜 `pubDate` | 빌드 시점 미생성 | 제외 | 제외 |

## 웹에서 글쓰기 (Pages CMS 연동)

이 템플릿은 최상단에 `.pages.yml` 설정 파일이 포함되어 있어, DB나 서버 없이도 **무료 웹 에디터**를 바로 연결할 수 있습니다.

1. 이 저장소를 본인 GitHub 계정에 푸시합니다.
2. [app.pagescms.org](https://app.pagescms.org)에 GitHub 계정으로 로그인하고 저장소를 선택합니다.
3. `.pages.yml`에 정의된 **블로그 글 / 작성자** 메뉴가 자동으로 생성되며, 웹에서 글을 작성해 저장하면 GitHub에 `.md` 파일이 커밋되고 Cloudflare Pages가 자동 배포합니다.

## Cloudflare 무료 배포 (Workers / Pages)

이 템플릿에는 `wrangler.jsonc`와 `public/_headers`가 포함되어 있어 Cloudflare 무료 티어에서 바로 배포할 수 있습니다.

1. Cloudflare 대시보드 → **Workers & Pages** → **Create** → GitHub 저장소를 연결합니다.
2. 빌드 설정을 아래와 같이 입력합니다.
   - **Workers(최신 기본 화면)**:
     - **Build command**: `npm run verify`
     - **Deploy command**: `npx wrangler deploy`
     - **Environment variable**: `NODE_VERSION` = `22`
   - **Pages(기존 화면)**:
     - **Build command**: `npm run verify`
     - **Build output directory**: `dist`
     - **Environment variable**: `NODE_VERSION` = `22`
3. 배포 후 발급된 도메인(또는 커스텀 도메인)을 `src/config/site.ts`의 `siteUrl`에 입력하고 푸시하면 `canonical`, `robots.txt`, `rss.xml`, `sitemap`이 모두 실제 도메인으로 자동 갱신됩니다.

## 스크립트 안내

- `npm run dev` — 로컬 개발 서버 실행
- `npm run check` — `astro check` 타입 및 템플릿 검사
- `npm run build` — 정적 사이트 프로덕션 빌드 (`dist/`)
- `npm run verify:seo` — 빌드된 `dist/` 산출물 SEO 자동 검증
- `npm run verify` — `check` → `build` → `verify:seo` 일괄 실행
- `npm run preview` — 빌드된 결과물 로컬 미리보기

## 라이선스

이 프로젝트는 **MIT License**로 배포됩니다. 자세한 내용은 [LICENSE](./LICENSE) 파일을 참고하세요.
