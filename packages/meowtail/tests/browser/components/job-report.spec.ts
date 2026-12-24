import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";
import type { ThemePresetName, mountJobReport, UpdateJobReportOptions } from "./job-report.fixture";

type FixtureWindow = Window & {
  mountJobReport: typeof mountJobReport;
  updateJobReport(next: UpdateJobReportOptions): void;
};

const ALL_THEMES: readonly ThemePresetName[] = [
  "standard",
  "journal",
  "meow",
  "ottr",
  "doodle",
  "pine",
  "iris",
];

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "job-report.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(page: Page, options: Parameters<typeof mountJobReport>[0] = {}) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  await page.evaluate((opts) => (window as unknown as FixtureWindow).mountJobReport(opts), options);
}

async function update(page: Page, next: UpdateJobReportOptions) {
  await page.evaluate((opts) => (window as unknown as FixtureWindow).updateJobReport(opts), next);
}

async function expectNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test("job report composes all seven components with honest roles and read-only separation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mount(page);

  await expect(page.locator('[data-slot="toggle"]')).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Replay", exact: true })).toBeDisabled();

  // Links provide navigation to sections, jobs, and artifacts.
  await expect(page.locator('nav a[data-slot="link"]')).toHaveCount(3);
  await expect(page.locator('article a[data-slot="link"]')).toHaveCount(6);

  // Badges stay read-only: no remove buttons or interactive controls inside.
  const badgeControls = await page
    .locator('[data-slot="badge"]')
    .evaluateAll(
      (badges) =>
        badges.filter((badge) => badge.querySelector("button, a, input, [tabindex]")).length,
    );
  expect(badgeControls).toBe(0);

  // StatusDots are decorative and paired with visible adjacent status text.
  const statusDots = page.locator('[data-slot="status-dot"]');
  await expect(statusDots).toHaveCount(6);
  const statusChecks = await statusDots.evaluateAll((dots) =>
    dots.map((dot) => ({
      hidden: dot.getAttribute("aria-hidden"),
      text: dot.nextElementSibling?.textContent?.trim() ?? "",
    })),
  );
  for (const check of statusChecks) {
    expect(check.hidden).toBe("true");
    expect(check.text.length).toBeGreaterThan(0);
  }

  // Progress covers ring, determinate bar, and indeterminate bar.
  await expect(
    page.getByRole("progressbar", { name: "Completed jobs", exact: true }),
  ).toHaveAttribute("value", "4");
  await expect(
    page.getByRole("progressbar", { name: /publish-release-attestation-bundle progress/ }),
  ).not.toHaveAttribute("value");

  // Spinners expose live status text.
  await expect(page.locator('[data-slot="spinner"][role="status"]')).toHaveCount(2);

  // Avatars expose img role with names and load inline SVG images or initials fallback.
  const mayaAvatar = page.locator('#overview [data-slot="avatar"]');
  await expect(mayaAvatar).toHaveAttribute("role", "img");
  await expect(mayaAvatar).toHaveAttribute("aria-label", "Maya Lin");
  await expect
    .poll(() => mayaAvatar.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  // Image error falls back to hidden img while keeping initials in place.
  await mayaAvatar
    .locator("img")
    .evaluate((image: HTMLImageElement) => (image.src = "data:image/png;base64,AAAA"));
  await expect(mayaAvatar.locator("img")).toBeHidden();
  await expect(mayaAvatar.locator('[data-slot="avatar-initials"]')).toHaveText("ML");

  expect(errors).toEqual([]);
});

test("persistent Toggle filters, keyboard focus, Link navigation, empty state, and live Progress updates", async ({
  page,
}) => {
  await mount(page);
  const count = page.getByTestId("visible-count");
  const rows = page.locator("[data-job-id]");
  const production = page.getByRole("button", { name: "Production", exact: true });
  const attention = page.getByRole("button", { name: "Attention", exact: true });
  const archived = page.getByRole("button", { name: "Archived", exact: true });
  const empty = page.getByTestId("empty-jobs");

  await expect(count).toHaveText("6 / 6");
  await expect(empty).toBeHidden();

  // Move focus with keyboard so :focus-visible engages reliably on Toggle.
  await page.getByRole("link", { name: "Artifacts", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(attention).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(production).toBeFocused();
  await expect(production).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await expect(production).toHaveAttribute("aria-pressed", "true");
  await expect(production).toHaveAttribute("data-pressed", "");
  await expect(count).toHaveText("3 / 6");
  expect(
    await rows.evaluateAll((els) => els.filter((el) => !(el as HTMLElement).hidden).length),
  ).toBe(3);

  // Combine status filter with environment filter.
  await attention.click();
  await expect(count).toHaveText("1 / 6");
  await expect(page.locator('[data-job-id="4822"]')).toBeVisible();

  // Switch to Active + Production so job 4821 is visible while updating live Progress.
  await attention.click();
  await page.getByRole("button", { name: "Active", exact: true }).click();
  await expect(count).toHaveText("1 / 6");
  await expect(page.locator('[data-job-id="4821"]')).toBeVisible();

  await update(page, { progress: 72, completed: 5 });
  await expect(
    page.getByRole("progressbar", { name: /deploy-checkout-worker-canary/ }),
  ).toHaveAttribute("value", "72");
  await expect(
    page.getByRole("progressbar", { name: "Completed jobs", exact: true }),
  ).toHaveAttribute("value", "5");
  await expect(production).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Active", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Archived alone matches zero jobs and reveals the empty state.
  await page.getByRole("button", { name: "Active", exact: true }).click();
  await production.click();
  await archived.click();
  await expect(count).toHaveText("0 / 6");
  await expect(empty).toBeVisible();

  // Reset filter and verify Link hash navigation.
  await archived.click();
  await expect(count).toHaveText("6 / 6");
  await expect(empty).toBeHidden();
  await page.getByRole("link", { name: "Artifacts", exact: true }).click();
  expect(new URL(page.url()).hash).toBe("#artifacts");
});

for (const preset of ALL_THEMES) {
  test(`dense job report holds layout and filter state in ${preset} across light/dark and wide/narrow`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await mount(page, { preset, scheme: "light" });

    const production = page.getByRole("button", { name: "Production", exact: true });
    const count = page.getByTestId("visible-count");
    await production.click();
    await expect(production).toHaveAttribute("aria-pressed", "true");
    await expect(count).toHaveText("3 / 6");
    await expectNoHorizontalOverflow(page);

    const lightBg = await page
      .locator("#host")
      .evaluate((el) => getComputedStyle(el).backgroundColor);

    // Switch to dark mode at wide viewport; filter state persists and background changes.
    await update(page, { scheme: "dark" });
    await expect(production).toHaveAttribute("aria-pressed", "true");
    await expect(count).toHaveText("3 / 6");
    await expectNoHorizontalOverflow(page);
    const darkBg = await page
      .locator("#host")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(darkBg).not.toBe(lightBg);

    // Narrow viewport (390px) in dark mode keeps long identifiers contained.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(production).toHaveAttribute("aria-pressed", "true");
    await expect(count).toHaveText("3 / 6");
    await expectNoHorizontalOverflow(page);
    const longLinkRight = await page
      .getByRole("link", { name: /deploy-checkout-worker-canary/ })
      .evaluate((el) => el.getBoundingClientRect().right);
    expect(longLinkRight).toBeLessThanOrEqual(391);

    // Narrow viewport in light mode stays overflow-free.
    await update(page, { scheme: "light" });
    await expect(production).toHaveAttribute("aria-pressed", "true");
    await expectNoHorizontalOverflow(page);

    expect(errors).toEqual([]);
  });
}

test("reduced motion stops Spinner, running StatusDot, and indeterminate Progress animations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mount(page);

  const animations = await page.evaluate(() => {
    const spinnerIcon = document.querySelector('[data-slot="spinner-icon"]');
    const runningDot = document.querySelector('[data-slot="status-dot"][data-status="running"]');
    const indeterminate = document.querySelector('[data-job-id="4826"] [data-slot="progress"]');
    return {
      spinner: spinnerIcon ? getComputedStyle(spinnerIcon).animationName : "",
      dot: runningDot ? getComputedStyle(runningDot).animationName : "",
      dotHalo: runningDot ? getComputedStyle(runningDot, "::after").animationName : "",
      progress: indeterminate ? getComputedStyle(indeterminate, "::after").animationName : "",
    };
  });

  expect(animations).toEqual({
    spinner: "none",
    dot: "none",
    dotHalo: "none",
    progress: "none",
  });
});
