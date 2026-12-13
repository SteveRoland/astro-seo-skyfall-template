import { defineCollection, reference } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const authors = defineCollection({
  loader: glob({ pattern: "**/*.json", base: "./src/content/authors" }),
  schema: z.object({
    name: z.string().min(1),
    role: z.string().min(1),
    bio: z.string().min(1),
    url: z.url().optional(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(2).max(120),
      description: z.string().min(10).max(260),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      author: reference("authors").default({ collection: "authors", id: "skyfall-editor" }),
      category: z.string().min(1).default("SEO 가이드"),
      tags: z.array(z.string().min(1)).default([]),
      /** true이면 프로덕션 빌드에서 HTML 생성, 목록, RSS, 사이트맵 모두 제외 */
      draft: z.boolean().default(false),
      /** true이면 HTML은 생성하되 robots noindex 출력 및 목록/RSS/사이트맵에서 제외 */
      noindex: z.boolean().default(false),
      /** noindex와 독립적으로 제어할 수 있는 nofollow 옵션 */
      nofollow: z.boolean().default(false),
      /** 원본 글이 외부 또는 다른 경로에 있을 때 지정하는 대표 URL */
      canonicalUrl: z.url().optional(),
      /** 본문 상단 및 공유에 사용할 로컬 이미지 (Astro Image 최적화 지원) */
      coverImage: image().optional(),
      coverAlt: z.string().optional(),
      /** 홈 상단 추천 카드 노출 여부 */
      featured: z.boolean().default(false),
    }),
});

export const collections = { authors, blog };
