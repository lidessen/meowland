import { expect, test, type Locator, type Page } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "delta-bar.fixture.tsx")],
  target: "browser",
});

async function mount(page: Page) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
}

async function geometry(root: Locator) {
  const track = (await root.locator('[data-slot="delta-bar-track"]').boundingBox())!;
  const fill = (await root.locator('[data-slot="delta-bar-fill"]').boundingBox())!;
  return { track, fill, center: track.x + track.width / 2 };
}

test("marks extend from the center in logical directions and have no floor", async ({ page }) => {
  await mount(page);
  for (const [id, share, toRight] of [
    ["positive", 0.125, true],
    ["negative", 0.25, false],
    ["rtl-positive", 0.125, false],
    ["rtl-negative", 0.25, true],
    ["overflow", 0.5, true],
  ] as const) {
    const { track, fill, center } = await geometry(page.locator(`#${id}`));
    expect(fill.width / track.width).toBeCloseTo(share, 4);
    expect(toRight ? fill.x : fill.x + fill.width).toBeCloseTo(center, 1);
  }
  const { fill } = await geometry(page.locator("#tiny"));
  expect(fill.width).toBeGreaterThan(0);
  expect(fill.width).toBeLessThan(0.05);
  for (const id of ["zero", "missing", "invalid"]) {
    expect((await geometry(page.locator(`#${id}`))).fill.width).toBe(0);
  }
});

test("long signed text wraps in regular and stacked Table cells with the full track", async ({
  page,
}) => {
  await mount(page);
  const delta = page.getByRole("group", { name: "Revenue change" });
  const value = delta.locator('[data-slot="delta-bar-value"]');
  const track = delta.locator('[data-slot="delta-bar-track"]');
  const cell = page.locator('td[data-label="Change"]');
  await expect(track).toHaveAttribute("aria-hidden", "true");
  await expect(delta).not.toHaveAttribute("tabindex");
  await expect(delta.locator("[aria-live]")).toHaveCount(0);
  await expect(value).toHaveText(/^\+\$1[0]{45}\.00$/);

  for (const stacked of [false, true]) {
    if (stacked)
      await page.locator("#table-host").evaluate((host) => {
        host.style.width = "220px";
      });
    await expect(cell).toHaveCSS("display", stacked ? "grid" : "table-cell");
    const dimensions = await value.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return {
        lines: range.getClientRects().length,
        width: element.clientWidth,
        scrollWidth: element.scrollWidth,
      };
    });
    expect(dimensions.lines).toBeGreaterThan(1);
    expect(dimensions.scrollWidth).toBe(dimensions.width);
    const boxes = await geometry(delta);
    expect(boxes.track.width).toBeCloseTo((await delta.boundingBox())!.width, 1);
    expect(boxes.fill.width / boxes.track.width).toBeCloseTo(0.25, 3);
    const scroller = page.locator('[data-slot="table-scroller"]');
    expect(await scroller.evaluate((node) => node.scrollWidth)).toBe(
      await scroller.evaluate((node) => node.clientWidth),
    );
  }
});

test("the Delta Bar story updates a shared scale in place", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/canvas.html?story=delta-bar&embedded=1");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const value = page.getByText("+$25.00", { exact: true });
  await expect(value).toBeVisible();
  await page.getByRole("button", { name: "Change value and scale" }).click();
  await expect(page.getByText("−$40.00", { exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Revenue changes" })).toBeVisible();
});
