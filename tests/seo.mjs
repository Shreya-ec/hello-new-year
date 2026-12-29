// Inspect the static HTML without starting the app or running its JavaScript.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = process.argv[2] || "out";
const read = (file) => readFileSync(join(root, file), "utf8");
const origin = process.env.NEXT_PUBLIC_SITE_URL
  ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin
  : null;
const paths = globSync("app/**/page.tsx").map((p) => p.slice(3, -8));
const legacy = new Set(["/reflect/year-end/", "/reflect/gratitude/"]);
const saved = new Set(["/saved/wishes/", "/reflect/memory-museum/"]);
const routes = paths.filter((path) => !legacy.has(path) && !saved.has(path));
const robots = read("robots.txt");
const titles = new Set(),
  descriptions = new Set(),
  links = new Map();
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const locations = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.documentElement.localName !== "urlset") throw Error("Invalid XML");
    return Array.from(doc.querySelectorAll("loc"), (el) => el.textContent);
  }, read("sitemap.xml"));
  assert.deepEqual(
    locations.sort(),
    origin ? routes.map((p) => origin + p).sort() : [],
  );
  assert.match(robots, /User-Agent: \*\s+Allow: \//);
  if (origin) assert(robots.includes("Sitemap: " + origin + "/sitemap.xml"));
  else assert(!robots.includes("Sitemap:"));
  assert.match(read("404.html"), /name="robots" content="noindex/);

  for (const path of paths) {
    const data = await page.evaluate(
      (html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const content = (key) =>
          doc.head.querySelector(`meta[name="${key}"],meta[property="${key}"]`)
            ?.content;
        const metas = [
          "description",
          "robots",
          "og:url",
          "og:title",
          "og:description",
          "twitter:title",
          "twitter:description",
          "og:image",
          "twitter:image",
          "og:image:alt",
          "google-site-verification",
          "msvalidate.01",
        ];
        return {
          title: doc.title,
          jarIntro: doc.querySelector("main p")?.textContent,
          exposedTimers: doc.querySelectorAll(
            '[role="timer"]:not([data-nosnippet])',
          ).length,
          tags: Object.fromEntries(metas.map((key) => [key, content(key)])),
          canonicals: Array.from(
            doc.querySelectorAll('link[rel="canonical"]'),
            (el) => el.getAttribute("href"),
          ),
          headings: Array.from(doc.querySelectorAll("main h1"), (el) =>
            el.textContent.trim(),
          ),
          links: Array.from(
            doc.querySelectorAll('a[href^="/"]'),
            (el) => el.getAttribute("href").split("#")[0],
          ),
          schema: Array.from(
            doc.querySelectorAll('script[type="application/ld+json"]'),
            (el) => JSON.parse(el.textContent),
          ),
        };
      },
      read(path + "index.html"),
    );
    const { title, tags, headings, canonicals, schema } = data;
    if (path === "/play/wish-jar/") {
      assert.match(data.jarIntro, /New Year wishes/);
      assert.match(data.jarIntro, /private jar/);
    }
    assert.equal(data.exposedTimers, 0, path);
    assert.equal(headings.length, 1, path);
    assert(headings[0] && title && tags.description, path);
    if (saved.has(path)) {
      assert(tags.robots.includes("noindex"));
      assert.equal(schema.length, 0);
      links.set(path, data.links);
      continue;
    }
    if (!legacy.has(path)) {
      titles.add(title);
      descriptions.add(tags.description);
    }
    links.set(path, data.links);
    for (const href of data.links)
      assert(paths.includes(href), path + " links to " + href);
    for (const prefix of ["og", "twitter"]) {
      assert.equal(tags[prefix + ":title"], title, path);
      assert.equal(tags[prefix + ":description"], tags.description, path);
    }
    if (!origin) {
      assert(tags.robots.includes("noindex"), path);
      assert.deepEqual(canonicals, []);
      assert.equal(tags["og:url"], undefined);
      assert.equal(schema.length, 0);
      continue;
    }
    const target =
      origin + (legacy.has(path) ? "/reflect/2026-wrapped/" : path);
    assert.match(tags.robots, /^index, follow/);
    assert.deepEqual(canonicals, [target], path);
    assert.equal(tags["og:url"], target);
    const jar = path === "/play/wish-jar/";
    assert.equal(
      tags["og:image"],
      origin + (jar ? "/wish-jar.jpg" : "/hello-2027.jpg"),
    );
    if (jar) assert.match(tags["og:image:alt"], /Wish Jar/);
    assert.equal(tags["twitter:image"], tags["og:image"]);
    assert(tags["og:image:alt"]);
    for (const [key, token] of [
      ["google-site-verification", process.env.GOOGLE_SITE_VERIFICATION],
      ["msvalidate.01", process.env.BING_SITE_VERIFICATION],
    ]) {
      if (token) assert.equal(tags[key], token);
    }
    assert.equal(schema.length, 1);
    const [site, webpage] = schema[0]["@graph"];
    assert.equal(site.url, origin + "/");
    assert.equal(webpage.url, target);
    assert.equal(webpage.name, title);
    assert.equal(webpage.isPartOf["@id"], site["@id"]);
    if (path !== "/") {
      const trail = webpage.breadcrumb.itemListElement;
      assert.equal(trail[0].item, site.url);
      assert.equal(trail.at(-1).item, target);
      trail.forEach(({ item, position }, i) => {
        assert.equal(position, i + 1);
        assert(locations.includes(item));
      });
      if (path === "/reset/") assert.equal(trail[1].item, origin + "/create/");
    }
  }
  assert.equal(titles.size, routes.length);
  assert.equal(descriptions.size, routes.length);
  const reachable = new Set(["/"]);
  for (const path of reachable)
    for (const link of links.get(path)) reachable.add(link);
  for (const route of routes)
    assert(reachable.has(route), "Orphan page " + route);
  for (const file of ["hello-2027.jpg", "wish-jar.jpg"]) {
    const img = await sharp(join(root, file)).metadata();
    assert.deepEqual([img.format, img.width, img.height], ["jpeg", 1200, 630]);
  }
  console.log(
    "PASS",
    origin || "preview",
    paths.length,
    "pages,",
    locations.length,
    "sitemap entries,",
    reachable.size,
    "pages reachable from home",
  );
} finally {
  await browser.close();
}
