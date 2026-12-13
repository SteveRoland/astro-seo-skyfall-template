import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const BLOG_DIR = path.join(ROOT, "src", "content", "blog");
const SITE_CONFIG_PATH = path.join(ROOT, "src", "config", "site.ts");

const errors = [];
const checks = [];

function fail(msg) {
  errors.push(msg);
}

function pass(msg) {
  checks.push(msg);
}

function readSiteConfigMeta() {
  const src = fs.readFileSync(SITE_CONFIG_PATH, "utf8");
  const siteUrlMatch = src.match(/siteUrl:\s*["']([^"']+)["']/);
  const langMatch = src.match(/lang:\s*["']([^"']+)["']/);
  const forbiddenMatch = src.match(/forbiddenDomains:\s*\[([\s\S]*?)\]/);

  const siteUrl = (siteUrlMatch?.[1] ?? "").replace(/\/+$/, "");
  const lang = langMatch?.[1] ?? "ko";
  const forbiddenDomains = forbiddenMatch
    ? [...forbiddenMatch[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1])
    : [];

  return { siteUrl, lang, forbiddenDomains };
}

function walkFiles(dir, predicate, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, predicate, acc);
    } else if (predicate(full)) {
      acc.push(full);
    }
  }
  return acc;
}

function urlToDistFile(urlStr) {
  let pathname;
  try {
    pathname = new URL(urlStr).pathname;
  } catch {
    pathname = urlStr;
  }

  const clean = decodeURIComponent(pathname).replace(/^\/+/, "");
  if (!clean) {
    return path.join(DIST, "index.html");
  }

  const direct = path.join(DIST, clean);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
    return direct;
  }

  const indexFile = path.join(DIST, clean, "index.html");
  if (fs.existsSync(indexFile)) {
    return indexFile;
  }

  const htmlFile = path.join(DIST, `${clean.replace(/\/+$/, "")}.html`);
  if (fs.existsSync(htmlFile)) {
    return htmlFile;
  }

  return null;
}

function collectContentPolicies() {
  const drafts = [];
  const noindexes = [];
  if (!fs.existsSync(BLOG_DIR)) return { drafts, noindexes };

  for (const entry of fs.readdirSync(BLOG_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(md|mdx)$/i.test(entry.name)) continue;
    const raw = fs.readFileSync(path.join(BLOG_DIR, entry.name), "utf8");
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) continue;
    const fm = match[1];
    const slug = entry.name.replace(/\.(md|mdx)$/i, "");
    if (/^\s*draft\s*:\s*true\s*$/m.test(fm)) {
      drafts.push(slug);
    } else if (/^\s*noindex\s*:\s*true\s*$/m.test(fm)) {
      noindexes.push(slug);
    }
  }
  return { drafts, noindexes };
}

function getAttr(tag, attrName) {
  const regex = new RegExp(`${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i");
  const match = tag.match(regex);
  return match ? (match[1] ?? match[2] ?? "") : null;
}

function main() {
  if (!fs.existsSync(DIST)) {
    console.error("❌ dist/ 폴더가 없습니다. 먼저 `npm run build`를 실행해 주세요.");
    process.exit(1);
  }

  const { siteUrl, lang, forbiddenDomains } = readSiteConfigMeta();
  if (!siteUrl) {
    fail("src/config/site.ts 에서 siteUrl 을 읽지 못했습니다.");
  }

  const { drafts, noindexes } = collectContentPolicies();

  // 1. 핵심 정적 산출물 존재 확인
  const robotsPath = path.join(DIST, "robots.txt");
  const rssPath = path.join(DIST, "rss.xml");
  const sitemapIndexPath = path.join(DIST, "sitemap-index.xml");
  const sitemapFiles = walkFiles(DIST, (f) => /sitemap-\d+\.xml$/i.test(f));

  if (!fs.existsSync(robotsPath)) fail("dist/robots.txt 가 생성되지 않았습니다.");
  if (!fs.existsSync(rssPath)) fail("dist/rss.xml 이 생성되지 않았습니다.");
  if (!fs.existsSync(sitemapIndexPath)) fail("dist/sitemap-index.xml 이 생성되지 않았습니다.");
  if (sitemapFiles.length === 0) fail("dist/sitemap-0.xml 등 사이트맵 파일이 생성되지 않았습니다.");

  const robotsTxt = fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, "utf8") : "";
  const rssXml = fs.existsSync(rssPath) ? fs.readFileSync(rssPath, "utf8") : "";
  const sitemapXmlAll = sitemapFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");

  // 2. robots.txt 도메인 일치 확인
  const expectedSitemapLine = `Sitemap: ${siteUrl}/sitemap-index.xml`;
  if (!robotsTxt.includes(expectedSitemapLine)) {
    fail(`robots.txt 에 예상 Sitemap 경로가 없습니다. 기대값: "${expectedSitemapLine}"`);
  } else {
    pass("robots.txt Sitemap URL이 site.ts 도메인과 일치함");
  }

  // 3. HTML 전체 검사
  const htmlFiles = walkFiles(DIST, (f) => f.endsWith(".html"));
  const seenTitles = new Map();

  for (const file of htmlFiles) {
    const rel = path.relative(DIST, file);
    const html = fs.readFileSync(file, "utf8");

    // 금지 도메인 잔존 확인
    for (const domain of forbiddenDomains) {
      if (html.includes(domain)) {
        fail(`${rel}: 금지된 데모 도메인("${domain}")이 남아 있습니다.`);
      }
    }

    // <html lang="...">
    const htmlTag = html.match(/<html\b[^>]*>/i)?.[0] ?? "";
    const htmlLang = getAttr(htmlTag, "lang");
    if (htmlLang !== lang) {
      fail(`${rel}: <html lang="${htmlLang}"> (기대값: "${lang}")`);
    }

    // <title>
    const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
    if (!title) {
      fail(`${rel}: <title>이 비어 있습니다.`);
    } else if (rel !== "404.html") {
      if (seenTitles.has(title)) {
        fail(`${rel}: <title>이 ${seenTitles.get(title)} 페이지와 중복됩니다 ("${title}").`);
      }
      seenTitles.set(title, rel);
    }

    // <meta name="description">
    const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
    const descTag = metaTags.find((t) => getAttr(t, "name")?.toLowerCase() === "description");
    const description = descTag ? (getAttr(descTag, "content") ?? "").trim() : "";
    if (!description) {
      fail(`${rel}: <meta name="description">이 비어 있습니다.`);
    }

    // <link rel="canonical">
    const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];
    const canonicalTag = linkTags.find((t) => getAttr(t, "rel")?.toLowerCase() === "canonical");
    const canonical = canonicalTag ? (getAttr(canonicalTag, "href") ?? "").trim() : "";
    if (!canonical || !/^https?:\/\//i.test(canonical)) {
      fail(`${rel}: 절대 URL canonical이 누락되었습니다 ("${canonical}").`);
    }

    // og:image 실존 확인
    const ogImageTag = metaTags.find((t) => getAttr(t, "property")?.toLowerCase() === "og:image");
    const ogImage = ogImageTag ? (getAttr(ogImageTag, "content") ?? "").trim() : "";
    if (!ogImage) {
      fail(`${rel}: og:image 메타태그가 누락되었습니다.`);
    } else if (ogImage.startsWith(siteUrl)) {
      const localOgFile = urlToDistFile(ogImage);
      if (!localOgFile) {
        fail(`${rel}: og:image 파일이 dist/에 존재하지 않습니다 (${ogImage}).`);
      }
    }

    // <h1> 단일 확인
    const h1Count = (html.match(/<h1\b[^>]*>/gi) ?? []).length;
    if (h1Count !== 1) {
      fail(`${rel}: <h1> 태그가 ${h1Count}개입니다 (1개여야 함).`);
    }

    // <main> 중첩 방지 확인
    const mainCount = (html.match(/<main\b[^>]*>/gi) ?? []).length;
    if (mainCount !== 1) {
      fail(`${rel}: <main> 태그가 ${mainCount}개입니다 (중첩 없이 1개여야 함).`);
    }

    // JSON-LD 파싱 및 BlogPosting URL 일치 확인
    const jsonLdMatches = [
      ...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi),
    ];
    for (const m of jsonLdMatches) {
      try {
        const parsed = JSON.parse(m[1]);
        if (parsed["@type"] === "BlogPosting") {
          if (parsed.url !== canonical) {
            fail(`${rel}: BlogPosting.url(${parsed.url})과 canonical(${canonical})이 다릅니다.`);
          }
        }
      } catch (err) {
        fail(`${rel}: JSON-LD 파싱 실패 — ${err.message}`);
      }
    }
  }
  pass(`HTML ${htmlFiles.length}개 페이지의 메타데이터·시맨틱·JSON-LD·OG 이미지 검증 완료`);

  // 4. 초안(draft) 유출 검증
  for (const slug of drafts) {
    const draftHtml = urlToDistFile(`/blog/${slug}/`);
    if (draftHtml) {
      fail(`초안 유출: draft: true 글(${slug})의 HTML이 생성되었습니다 (${draftHtml}).`);
    }
    if (rssXml.includes(`/blog/${slug}`)) {
      fail(`초안 유출: draft: true 글(${slug})이 rss.xml에 포함되었습니다.`);
    }
    if (sitemapXmlAll.includes(`/blog/${slug}`)) {
      fail(`초안 유출: draft: true 글(${slug})이 sitemap에 포함되었습니다.`);
    }
  }
  pass(`초안(draft) ${drafts.length}건 미생성 및 피드/사이트맵 제외 확인`);

  // 5. noindex 정책 및 사이트맵 동기화 검증
  for (const slug of noindexes) {
    const noindexFile = urlToDistFile(`/blog/${slug}/`);
    if (!noindexFile) {
      fail(`noindex: true 글(${slug})의 HTML 파일이 생성되지 않았습니다.`);
    } else {
      const html = fs.readFileSync(noindexFile, "utf8");
      const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
      const robotsTag = metaTags.find((t) => getAttr(t, "name")?.toLowerCase() === "robots");
      const robotsContent = robotsTag ? (getAttr(robotsTag, "content") ?? "").toLowerCase() : "";
      if (!robotsContent.includes("noindex")) {
        fail(`noindex: true 글(${slug})에 <meta name="robots" content="noindex">가 없습니다.`);
      }
    }
    if (sitemapXmlAll.includes(`/blog/${slug}`)) {
      fail(`정책 충돌: noindex: true 글(${slug})이 sitemap에 포함되었습니다.`);
    }
    if (rssXml.includes(`/blog/${slug}`)) {
      fail(`정책 충돌: noindex: true 글(${slug})이 rss.xml에 포함되었습니다.`);
    }
  }
  if (sitemapXmlAll.includes("/404")) {
    fail("정책 충돌: 404 페이지가 sitemap에 포함되었습니다.");
  }
  pass(`noindex ${noindexes.length}건 및 404 사이트맵 제외 확인`);

  // 6. RSS 및 사이트맵 URL 실제 HTML 매칭 검증
  const sitemapLocs = [...sitemapXmlAll.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  for (const loc of sitemapLocs) {
    if (!urlToDistFile(loc)) {
      fail(`sitemap URL이 실제 dist/ HTML에 존재하지 않습니다: ${loc}`);
    }
  }

  const rssItemLinks = [
    ...rssXml.matchAll(/<item>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?<\/item>/g),
  ].map((m) => m[1]);
  for (const link of rssItemLinks) {
    if (!urlToDistFile(link)) {
      fail(`RSS 항목 링크가 실제 dist/ HTML에 존재하지 않습니다: ${link}`);
    }
  }
  pass(`Sitemap(${sitemapLocs.length}개) · RSS(${rssItemLinks.length}개) URL 실존 검증 완료`);

  // 7. XML/robots 금지 도메인 잔존 확인
  for (const domain of forbiddenDomains) {
    if (robotsTxt.includes(domain) || rssXml.includes(domain) || sitemapXmlAll.includes(domain)) {
      fail(`피드/크롤러 파일에 금지된 데모 도메인("${domain}")이 남아 있습니다.`);
    }
  }

  // 결과 출력
  console.log("\n=== Skyfall SEO 자동 검증 결과 ===");
  for (const ok of checks) {
    console.log(`✅ ${ok}`);
  }

  if (errors.length > 0) {
    console.error(`\n❌ ${errors.length}개의 SEO 검증 오류가 발견되었습니다:\n`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log("\n🎉 모든 SEO 자동 검증 항목을 통과했습니다!\n");
}

main();
