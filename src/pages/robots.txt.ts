import type { APIRoute } from "astro";
import { toAbsoluteUrl } from "../lib/urls";

export const GET: APIRoute = () => {
  const sitemapUrl = toAbsoluteUrl("/sitemap-index.xml");
  const body = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${sitemapUrl}`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
};
