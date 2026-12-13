---
title: "[색인 제외 예시] 링크로만 공유하는 안내 문서"
description: "noindex: true가 적용된 페이지 예시입니다. 직접 URL로 접근할 수 있지만 검색엔진 색인, 블로그 목록, RSS, 사이트맵에서는 제외됩니다."
pubDate: 2026-12-09
author: skyfall-editor
category: "정책 예시"
tags: ["noindex"]
noindex: true
---

이 페이지는 `noindex: true` 정책을 확인하기 위한 샘플 문서입니다.

- 직접 URL(`/blog/noindex-preview-sample/`)로 접속하면 정상적으로 페이지를 볼 수 있습니다.
- `<meta name="robots" content="noindex">`가 자동으로 출력됩니다.
- 블로그 공개 목록, `rss.xml`, `sitemap`에서는 자동으로 제외됩니다.
