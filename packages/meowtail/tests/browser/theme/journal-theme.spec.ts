import { expect, test, type Locator, type Page } from "@playwright/test";

async function open(page: Page, story: string, theme: "standard" | "journal") {
  await page.goto(`/canvas.html?story=${story}&theme=${theme}`);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
}

const partOutline = (page: Page) =>
  page.$$eval("[data-slot]", (nodes) =>
    nodes.map((node) => `${node.tagName}:${node.getAttribute("data-slot")}`),
  );

async function typeMetrics(locator: Locator) {
  return locator.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      fontSize: Number.parseFloat(style.fontSize),
      lineHeight: Number.parseFloat(style.lineHeight),
    };
  });
}

test("journal paints the same article markup with reading faces and sizes", async ({ page }) => {
  await open(page, "blog-article", "standard");
  const standardParts = await partOutline(page);
  await expect(page.locator("h1")).not.toHaveCSS("font-family", /Newsreader/);

  await open(page, "blog-article", "journal");
  expect(await partOutline(page)).toEqual(standardParts);
  await expect(page.locator("h1")).toHaveCSS("font-family", /Newsreader/);
  const paragraph = page.locator("[data-slot='prose'] > p").first();
  await expect(paragraph).toHaveCSS("font-family", /Newsreader/);
  await expect(paragraph).toHaveCSS("font-size", "17px");
  await expect(paragraph).toHaveCSS("line-height", "28px");
  // Controls stay on the UI face and the shared control ladder.
  const subscribe = page.getByRole("button", { name: "Subscribe" });
  await expect(subscribe).not.toHaveCSS("font-family", /Newsreader/);
  await expect(subscribe).toHaveCSS("min-height", "36px");
});

test("journal preserves heading hierarchy and paired line heights across responsive breakpoints", async ({
  page,
}) => {
  const expected = {
    640: {
      h1: ["24px", "30px"],
      h2: ["20px", "26px"],
      h3: ["17px", "24px"],
      p: ["16px", "26px"],
    },
    641: {
      h1: ["30px", "36px"],
      h2: ["24px", "30px"],
      h3: ["20px", "28px"],
      p: ["17px", "28px"],
    },
    1024: {
      h1: ["30px", "36px"],
      h2: ["24px", "30px"],
      h3: ["20px", "28px"],
      p: ["17px", "28px"],
    },
    1025: {
      h1: ["36px", "42px"],
      h2: ["24px", "30px"],
      h3: ["20px", "28px"],
      p: ["17px", "28px"],
    },
  } as const;

  const h1 = page.locator("h1");
  // CardTitle also renders an h2 under Page at card-title size; scope article headings to Prose.
  const h2 = page.locator("[data-slot='prose'] > h2");
  const h3 = page.locator("[data-slot='prose'] > h3");
  const paragraph = page.locator("[data-slot='prose'] > p").first();

  await open(page, "blog-article", "journal");
  const measured = new Map<
    keyof typeof expected,
    Record<"h1" | "h2" | "h3" | "p", { fontSize: number; lineHeight: number }>
  >();

  for (const width of [640, 641, 1024, 1025] as const) {
    await page.setViewportSize({ width, height: 900 });
    const band = expected[width];
    for (const [role, locator] of [
      ["h1", h1],
      ["h2", h2],
      ["h3", h3],
      ["p", paragraph],
    ] as const) {
      const [fontSize, lineHeight] = band[role];
      await expect(locator, `${width}px ${role} font-size`).toHaveCSS("font-size", fontSize);
      await expect(locator, `${width}px ${role} line-height`).toHaveCSS("line-height", lineHeight);
    }

    const metrics = {
      h1: await typeMetrics(h1),
      h2: await typeMetrics(h2),
      h3: await typeMetrics(h3),
      p: await typeMetrics(paragraph),
    };
    expect(metrics.h1.fontSize, `${width}px h1 > h2`).toBeGreaterThan(metrics.h2.fontSize);
    expect(metrics.h2.fontSize, `${width}px h2 > h3`).toBeGreaterThan(metrics.h3.fontSize);
    expect(metrics.h3.fontSize, `${width}px h3 > p`).toBeGreaterThan(metrics.p.fontSize);
    expect(metrics.h1.lineHeight, `${width}px h1 line-height > h2`).toBeGreaterThan(
      metrics.h2.lineHeight,
    );
    expect(metrics.h2.lineHeight, `${width}px h2 line-height > h3`).toBeGreaterThan(
      metrics.h3.lineHeight,
    );
    expect(metrics.p.lineHeight, `${width}px p line-height > font-size`).toBeGreaterThan(
      metrics.p.fontSize,
    );
    measured.set(width, metrics);
  }

  const narrow = measured.get(640)!;
  const mediumStart = measured.get(641)!;
  const mediumEnd = measured.get(1024)!;
  const desktop = measured.get(1025)!;

  for (const role of ["h1", "h2", "h3", "p"] as const) {
    expect(mediumStart[role].fontSize, `641px ${role} size > 640px`).toBeGreaterThan(
      narrow[role].fontSize,
    );
    expect(mediumStart[role].lineHeight, `641px ${role} line-height > 640px`).toBeGreaterThan(
      narrow[role].lineHeight,
    );
    expect(mediumEnd[role], `1024px ${role} matches 641px`).toEqual(mediumStart[role]);
  }
  expect(desktop.h1.fontSize, "1025px h1 size > 1024px").toBeGreaterThan(mediumEnd.h1.fontSize);
  expect(desktop.h1.lineHeight, "1025px h1 line-height > 1024px").toBeGreaterThan(
    mediumEnd.h1.lineHeight,
  );
  for (const role of ["h2", "h3", "p"] as const) {
    expect(desktop[role], `1025px ${role} matches 1024px`).toEqual(mediumEnd[role]);
  }
});

test("journal keeps every single-line control on the standard height ladder", async ({ page }) => {
  const heights = async () =>
    page.$$eval("button, input, select", (nodes) =>
      nodes
        .filter((node) => node.closest(".workshop-theme-controls") === null)
        .map((node) => Math.round(node.getBoundingClientRect().height)),
    );
  await open(page, "basic-quality-controls", "standard");
  const standard = await heights();
  await open(page, "basic-quality-controls", "journal");
  expect(await heights()).toEqual(standard);
});

test("journal loads its named faces only when a story is painted with it", async ({ page }) => {
  const fonts: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".woff2")) fonts.push(request.url());
  });
  await open(page, "blog-article", "standard");
  expect(fonts).toEqual([]);
  await open(page, "blog-article", "journal");
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('48px "Newsreader Variable"'))).toBe(true);
  expect(fonts.some((url) => /newsreader-latin-wght-normal/.test(url))).toBe(true);
});
