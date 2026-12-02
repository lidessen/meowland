// Crawls the documentation site and records what a reviewer checks on every page, so a later
// walkthrough can compare its facts with an earlier run instead of starting from screenshots.
//
//   bun scripts/site-walkthrough.ts [--base https://meowland.dev/] [--out artifacts/site-walkthrough/<date>]
//                                   [--max 500] [--concurrency 6] [--compare <earlier>/pages.json]
//
// It writes pages.json and wide (1280px) and phone (390px) screenshots under --out, which is
// ignored by git, and prints a summary. The findings themselves live in docs/records.
import { chromium, type Browser } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface ContentLink {
  text: string;
  href: string | null;
  color: string;
  decoration: string;
  slot: string | null;
}
interface PageFacts {
  path: string;
  status: number;
  title: string;
  h1: string | null;
  overflowWide: boolean;
  overflowPhone: boolean | null;
  errors: string[];
  brokenImages: string[];
  links: ContentLink[];
}

function option(name: string, fallback: string): string {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1]! : fallback;
}

const base = option("base", "https://meowland.dev/");
const out = option(
  "out",
  join("artifacts", "site-walkthrough", new Date().toISOString().slice(0, 10)),
);
const max = Number(option("max", "500"));
const concurrency = Number(option("concurrency", "6"));
const compare = option("compare", "");
const origin = new URL(base).origin;
const slug = (path: string) =>
  (path.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "index").slice(0, 120);
const skipped = /\.(png|jpg|svg|ico|json|xml|txt|md|mjs|js|css|zip|tgz)$/i;

async function visit(
  browser: Browser,
  path: string,
): Promise<{ facts: PageFacts; anchors: string[] }> {
  const wide = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors: string[] = [];
  wide.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text().slice(0, 200));
  });
  wide.on("pageerror", (error) => errors.push(String(error).slice(0, 200)));
  let status = 0;
  try {
    status =
      (await wide.goto(origin + path, { waitUntil: "load", timeout: 45_000 }))?.status() ?? 0;
  } catch (error) {
    errors.push(`navigation: ${String(error).slice(0, 120)}`);
  }
  await wide.waitForTimeout(700);
  const read = await wide.evaluate(() => {
    const root = document.documentElement;
    const main = document.querySelector("main") ?? document.body;
    return {
      title: document.title,
      h1: document.querySelector("h1")?.textContent?.trim() ?? null,
      overflow: root.scrollWidth > root.clientWidth + 1,
      anchors: [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href") ?? ""),
      brokenImages: [...document.querySelectorAll("img")]
        .filter((image) => image.complete && image.naturalWidth === 0)
        .map((image) => image.getAttribute("src") ?? ""),
      links: [...main.querySelectorAll("a[href]")].slice(0, 400).map((a) => {
        const style = getComputedStyle(a);
        return {
          text: (a.textContent ?? "").trim().slice(0, 60),
          href: a.getAttribute("href"),
          color: style.color,
          decoration: style.textDecorationLine,
          slot: a.closest("[data-slot]")?.getAttribute("data-slot") ?? null,
        };
      }),
    };
  });
  mkdirSync(join(out, "shots"), { recursive: true });
  await wide.screenshot({ path: join(out, "shots", `${slug(path)}-wide.png`) });
  await wide.close();
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let overflowPhone: boolean | null = null;
  try {
    await phone.goto(origin + path, { waitUntil: "load", timeout: 45_000 });
    await phone.waitForTimeout(400);
    overflowPhone = await phone.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    await phone.screenshot({ path: join(out, "shots", `${slug(path)}-phone.png`) });
  } catch (error) {
    errors.push(`phone: ${String(error).slice(0, 120)}`);
  }
  await phone.close();
  return {
    facts: {
      path,
      status,
      title: read.title,
      h1: read.h1,
      overflowWide: read.overflow,
      overflowPhone,
      errors,
      brokenImages: read.brokenImages,
      links: read.links,
    },
    anchors: read.anchors,
  };
}

const browser = await chromium.launch();
const queue = [new URL(base).pathname];
const seen = new Set(queue);
const pages: PageFacts[] = [];
const targets = new Set<string>();
let active = 0;
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    for (;;) {
      if (pages.length >= max) return;
      const path = queue.shift();
      if (path === undefined) {
        if (active === 0) return;
        await new Promise((resolve) => setTimeout(resolve, 300));
        continue;
      }
      active++;
      try {
        const { facts, anchors } = await visit(browser, path);
        pages.push(facts);
        for (const href of anchors) {
          if (!href || href.startsWith("#") || href.startsWith("mailto:")) continue;
          let url: URL;
          try {
            url = new URL(href, origin + path);
          } catch {
            continue;
          }
          if (url.origin !== origin) continue;
          targets.add(url.pathname);
          if (!seen.has(url.pathname) && !skipped.test(url.pathname)) {
            seen.add(url.pathname);
            queue.push(url.pathname);
          }
        }
        console.log(`${pages.length} ${facts.status} ${path}`);
      } finally {
        active--;
      }
    }
  }),
);
await browser.close();

// Internal targets that are files rather than pages (llms.txt, agents.md, registry JSON).
const fileStatus: Record<string, number> = {};
for (const target of targets) {
  if (pages.some((page) => page.path === target)) continue;
  try {
    fileStatus[target] = (await fetch(origin + target)).status;
  } catch {
    fileStatus[target] = 0;
  }
}

pages.sort((a, b) => a.path.localeCompare(b.path));
mkdirSync(out, { recursive: true });
writeFileSync(
  join(out, "pages.json"),
  JSON.stringify({ base, crawledAt: new Date().toISOString(), pages, fileStatus }, null, 1),
);

const linkStyles = new Map<string, number>();
for (const page of pages)
  for (const link of page.links) {
    const key = `${link.color} ${link.decoration} ${link.slot ?? "-"}`;
    linkStyles.set(key, (linkStyles.get(key) ?? 0) + 1);
  }
console.log(`\n${pages.length} pages in ${out}`);
console.log(
  `non-200 pages: ${
    pages
      .filter((page) => page.status !== 200)
      .map((page) => page.path)
      .join(", ") || "none"
  }`,
);
console.log(
  `non-200 files: ${
    Object.entries(fileStatus)
      .filter(([, status]) => status !== 200)
      .map(([path]) => path)
      .join(", ") || "none"
  }`,
);
console.log(
  `horizontal overflow: ${
    pages
      .filter((page) => page.overflowWide || page.overflowPhone)
      .map((page) => page.path)
      .join(", ") || "none"
  }`,
);
console.log(
  `console errors: ${
    pages
      .filter((page) => page.errors.length)
      .map((page) => page.path)
      .join(", ") || "none"
  }`,
);
console.log("link styles (color, decoration, nearest slot):");
for (const [key, count] of [...linkStyles].sort((a, b) => b[1] - a[1]))
  console.log(`  ${count} ${key}`);

if (compare && existsSync(compare)) {
  const earlier = JSON.parse(readFileSync(compare, "utf8")) as { pages: PageFacts[] };
  const before = new Set(earlier.pages.map((page) => page.path));
  const now = new Set(pages.map((page) => page.path));
  console.log(
    `\nadded pages: ${[...now].filter((path) => !before.has(path)).join(", ") || "none"}`,
  );
  console.log(
    `removed pages: ${[...before].filter((path) => !now.has(path)).join(", ") || "none"}`,
  );
}
