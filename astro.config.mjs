import fs from "node:fs";
import path from "node:path";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { SITE } from "./src/config/site";

/**
 * src/content/blog 에서 noindex: true 또는 draft: true 인 글 경로를 수집하여
 * 사이트맵에서 자동으로 제외합니다.
 */
function collectExcludedBlogPaths() {
  const excluded = new Set(["/404", "/404/"]);
  const blogDir = path.resolve("./src/content/blog");
  if (!fs.existsSync(blogDir)) return excluded;

  for (const entry of fs.readdirSync(blogDir, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(md|mdx)$/i.test(entry.name)) continue;
    const raw = fs.readFileSync(path.join(blogDir, entry.name), "utf8");
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) continue;
    const frontmatter = match[1];
    const isNoindex = /^\s*noindex\s*:\s*true\s*$/m.test(frontmatter);
    const isDraft = /^\s*draft\s*:\s*true\s*$/m.test(frontmatter);

    if (isNoindex || isDraft) {
      const slug = entry.name.replace(/\.(md|mdx)$/i, "");
      excluded.add(`/blog/${slug}`);
      excluded.add(`/blog/${slug}/`);
    }
  }

  return excluded;
}

const excludedSitemapPaths = collectExcludedBlogPaths();

export default defineConfig({
  site: SITE.siteUrl,
  output: "static",
  trailingSlash: SITE.trailingSlash,
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        return !excludedSitemapPaths.has(pathname);
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
