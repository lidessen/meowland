import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "scroll-area.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(page: Page, type: "auto" | "always" | "scroll" | "hover" = "auto") {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent(`<style>
    #area { position: relative; width: 300px; height: 160px }
  </style><div id="host"></div>`);
  await page.evaluate((value) => Object.assign(window, { scrollAreaVisibility: value }), type);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  expect(errors).toEqual([]);
}

test("the native viewport follows new content, allows reading, and restores its styles", async ({
  page,
}) => {
  await mount(page);
  const viewport = page.locator("#viewport");
  const area = page.locator("#area");
  await expect(area).toHaveAttribute("data-at-y-end", "");
  await expect(area).toHaveAttribute("data-sticking", "");
  await expect(page.locator('[data-orientation="vertical"]')).toHaveAttribute("data-visible", "");
  const end = () =>
    viewport.evaluate((e) => Math.abs(e.scrollHeight - e.clientHeight - e.scrollTop) <= 1);
  expect(await end()).toBe(true);
  await page
    .locator("#content")
    .evaluate((e) =>
      e.append(Object.assign(document.createElement("div"), { style: "height:100px" })),
    );
  await expect.poll(end).toBe(true);
  await viewport.evaluate((e) => {
    e.scrollTop = 100;
  });
  await expect(area).not.toHaveAttribute("data-sticking", "");
  const readingPosition = await viewport.evaluate((e) => e.scrollTop);
  await page
    .locator("#content")
    .evaluate((e) =>
      e.append(Object.assign(document.createElement("div"), { style: "height:100px" })),
    );
  await expect.poll(() => viewport.evaluate((e) => e.scrollTop)).toBe(readingPosition);
  await page.locator("#end").click();
  await expect.poll(end).toBe(true);
  await expect(area).toHaveAttribute("data-sticking", "");
  const state = await area.evaluate((e) => [
    e.style.getPropertyValue("--scroll-area-overflow-y-end"),
    e.style.getPropertyValue("--scroll-area-progress-y"),
  ]);
  expect(state).toEqual(["0px", "1"]);
  await expect(viewport).toHaveCSS("--scroll-area-progress-y", "1");
  await expect(page.locator("#content")).toHaveCSS("--scroll-area-progress-y", "0");
  const cleaned = await page.evaluate(() => {
    const element = document.querySelector<HTMLElement>("#viewport")!;
    (window as unknown as { disposeScrollArea(): void }).disposeScrollArea();
    return element.style.getPropertyValue("overflow-anchor");
  });
  expect(cleaned).toBe("auto");
});

for (const type of ["auto", "always", "scroll", "hover"] as const) {
  test(`scrollbar ${type} visibility and thumb drag`, async ({ page }) => {
    await mount(page, type);
    const area = page.locator("#area");
    const viewport = page.locator("#viewport");
    const bar = page.locator('[data-orientation="vertical"]');
    await expect(area).toHaveAttribute("data-at-y-end", "");
    if (type === "scroll" || type === "hover") {
      await expect(bar).not.toHaveAttribute("data-visible", "");
      if (type === "hover") await area.hover({ position: { x: 40, y: 40 } });
      else
        await viewport.evaluate((e) => {
          e.scrollTop = 200;
        });
    }
    await expect(bar).toHaveAttribute("data-visible", "");
    const thumb = page.locator("#thumb");
    const box = await thumb.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2 - 35, { steps: 4 });
    await page.mouse.up();
    await expect(area).not.toHaveAttribute("data-at-y-end", "");
    await viewport.focus();
    await page.keyboard.press("Home");
    await expect(area).toHaveAttribute("data-at-y-start", "");
    await page.mouse.move(500, 500);
    if (type === "scroll" || type === "hover")
      await expect(bar).not.toHaveAttribute("data-visible", "");
  });
}

test("always does not show a scrollbar when there is no overflow", async ({ page }) => {
  await mount(page, "always");
  const bar = page.locator('[data-orientation="vertical"]');
  await expect(bar).toHaveAttribute("data-visible", "");
  await page.locator("#content > div").evaluate((element) => {
    (element as HTMLElement).style.height = "10px";
  });
  await expect(bar).not.toHaveAttribute("data-visible", "");
});

test("a resize does not override a reader's scroll before the scroll event is delivered", async ({
  page,
}) => {
  await mount(page);
  const viewport = page.locator("#viewport");
  const root = page.locator("#area");
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
  await viewport.evaluate((element) => {
    element.scrollTop = 100;
    (element.querySelector("#content") as HTMLElement).style.height = "900px";
  });
  await expect(root).not.toHaveAttribute("data-sticking", "");
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(100);
});

test("a browser clamp after content shrinks keeps following the end", async ({ page }) => {
  await mount(page);
  const viewport = page.locator("#viewport");
  const root = page.locator("#area");
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
  await page.locator("#content > div").evaluate((element) => {
    (element as HTMLElement).style.height = "300px";
  });
  await expect(root).toHaveAttribute("data-at-y-end", "");
  await expect(root).toHaveAttribute("data-sticking", "");
  await expect
    .poll(() =>
      viewport.evaluate(
        (element) => element.scrollHeight - element.clientHeight - element.scrollTop,
      ),
    )
    .toBeLessThanOrEqual(1);
});

test("horizontal overflow reports progress and a draggable thumb", async ({ page }) => {
  await mount(page);
  await page.locator("#content").evaluate((element) => {
    element.style.width = "900px";
  });
  const area = page.locator("#area");
  const viewport = page.locator("#viewport");
  const bar = page.locator('[data-orientation="horizontal"]');
  await expect(bar).toHaveAttribute("data-visible", "");
  await expect(area).toHaveAttribute("data-at-x-start", "");
  const thumb = await page.locator("#thumb-x").boundingBox();
  expect(thumb).not.toBeNull();
  await page.mouse.move(thumb!.x + 5, thumb!.y + 5);
  await page.mouse.down();
  await page.mouse.move(thumb!.x + 80, thumb!.y + 5, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await expect(area).not.toHaveAttribute("data-at-x-start", "");
});

test("right-to-left overflow starts at the right and drags toward the left", async ({ page }) => {
  await mount(page);
  const viewport = page.locator("#viewport");
  await viewport.evaluate((element) => {
    element.setAttribute("dir", "rtl");
  });
  await page.locator("#content").evaluate((element) => {
    element.style.width = "900px";
  });
  const area = page.locator("#area");
  await expect(page.locator('[data-orientation="horizontal"]')).toHaveAttribute("data-visible", "");
  await expect(area).toHaveAttribute("data-at-x-start", "");
  const thumb = await page.locator("#thumb-x").boundingBox();
  expect(thumb).not.toBeNull();
  await page.mouse.move(thumb!.x + 5, thumb!.y + 5);
  await page.mouse.down();
  await page.mouse.move(thumb!.x - 60, thumb!.y + 5, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBeLessThan(0);
  await expect(area).not.toHaveAttribute("data-at-x-start", "");
});
