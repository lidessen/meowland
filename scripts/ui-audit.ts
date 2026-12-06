import { chromium, webkit, type Browser, type Frame, type Page } from "@playwright/test";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import {
  compositeOver,
  contrastRatio,
  evaluateDomBudget,
  findAbnormalWraps,
  findClippedElements,
  findHeightParityIssues,
  findSiblingOverlaps,
  parseCssColor,
  parseShard,
  selectShard,
  summarizeFindings,
  type AuditCategory,
  type AuditFinding,
  type AuditReport,
  type SlotMeasure,
  type ViewportName,
} from "./ui-audit-core.ts";

const args = process.argv.slice(2);
function option(name: string, fallback: string): string {
  const index = args.indexOf(`--${name}`);
  if (index < 0) return fallback;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`Missing value for --${name}`);
  return value;
}
function choices<T extends string>(name: string, defaults: string, valid: readonly T[]): T[] {
  const values = option(name, defaults)
    .split(",")
    .map((s) => s.trim());
  if (values.some((v) => !valid.includes(v as T)))
    throw new Error(`Invalid --${name}: ${values.join(",")}`);
  return [...new Set(values)] as T[];
}
const shard = parseShard(option("shard", "1/1"));
const out = option("out", "artifacts/ui-audit/latest");
const shots = choices("shots", "fail", ["none", "fail", "all"] as const)[0]!;
const engines = choices("engines", "chromium,webkit", ["chromium", "webkit"] as const);
const schemes = choices("schemes", "light,dark", ["light", "dark"] as const);
const viewports = choices("viewports", "phone,desktop", ["phone", "desktop"] as const);
const dist = resolve("apps/docs/dist");
const routes = option("routes", "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const blocks = option("blocks", "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const defaults = [
  "/",
  "/blocks/",
  "/blocks/suites/agent-console/",
  "/blocks/suites/proxy-gateway/",
  "/components/prompt-input/",
  "/components/button/",
  "/components/dialog/",
  "/guides/themes/",
  "/components/card/",
];
const discovered = existsSync(join(dist, "view"))
  ? readdirSync(join(dist, "view"), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => `/view/${d.name}/`)
  : [];
const targets = selectShard(
  [
    ...new Set(
      routes.length || blocks.length
        ? [...routes, ...blocks.map((b) => `/view/${b}/`)]
        : [...defaults, ...discovered],
    ),
  ].sort(),
  shard,
);
const findings: AuditFinding[] = [];
const screenshots: string[] = [];
const slotData = new Map<string, SlotMeasure[]>();
const contrastSeen = new Set<string>();
const preferredEngine = engines.includes("webkit") ? "webkit" : engines[0]!;
const preferredScheme = schemes.includes("dark") ? "dark" : schemes[0]!;
const preferredViewport = viewports.includes("phone") ? "phone" : viewports[0]!;
const started = Date.now();
let server: ReturnType<typeof Bun.serve> | undefined;
const browsers: Browser[] = [];

async function main(): Promise<void> {
  let base = option("base", "");
  if (!base) {
    if (!existsSync(dist) || !(await stat(dist)).isDirectory())
      throw new Error(`Docs build not found at ${dist}; build apps/docs first`);
    server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const url = new URL(request.url);
        const pathname = decodeURIComponent(url.pathname);
        const inside = (path: string) => {
          const target = resolve(dist, `.${path}`);
          return target === dist || target.startsWith(dist + sep) ? target : undefined;
        };
        if (!pathname.endsWith("/")) {
          const target = inside(pathname);
          if (target && (await stat(target).catch(() => undefined))?.isDirectory())
            return Response.redirect(new URL(`${pathname}/`, url), 301);
        }
        for (const candidate of pathname.endsWith("/")
          ? [`${pathname}index.html`]
          : [pathname, `${pathname}/index.html`]) {
          const target = inside(candidate);
          if (!target) break;
          const file = Bun.file(target);
          if (await file.exists()) return new Response(file);
        }
        return new Response("Not found", { status: 404 });
      },
    });
    base = `http://127.0.0.1:${server.port}`;
  }
  const contexts = [];
  for (const engine of engines) {
    const browser = await (engine === "chromium" ? chromium : webkit).launch();
    browsers.push(browser);
    for (const scheme of schemes)
      for (const viewport of viewports) {
        const context = await browser.newContext({
          colorScheme: scheme,
          viewport:
            viewport === "phone" ? { width: 390, height: 844 } : { width: 1280, height: 800 },
          hasTouch: viewport === "phone",
        });
        contexts.push({ engine, scheme, viewport, context });
      }
  }
  for (const target of targets) {
    let screenshot: Buffer | undefined;
    for (const { engine, scheme, viewport, context } of contexts) {
      const page = await context.newPage();
      const add = (category: AuditCategory, message: string, details?: Record<string, unknown>) =>
        findings.push({
          target,
          engine,
          scheme,
          viewport,
          category,
          severity: "error",
          message,
          ...(details ? { details } : {}),
        });
      page.on("pageerror", (error) => add("runtime", error.message));
      page.on("console", (message) => {
        if (message.type() === "error" && !message.text().includes("ERR_ABORTED"))
          add("runtime", message.text());
      });
      page.on("response", (response) => {
        if (response.status() >= 400 && !new URL(response.url()).pathname.endsWith("/favicon.ico"))
          add("runtime", `HTTP ${response.status()}: ${response.url()}`);
      });
      try {
        await page.goto(new URL(target, base).href, {
          waitUntil: "load",
          timeout: 30000,
        });
        let auditFrame: Frame = page.mainFrame();
        if (target.startsWith("/view/")) {
          try {
            const iframe = await page.locator("iframe").first().elementHandle({ timeout: 5000 });
            const contentFrame = await iframe?.contentFrame();
            if (!contentFrame) {
              add("iframe", "View iframe did not mount");
            } else {
              auditFrame = contentFrame;
              const state = contentFrame.locator("#story-state[data-status]");
              await state.waitFor({ state: "attached", timeout: 10000 });
              if ((await state.getAttribute("data-status")) === "error")
                add("runtime", "Story reported an error");
              await contentFrame
                .waitForFunction(
                  () => parseFloat(getComputedStyle(document.body).opacity || "1") >= 0.99,
                  null,
                  { timeout: 2000 },
                )
                .catch(() => {});
              await contentFrame.evaluate(
                () =>
                  new Promise<void>((done) =>
                    requestAnimationFrame(() => requestAnimationFrame(() => done())),
                  ),
              );
            }
          } catch {
            add("iframe", "Story did not become ready");
          }
        } else {
          const frames = page.locator("iframe[src], iframe[data-src]");
          const count = await frames.count();
          let checked = 0;
          for (let i = 0; i < count && checked < 4; i++) {
            const frame = frames.nth(i);
            const box = await frame.boundingBox();
            if (
              !box ||
              box.width < 8 ||
              box.height < 8 ||
              box.y > 2 * (viewport === "phone" ? 844 : 800)
            )
              continue;
            checked++;
            try {
              await frame.scrollIntoViewIfNeeded();
              await frame.waitFor({ state: "attached" });
              const handle = await frame.elementHandle();
              if (!handle) continue;
              await page.waitForFunction(
                (element) =>
                  element.hasAttribute("data-frame-ready") &&
                  parseFloat(getComputedStyle(element).opacity || "1") >= 0.99,
                handle,
                { timeout: 6000 },
              );
              const content = await frame.evaluate((el: HTMLIFrameElement) => {
                try {
                  return el.contentDocument?.body?.innerText?.trim().length ?? null;
                } catch {
                  return null;
                }
              });
              if (content === 0) add("iframe", `Iframe ${i + 1} has no visible text`);
            } catch {
              add("iframe", `Iframe ${i + 1} did not become ready and opaque`);
            }
          }
        }
        if (
          await auditFrame.evaluate(
            () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
          )
        )
          add("overflow", "Document overflows horizontally");
        const measurements = await auditFrame.evaluate(() => {
          const selector = (el: Element): string => {
            const parts: string[] = [];
            let node: Element | null = el;
            while (node) {
              const parent: Element | null = node.parentElement;
              const siblings = parent
                ? Array.from(parent.children).filter((child) => child.tagName === node!.tagName)
                : [];
              parts.unshift(
                `${node.tagName.toLowerCase()}:nth-of-type(${siblings.indexOf(node) + 1 || 1})`,
              );
              node = parent;
            }
            return parts.join(" > ");
          };
          const visible = (el: HTMLElement) => {
            const rect = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return (
              style.visibility === "visible" &&
              Number(style.opacity) > 0.1 &&
              rect.width > 0 &&
              rect.height > 0
            );
          };
          const text = (el: HTMLElement) => (el.innerText ?? "").trim().slice(0, 120);
          const parents = new Map<Element, string>();
          const boxes = Array.from(
            document.querySelectorAll<HTMLElement>(
              '[data-slot="card"], [data-slot="grid"], [data-slot="table"]',
            ),
          )
            .filter((el) => {
              const style = getComputedStyle(el);
              return (
                visible(el) &&
                !!el.parentElement &&
                !["absolute", "fixed", "sticky"].includes(style.position) &&
                [style.marginTop, style.marginRight, style.marginBottom, style.marginLeft].every(
                  (margin) => parseFloat(margin) >= 0,
                )
              );
            })
            .map((el) => {
              const parent = el.parentElement!;
              if (!parents.has(parent)) parents.set(parent, `parent-${parents.size + 1}`);
              const rect = el.getBoundingClientRect();
              return {
                parentKey: parents.get(parent)!,
                selector: selector(el),
                left: rect.left,
                top: rect.top,
                right: rect.right,
                bottom: rect.bottom,
                text: text(el),
              };
            });
          const clips = Array.from(
            document.querySelectorAll<HTMLElement>(
              'th, [role="tab"], [data-slot="badge"]:not([data-option-badge-variant="mono"]), button, h1, h2, h3',
            ),
          )
            .filter(
              (el) =>
                visible(el) &&
                !el.closest('[aria-hidden="true"], .sr-only, [data-allow-truncate]') &&
                (el.tagName !== "BUTTON" || !!text(el)),
            )
            .map((el) => ({
              selector: selector(el),
              scrollWidth: el.scrollWidth,
              clientWidth: el.clientWidth,
              text: text(el),
            }));
          const wraps = Array.from(
            document.querySelectorAll<HTMLElement>('[data-slot="badge"], [role="tab"]'),
          )
            .filter(visible)
            .map((el) => {
              const style = getComputedStyle(el);
              const range = document.createRange();
              range.selectNodeContents(el);
              const textRect = range.getBoundingClientRect();
              return {
                selector: selector(el),
                height: textRect.height > 0 ? textRect.height : el.getBoundingClientRect().height,
                lineHeight:
                  style.lineHeight === "normal"
                    ? parseFloat(style.fontSize) * 1.4
                    : parseFloat(style.lineHeight),
                text: text(el),
              };
            });
          return {
            boxes,
            clips,
            wraps,
            nestedFrames: document.querySelectorAll(
              '[data-slot="page-frame"] [data-slot="page-frame"]',
            ).length,
            nodeCount: document.querySelectorAll("*").length,
          };
        });
        for (const issue of findSiblingOverlaps(measurements.boxes))
          add("overlap", `Sibling overlap: ${issue.first} and ${issue.second} (${issue.text})`, {
            ...issue,
          });
        for (const issue of findClippedElements(measurements.clips))
          add("clipping", `Clipped element: ${issue.selector} (${issue.text})`, { ...issue });
        for (const issue of findAbnormalWraps(measurements.wraps))
          add("wrap", `Abnormal wrap: ${issue.selector} (${issue.text})`, { ...issue });
        if (measurements.nestedFrames > 0) add("structure", "Nested PageFrame detected");
        const severity = evaluateDomBudget(measurements.nodeCount);
        if (severity)
          findings.push({
            target,
            engine,
            scheme,
            viewport,
            category: "perf",
            severity,
            message: `DOM node count: ${measurements.nodeCount}`,
          });
        const controls = await auditFrame.evaluate(() =>
          Array.from(
            document.querySelectorAll<HTMLElement>('a, button, [role="tab"], [role="button"]'),
          )
            .filter((el) => {
              const r = el.getBoundingClientRect();
              const s = getComputedStyle(el);
              return (
                r.width >= 8 &&
                r.height >= 8 &&
                s.visibility === "visible" &&
                Number(s.opacity) > 0.1 &&
                !el.matches(":disabled, [aria-disabled=true]") &&
                !!el.innerText?.trim() &&
                !el.closest('[aria-hidden="true"], .sr-only, [data-slot*="badge"]')
              );
            })
            .slice(0, 80)
            .map((el) => {
              const backgrounds: string[] = [];
              let node: HTMLElement | null = el;
              while (node) {
                backgrounds.push(getComputedStyle(node).backgroundColor);
                node = node.parentElement;
              }
              return {
                text: el.innerText.trim().slice(0, 120),
                color: getComputedStyle(el).color,
                backgrounds,
              };
            }),
        );
        for (const control of controls) {
          const fg = parseCssColor(control.color);
          if (!fg) continue;
          let bg =
            scheme === "dark" ? { r: 9, g: 9, b: 11, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };
          for (const color of control.backgrounds.reverse()) {
            const parsed = parseCssColor(color);
            if (parsed) bg = compositeOver(parsed, bg);
          }
          const ratio = contrastRatio(fg, bg);
          const key = `${target}\0${scheme}\0${control.text}`;
          if (ratio < 3 && !contrastSeen.has(key)) {
            contrastSeen.add(key);
            add("contrast", `Low contrast for ${control.text}: ${ratio.toFixed(2)}`, {
              ratio,
              text: control.text,
            });
          }
        }
        if (
          (viewport === "phone" && scheme === "dark") ||
          (viewport === "desktop" && scheme === "light")
        ) {
          const slots = await auditFrame.evaluate((skipPendingIframes: boolean) => {
            const counts = new Map<string, number>();
            return Array.from(document.querySelectorAll<HTMLElement>("[data-slot]")).flatMap(
              (el) => {
                const slot = el.getAttribute("data-slot") ?? "";
                const index = counts.get(slot) ?? 0;
                counts.set(slot, index + 1);
                if (skipPendingIframes && el.querySelector("iframe:not([data-frame-ready])"))
                  return [];
                const rect = el.getBoundingClientRect();
                return [
                  {
                    slot,
                    index,
                    width: rect.width,
                    height: rect.height,
                    text: (el.innerText ?? "").trim().slice(0, 120),
                  },
                ];
              },
            );
          }, !target.startsWith("/view/"));
          slotData.set(`${target}\0${scheme}\0${viewport}\0${engine}`, slots);
        }
        if (
          !target.startsWith("/view/") &&
          engine === preferredEngine &&
          scheme === preferredScheme &&
          viewport === preferredViewport
        )
          await smoke(page, add, viewport);
      } catch (error) {
        add("runtime", `Page audit failed: ${String(error)}`);
      }
      if (
        shots !== "none" &&
        engine === preferredEngine &&
        scheme === preferredScheme &&
        viewport === preferredViewport
      ) {
        try {
          screenshot = await page.screenshot({ fullPage: true });
        } catch (error) {
          add("runtime", `Screenshot failed: ${String(error)}`);
        }
      }
      await page.close();
    }
    for (const [scheme, viewport] of [
      ["dark", "phone"],
      ["light", "desktop"],
    ] as const) {
      const chrome = slotData.get(`${target}\0${scheme}\0${viewport}\0chromium`);
      const webkitSlots = slotData.get(`${target}\0${scheme}\0${viewport}\0webkit`);
      if (chrome && webkitSlots)
        for (const issue of findHeightParityIssues(chrome, webkitSlots))
          findings.push({
            target,
            engine: "webkit",
            scheme,
            viewport,
            category: "height-parity",
            severity: "error",
            message: `Height differs for ${issue.slot} #${issue.index}`,
            details: { ...issue },
          });
    }
    if (
      screenshot &&
      (shots === "all" || findings.some((f) => f.target === target && f.severity === "error"))
    ) {
      const slug = (target.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "index").slice(
        0,
        120,
      );
      const path = join("shots", `${slug}-${Bun.hash(target).toString(16)}.png`);
      mkdirSync(join(out, "shots"), { recursive: true });
      writeFileSync(join(out, path), screenshot);
      screenshots.push(path);
    }
  }
  const report: AuditReport = {
    baseUrl: base,
    shard,
    targets,
    durationMs: Date.now() - started,
    findings,
    screenshots,
    summary: summarizeFindings(findings, targets.length),
  };
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  console.log(
    args.includes("--json")
      ? JSON.stringify(report)
      : `Audited ${targets.length} targets: ${report.summary.errorCount} errors, ${report.summary.warnCount} warnings. Report: ${join(out, "report.json")}`,
  );
  if (args.includes("--fail-on-findings") && report.summary.errorCount) process.exitCode = 1;
}
async function smoke(
  page: Page,
  add: (category: AuditCategory, message: string) => void,
  viewport: ViewportName,
): Promise<void> {
  try {
    const block = page.locator("[data-docs-block]").first();
    if (await block.count()) {
      const code = block.getByRole("tab", { name: "Code", exact: true });
      if (await code.count()) {
        await code.first().click();
        await block
          .locator('.docs-block-sources[data-block-source-loaded="true"], pre')
          .first()
          .waitFor({ timeout: 3000 });
        await block.getByRole("tab", { name: "Preview", exact: true }).first().click();
      }
      const fullscreen = block.locator('[data-block-action="fullscreen"]:not([hidden])').first();
      if ((await fullscreen.count()) && (await fullscreen.isVisible())) {
        await fullscreen.click();
        await page
          .locator('[data-docs-block][data-fullscreen="true"]')
          .first()
          .waitFor({ timeout: 3000 });
        await page.keyboard.press("Escape");
        await page
          .locator('[data-docs-block][data-fullscreen="true"]')
          .first()
          .waitFor({ state: "hidden", timeout: 3000 });
      }
    }
    const toggle = page.locator("#docs-navigation-toggle");
    if (viewport === "phone" && (await toggle.isVisible())) {
      await toggle.click();
      await page.waitForFunction(
        () =>
          document.querySelector("#docs-navigation-toggle")?.getAttribute("aria-expanded") ===
          "true",
        null,
        { timeout: 3000 },
      );
      await toggle.click();
      await page.waitForFunction(
        () =>
          document.querySelector("#docs-navigation-toggle")?.getAttribute("aria-expanded") ===
          "false",
        null,
        { timeout: 3000 },
      );
    }
  } catch (error) {
    add("interaction", `Interactive smoke check failed: ${String(error)}`);
  }
}
try {
  await main();
} finally {
  try {
    await Promise.all(browsers.map((browser) => browser.close()));
  } finally {
    server?.stop(true);
  }
}
