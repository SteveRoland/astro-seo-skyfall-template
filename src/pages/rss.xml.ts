import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { SITE } from "../config/site";
import { getIndexablePosts } from "../lib/content";
import { getPostPath } from "../lib/urls";

export const GET: APIRoute = async (context) => {
  const posts = await getIndexablePosts();

  return rss({
    title: SITE.name,
    description: SITE.description,
    site: context.site ?? SITE.siteUrl,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: getPostPath(post.id),
      categories: [post.data.category, ...post.data.tags],
    })),
    customData: `<language>${SITE.locale.toLowerCase()}</language>`,
  });
};
