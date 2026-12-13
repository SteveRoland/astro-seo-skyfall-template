---
title: "Canonical URL과 JSON-LD를 하나의 계산식으로 일치시키는 방법"
description: "중복 URL 신호를 줄이기 위해 canonical, og:url, BlogPosting JSON-LD가 동일한 절대 URL을 참조하도록 설계하는 패턴을 살펴봅니다."
pubDate: 2026-12-04
author: skyfall-editor
category: "아키텍처"
tags: ["Canonical", "JSON-LD", "구조화데이터", "Astro"]
---

정적 블로그에서 흔히 놓치는 부분 중 하나가 `<link rel="canonical">`, `og:url`, 그리고 `BlogPosting` JSON-LD의 `mainEntityOfPage` 주소가 미세하게 달라지는 현상입니다.

예를 들어 어떤 곳은 끝에 슬래시(`/`)가 붙고, 어떤 곳은 빠지거나, 외부 원본 글의 `canonicalUrl`을 지정했는데 JSON-LD에는 여전히 현재 블로그 경로가 들어가는 경우가 있습니다.

## 해결 방법: 메타데이터 계산 결과를 재사용하기

페이지 레이아웃에서 `resolveSeoMeta()` 함수를 한 번만 호출해 최종 `canonical`과 `ogImage` 절대 URL을 확정하고, 그 결과를 `<SeoHead />`와 `buildBlogPostingSchema()`에 그대로 전달합니다.

```ts
const resolvedSeo = resolveSeoMeta(seoInput);
const articleSchema = buildBlogPostingSchema({
  title: post.data.title,
  description: resolvedSeo.description,
  canonicalUrl: resolvedSeo.canonical,
  imageUrl: resolvedSeo.ogImage,
  publishedTime: post.data.pubDate,
  authorName,
});
```

## 안전한 JSON-LD 직렬화

`JSON.stringify()` 결과를 HTML `<script type="application/ld+json">`에 바로 넣으면, 본문이나 제목에 `</script>` 문자열이 포함될 때 HTML 파서가 스크립트 블록을 조기 종료할 위험이 있습니다.

따라서 `<` 문자를 `\u003c`로 치환하는 공통 직렬화 함수를 거치면 외부 CMS 데이터를 연동하더라도 안전하게 구조화 데이터를 출력할 수 있습니다.
