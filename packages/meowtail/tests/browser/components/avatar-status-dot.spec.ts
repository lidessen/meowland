import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";
import type { mountAvatarStatusDots, UpdateDots } from "./avatar-status-dot.fixture";

const portrait =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#c81e1e"/></svg>`,
  );
const broken = "data:image/png;base64,AAAA";

type FixtureWindow = Window & {
  mountAvatarStatusDots: typeof mountAvatarStatusDots;
  updateAvatarStatusDots(next: UpdateDots): void;
};

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "avatar-status-dot.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(page: Page, options: Parameters<typeof mountAvatarStatusDots>[0] = {}) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  await page.evaluate(
    (opts) => (window as unknown as FixtureWindow).mountAvatarStatusDots(opts),
    options,
  );
}

async function update(page: Page, next: UpdateDots) {
  await page.evaluate(
    (opts) => (window as unknown as FixtureWindow).updateAvatarStatusDots(opts),
    next,
  );
}

test("Avatar and StatusDot keep their square geometry in a compact inline report row", async ({
  page,
}) => {
  await mount(page);
  const row = page.locator("#report-row");
  const avatar = row.locator('[data-slot="avatar"]');
  const image = row.locator('[data-slot="avatar-image"]');
  const dot = row.locator('[data-slot="status-dot"]');

  await expect(image).not.toHaveAttribute("hidden", "");
  expect(await image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(
    true,
  );
  expect(await avatar.boundingBox()).toMatchObject({ width: 24, height: 24 });
  expect(await dot.boundingBox()).toMatchObject({ width: 8, height: 8 });
  for (const part of [avatar, dot]) {
    expect(await part.evaluate((el) => getComputedStyle(el).flexShrink)).toBe("0");
  }
  expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const rowBox = (await row.boundingBox())!;
  const dotBox = (await dot.boundingBox())!;
  expect(
    Math.abs(dotBox.y + dotBox.height / 2 - (rowBox.y + rowBox.height / 2)),
  ).toBeLessThanOrEqual(1);
});

test("Avatar falls back to initials on a broken image and recovers on a src change", async ({
  page,
}) => {
  await mount(page);
  const image = page.locator('#report-row [data-slot="avatar-image"]');
  const initials = page.locator('#report-row [data-slot="avatar-initials"]');
  await expect(image).not.toHaveAttribute("hidden", "");
  await expect(initials).toHaveText("AL");

  await update(page, { src: broken });
  await expect(image).toHaveAttribute("hidden", "");

  await update(page, { src: portrait });
  await expect(image).not.toHaveAttribute("hidden", "");
});

test("Avatar and StatusDot stay decorative unless given an accessible name", async ({ page }) => {
  await mount(page);
  await expect(page.getByRole("img", { name: "Ada Lovelace", exact: true })).toHaveCount(1);
  const decorativeAvatar = page.locator('#semantics [data-slot="avatar"]');
  await expect(decorativeAvatar).toHaveAttribute("aria-hidden", "true");
  await expect(decorativeAvatar).not.toHaveAttribute("role");
  await expect(decorativeAvatar).not.toHaveAttribute("aria-label");

  const decorativeDot = page.locator('#semantics [data-slot="status-dot"]:not([role])');
  await expect(decorativeDot).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByRole("img", { name: "Failed", exact: true })).toHaveAttribute(
    "data-status",
    "error",
  );
});

for (const scheme of ["light", "dark"] as const) {
  test(`StatusDot paints with the status tokens in ${scheme} scheme`, async ({ page }) => {
    await mount(page, { scheme });
    const dot = page.locator('#report-row [data-slot="status-dot"]');
    const expected = async (token: string) =>
      page.locator(`#token-${token}`).evaluate((el) => getComputedStyle(el).backgroundColor);
    const painted = () => dot.evaluate((el) => getComputedStyle(el).backgroundColor);

    expect(await painted()).toBe(await expected("success"));
    await update(page, { status: "error" });
    expect(await painted()).toBe(await expected("danger"));
  });
}
