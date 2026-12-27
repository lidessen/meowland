import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "progress-spinner.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(page: import("@playwright/test").Page) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
}

test("progress normalizes invalid inputs, isolates indeterminate rings, and preserves ring geometry", async ({
  page,
}) => {
  await mount(page);

  const nanBar = page.locator("#bar-nan");
  await expect(nanBar).not.toHaveAttribute("value");
  await expect(nanBar).toHaveCSS("opacity", "0");

  const maxZero = page.locator("#bar-max-zero");
  await expect(maxZero).toHaveAttribute("value", "0");
  await expect(maxZero).toHaveAttribute("max", "1");

  const over = page.locator("#bar-over");
  await expect(over).toHaveAttribute("value", "100");
  await expect(over).toHaveAttribute("max", "100");

  const ringDet = page.locator('[data-slot="progress"]:has(#ring-det)');
  const ringDetBox = await ringDet.boundingBox();
  expect(ringDetBox).not.toBeNull();
  expect(Math.abs(ringDetBox!.width - ringDetBox!.height)).toBeLessThanOrEqual(0.5);
  const centerBox = await ringDet.locator('[data-slot="progress-center"]').boundingBox();
  expect(centerBox!.width).toBeLessThan(ringDetBox!.width);

  const ringIndet = page.locator('[data-slot="progress"]:has(#ring-indet)');
  const ringIndetStyles = await ringIndet.evaluate((element) => ({
    afterContent: getComputedStyle(element, "::after").content,
    beforeAnimation: getComputedStyle(element, "::before").animationName,
    barPointerEvents: getComputedStyle(element.querySelector("progress")!).pointerEvents,
  }));
  expect(ringIndetStyles.afterContent).toBe("none");
  expect(ringIndetStyles.beforeAnimation).toBe("ui-progress-ring-turn");
  expect(ringIndetStyles.barPointerEvents).toBe("none");

  const warnBg = await page
    .locator('[data-slot="progress"]:has(#bar-indet-warn)')
    .evaluate((element) => getComputedStyle(element, "::after").backgroundColor);
  const accentBg = await page
    .locator('[data-slot="progress"]:has(#bar-rtl-indet)')
    .evaluate((element) => getComputedStyle(element, "::after").backgroundColor);
  expect(warnBg).not.toBe(accentBg);
  expect(warnBg).not.toBe("rgba(0, 0, 0, 0)");

  const rtlBar = page.locator('[data-slot="progress"]:has(#bar-rtl-indet)');
  expect(await rtlBar.evaluate((element) => getComputedStyle(element).direction)).toBe("rtl");
  expect(
    await rtlBar.evaluate((element) => getComputedStyle(element, "::after").animationName),
  ).toBe("ui-progress-indeterminate");
});

test("spinner hides empty label gap, assigns status only when named, and wraps long text", async ({
  page,
}) => {
  await mount(page);

  const emptySpinner = page.locator("#spinner-empty");
  await expect(emptySpinner).not.toHaveAttribute("role");
  const emptyMetrics = await emptySpinner.evaluate((element) => {
    const icon = element.querySelector('[data-slot="spinner-icon"]')!;
    const label = element.querySelector('[data-slot="spinner-label"]')!;
    return {
      rootWidth: element.getBoundingClientRect().width,
      iconWidth: (icon as HTMLElement).offsetWidth,
      labelDisplay: getComputedStyle(label).display,
    };
  });
  expect(emptyMetrics.labelDisplay).toBe("none");
  expect(Math.abs(emptyMetrics.rootWidth - emptyMetrics.iconWidth)).toBeLessThanOrEqual(0.5);

  await expect(page.locator("#spinner-labeled")).toHaveAttribute("role", "status");

  const longSpinner = page.locator("#spinner-long");
  await expect(longSpinner).toHaveAttribute("role", "status");
  const longMetrics = await longSpinner.evaluate((element) => {
    const containerWidth = element.parentElement!.getBoundingClientRect().width;
    const iconRect = element.querySelector('[data-slot="spinner-icon"]')!.getBoundingClientRect();
    return {
      rootWidth: element.getBoundingClientRect().width,
      containerWidth,
      iconSquareDelta: Math.abs(iconRect.width - iconRect.height),
    };
  });
  expect(longMetrics.rootWidth).toBeLessThanOrEqual(longMetrics.containerWidth + 0.5);
  expect(longMetrics.iconSquareDelta).toBeLessThanOrEqual(0.5);
});

test("reduced motion stops indeterminate progress and spinner animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(page);

  const bar = page.locator('[data-slot="progress"]:has(#bar-indet-warn)');
  const ring = page.locator('[data-slot="progress"]:has(#ring-indet)');
  const spinnerIcon = page.locator('#spinner-long [data-slot="spinner-icon"]');

  expect(await bar.evaluate((element) => getComputedStyle(element, "::after").animationName)).toBe(
    "none",
  );
  expect(
    await ring.evaluate((element) => getComputedStyle(element, "::before").animationName),
  ).toBe("none");
  expect(await spinnerIcon.evaluate((element) => getComputedStyle(element).animationName)).toBe(
    "none",
  );
});
