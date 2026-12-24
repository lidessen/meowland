import { expect, test, type Locator, type Page } from "@playwright/test";
import { resolve } from "node:path";
import type { mountTabs } from "./tabs-layout.fixture";

type FixtureWindow = Window & {
  mountTabs: typeof mountTabs;
  updateTabs(next: { value?: string; items?: string[]; badge?: string }): void;
};

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "tabs-layout.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(page: Page, options: Parameters<typeof mountTabs>[0] = {}) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  await page.evaluate(
    (options) => (window as unknown as FixtureWindow).mountTabs(options),
    options,
  );
  return page.getByRole("tablist");
}

async function update(page: Page, next: Parameters<FixtureWindow["updateTabs"]>[0]) {
  await page.evaluate((next) => (window as unknown as FixtureWindow).updateTabs(next), next);
}

function marker(list: Locator) {
  return list.locator('[data-slot="tabs-indicator"]');
}

async function expectAligned(list: Locator, orientation = "horizontal") {
  await expect
    .poll(() =>
      list.evaluate((element, orientation) => {
        const tab = element.querySelector('[aria-selected="true"]')?.getBoundingClientRect();
        const edge = element
          .querySelector('[data-slot="tabs-indicator"][data-measured]')
          ?.getBoundingClientRect();
        if (!tab || !edge) return Infinity;
        if (orientation === "horizontal")
          return Math.max(
            Math.abs(tab.left - edge.left),
            Math.abs(tab.right - edge.right),
            Math.abs(tab.bottom - edge.bottom),
          );
        const side = getComputedStyle(element).direction === "rtl" ? "right" : "left";
        return Math.max(
          Math.abs(tab.top - edge.top),
          Math.abs(tab.bottom - edge.bottom),
          Math.abs(tab[side] - edge[side]),
        );
      }, orientation),
    )
    .toBeLessThanOrEqual(1);
}

test("one tab indicator follows selection and layout, including RTL and reduced motion", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=tabs");
  const list = page.getByRole("tablist", { name: "Project views" });
  const indicator = marker(list);
  const overview = list.getByRole("tab", { name: "Overview", exact: true });
  const notes = list.getByRole("tab", { name: "Work notes", exact: true });
  await expect(indicator).toHaveCount(1);
  await expectAligned(list);
  const initialWidth = (await list.boundingBox())!.width;
  await notes.click();
  await expect(notes).toHaveAttribute("aria-selected", "true");
  expect((await list.boundingBox())!.width).toBeCloseTo(initialWidth, 0);
  await expectAligned(list);
  await page.setViewportSize({ width: 390, height: 844 });
  await expectAligned(list);
  await list.evaluate((element) => element.setAttribute("dir", "rtl"));
  await overview.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(notes).toBeFocused();
  await expectAligned(list);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(indicator).toHaveCSS("transition-duration", "0s");
  await page.keyboard.press("Home");
  await expect(overview).toHaveAttribute("aria-selected", "true");
  await expectAligned(list);
});

test("intrinsic tabs align through gap, padding, content, and keyed changes", async ({ page }) => {
  const list = await mount(page);
  await page.addStyleTag({
    content: '#host [role="tablist"] { width: 410px; gap: 8px; padding-inline: 4px }',
  });
  const sizes = await list.getByRole("tab").evaluateAll((tabs) =>
    tabs.map((tab) => {
      const label = document.createRange();
      label.selectNodeContents(tab);
      return {
        width: tab.clientWidth,
        fits: label.getBoundingClientRect().width <= tab.clientWidth,
      };
    }),
  );
  expect(sizes.every(({ fits }) => fits)).toBe(true);
  expect(sizes[1]!.width).toBeGreaterThan(sizes[0]!.width * 2);
  await update(page, { value: "files" });
  const selected = list.getByRole("tab", { selected: true });
  await expect(selected).toHaveText("Files");
  await expectAligned(list);
  const before = (await selected.boundingBox())!;
  const listWidth = (await list.boundingBox())!.width;
  await page.addStyleTag({
    content: '#host [role="tablist"] { gap: 19px }',
  });
  await expectAligned(list);
  expect((await list.boundingBox())!.width).toBe(listWidth);
  expect((await selected.boundingBox())!.width).toBe(before.width);
  expect((await selected.boundingBox())!.x - before.x).toBeCloseTo(22);
  await list.evaluate((element) => {
    element.style.paddingInline = "12px";
  });
  await expectAligned(list);
  expect((await selected.boundingBox())!.x - before.x).toBeCloseTo(30);

  const afterPadding = (await selected.boundingBox())!.x;
  await update(page, { badge: "12 new" });
  await expectAligned(list);
  expect((await selected.boundingBox())!.x).toBeGreaterThan(afterPadding);
  await update(page, { items: ["activity", "files", "a"] });
  await expect(list.getByRole("tab")).toHaveText(["Activity", "Files", "A12 new"]);
  await expectAligned(list);
  await update(page, { items: ["files", "a", "activity"] });
  await expect(list.getByRole("tab").first()).toHaveText("Files");
  await expectAligned(list);
  await update(page, { items: ["a", "activity"] });
  await expect(marker(list)).toBeHidden();
  await update(page, { items: ["a", "activity", "files"] });
  await expectAligned(list);

  await expect(selected).toHaveCSS("white-space", "nowrap");
  expect(await selected.evaluate((tab) => getComputedStyle(tab, "::after").content)).toBe("none");
  const writes = await marker(list).evaluate(async (element) => {
    let writes = 0;
    const observer = new MutationObserver((records) => {
      writes += records.length;
    });
    observer.observe(element, { attributes: true });
    for (let frame = 0; frame < 4; frame++)
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    observer.disconnect();
    return writes;
  });
  expect(writes).toBe(0);
});

test("equal flex tracks and inherited direction changes keep the indicator aligned", async ({
  page,
}) => {
  const list = await mount(page);
  await page.addStyleTag({
    content:
      '#host [role="tablist"] { width: 960px; gap: 12px } #host [role="tab"] { flex: 1 1 0 }',
  });
  await update(page, { value: "files" });
  const widths = await list
    .getByRole("tab")
    .evaluateAll((tabs) => tabs.map((tab) => tab.clientWidth));
  expect(new Set(widths).size).toBe(1);
  await expectAligned(list);
  await page.locator("#host").evaluate((host) => {
    host.setAttribute("dir", "rtl");
  });
  await expectAligned(list);
});

for (const orientation of ["horizontal", "vertical"] as const) {
  for (const direction of ["ltr", "rtl"] as const) {
    test(`${orientation} ${direction} keyboard reveal stays in the list in manual mode`, async ({
      page,
    }) => {
      const list = await mount(page, { orientation, direction });
      await page.locator("#host").evaluate((host) => {
        host.style.cssText = "margin-top: 300px; margin-bottom: 900px";
        window.scrollTo(0, 240);
      });
      await list.evaluate((element, orientation) => {
        element.style.cssText =
          orientation === "horizontal"
            ? "width: 255px; gap: 12px; padding-inline: 10px; scroll-padding-inline: 10px"
            : "height: 108px; gap: 12px; padding-block: 10px; scroll-padding-block: 10px";
      }, orientation);
      const start = list.getByRole("tab", { name: "A", exact: true });
      const end = list.getByRole("tab", { name: "Notes" });
      const files = list.getByRole("tab", { name: "Files" });
      const settings = list.getByRole("tab", { name: "Project notification settings" });
      const expectRevealed = async (tab: Locator) => {
        await expect(tab).toBeFocused();
        expect(
          await tab.evaluate((tab, orientation) => {
            const list = tab.closest('[role="tablist"]') as HTMLElement;
            const a = tab.getBoundingClientRect();
            const b = list.getBoundingClientRect();
            const left = b.left + list.clientLeft;
            const top = b.top + list.clientTop;
            return orientation === "horizontal"
              ? a.left >= left + 9 && a.right <= left + list.clientWidth - 9
              : a.top >= top + 9 && a.bottom <= top + list.clientHeight - 9;
          }, orientation),
        ).toBe(true);
      };

      await start.focus();
      const pageScroll = await page.evaluate(() => window.scrollY);
      const forward =
        orientation === "vertical" ? "ArrowDown" : direction === "rtl" ? "ArrowLeft" : "ArrowRight";
      await page.keyboard.press(forward);
      await expectRevealed(settings);
      await page.keyboard.press(forward);
      await expectRevealed(files);
      await page.keyboard.press("End");
      await expectRevealed(end);
      await page.keyboard.press(
        orientation === "vertical" ? "ArrowUp" : direction === "rtl" ? "ArrowRight" : "ArrowLeft",
      );
      await expectRevealed(files);
      await page.keyboard.press("Home");
      await expectRevealed(start);
      await expect(start).toHaveAttribute("aria-selected", "true");
      expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll);
      await update(page, { value: "notes" });
      await expectAligned(list, orientation);
      await end.focus();
      await expectAligned(list, orientation);
    });
  }
}

async function expectTabVisible(tab: Locator) {
  await expect
    .poll(() =>
      tab.evaluate((element) => {
        const list = element.closest<HTMLElement>('[role="tablist"]');
        if (!list) return Infinity;
        const tabRect = element.getBoundingClientRect();
        const listRect = list.getBoundingClientRect();
        const left = listRect.left + list.clientLeft;
        const right = left + list.clientWidth;
        const top = listRect.top + list.clientTop;
        const bottom = top + list.clientHeight;
        return Math.max(
          left - tabRect.left,
          tabRect.right - right,
          top - tabRect.top,
          tabRect.bottom - bottom,
          0,
        );
      }),
    )
    .toBeLessThanOrEqual(1);
}

async function waitFrames(page: Page, count = 3) {
  await page.evaluate(async (count) => {
    for (let i = 0; i < count; i++)
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  }, count);
}

const regressionItems = ["profile", "notifications", "api-keys"];
const regressionLabels = {
  profile: "Profile",
  notifications: "Notification preferences",
  "api-keys": "API keys",
};

for (const indicator of [true, false]) {
  const mode = indicator ? "with indicator" : "without indicator";

  test(`manual-mode 320px End -> Enter -> gap 0 to 12px reveals active tab (${mode})`, async ({
    page,
  }) => {
    const list = await mount(page, {
      indicator,
      activation: "manual",
      initialItems: regressionItems,
      labels: regressionLabels,
      initialValue: "profile",
    });
    await list.evaluate((element) => {
      element.style.width = "320px";
      element.style.gap = "0px";
    });
    await waitFrames(page);
    const widthBefore = (await list.boundingBox())!.width;
    expect(widthBefore).toBe(320);

    const profile = list.getByRole("tab", { name: "Profile" });
    const apiKeys = list.getByRole("tab", { name: "API keys" });
    await profile.focus();
    await page.keyboard.press("End");
    await expect(apiKeys).toBeFocused();
    await expectTabVisible(apiKeys);
    await page.keyboard.press("Enter");
    await expect(apiKeys).toHaveAttribute("aria-selected", "true");
    if (indicator) await expectAligned(list);

    await list.evaluate((element) => {
      element.style.gap = "12px";
    });
    await expect(list).toHaveJSProperty("clientWidth", 320);
    await expect
      .poll(() => list.evaluate((element) => element.scrollWidth > element.clientWidth))
      .toBe(true);
    await expectTabVisible(apiKeys);
    expect((await list.boundingBox())!.width).toBe(widthBefore);
    if (indicator) await expectAligned(list);
  });

  test(`initial and programmatic selection reveal active tab without scrolling page (${mode})`, async ({
    page,
  }) => {
    await page.setContent(
      '<style>#host [role="tablist"] { width: 320px; gap: 12px }</style><div style="height: 400px"></div><div id="scroller" style="height: 120px; overflow: auto"><div style="height: 80px"></div><div id="host"></div><div style="height: 400px"></div></div><div style="height: 900px"></div>',
    );
    const result = await bundle;
    expect(result.success).toBe(true);
    await page.addScriptTag({ content: await result.outputs[0]!.text() });
    await page.evaluate(
      (options) => {
        window.scrollTo(0, 200);
        document.getElementById("scroller")!.scrollTop = 40;
        (window as unknown as FixtureWindow).mountTabs(options);
      },
      {
        indicator,
        activation: "manual" as const,
        initialItems: regressionItems,
        labels: regressionLabels,
        initialValue: "api-keys",
      },
    );
    const list = page.getByRole("tablist");
    const profile = list.getByRole("tab", { name: "Profile" });
    const apiKeys = list.getByRole("tab", { name: "API keys" });
    await expectTabVisible(apiKeys);
    if (indicator) await expectAligned(list);
    expect(await page.evaluate(() => window.scrollY)).toBe(200);
    expect(await page.evaluate(() => document.getElementById("scroller")!.scrollTop)).toBe(40);

    await update(page, { value: "profile" });
    await expectTabVisible(profile);
    await profile.focus();
    await update(page, { value: "api-keys" });
    await expectTabVisible(apiKeys);
    if (indicator) await expectAligned(list);
    expect(await page.evaluate(() => window.scrollY)).toBe(200);
    expect(await page.evaluate(() => document.getElementById("scroller")!.scrollTop)).toBe(40);

    // Subsequent layout change still preserves the newly selected active tab even though
    // DOM focus stayed on the previously active tab.
    await list.evaluate((element) => {
      element.style.gap = "20px";
    });
    await waitFrames(page);
    await expectTabVisible(apiKeys);
    if (indicator) await expectAligned(list);
  });

  test(`manual focused tab precedence and deliberate user scroll are respected (${mode})`, async ({
    page,
  }) => {
    const list = await mount(page, {
      indicator,
      activation: "manual",
      initialItems: regressionItems,
      labels: regressionLabels,
      initialValue: "profile",
    });
    await list.evaluate((element) => {
      element.style.width = "320px";
      element.style.gap = "0px";
    });
    await waitFrames(page);

    const profile = list.getByRole("tab", { name: "Profile" });
    const apiKeys = list.getByRole("tab", { name: "API keys" });

    // Manual focus on another tab wins over active tab during layout change.
    await profile.focus();
    await page.keyboard.press("End");
    await expect(apiKeys).toBeFocused();
    await expect(profile).toHaveAttribute("aria-selected", "true");
    await expectTabVisible(apiKeys);
    await list.evaluate((element) => {
      element.style.gap = "12px";
    });
    await waitFrames(page);
    await expectTabVisible(apiKeys);
    expect(await list.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);

    // Manual focus on another tab also prevents programmatic selection from stealing scroll.
    const scrollBeforeProgrammatic = await list.evaluate((element) => element.scrollLeft);
    await update(page, { value: "notifications" });
    await waitFrames(page);
    expect(await list.evaluate((element) => element.scrollLeft)).toBe(scrollBeforeProgrammatic);
    await expectTabVisible(apiKeys);

    // User selects active tab, then deliberately scrolls it out of view.
    await page.keyboard.press("Enter");
    await expect(apiKeys).toHaveAttribute("aria-selected", "true");
    await expectTabVisible(apiKeys);
    await list.evaluate((element) => {
      element.scrollLeft = 0;
    });
    await waitFrames(page);
    await list.evaluate((element) => {
      element.style.gap = "20px";
    });
    await waitFrames(page);
    expect(await list.evaluate((element) => element.scrollLeft)).toBe(0);
    if (indicator) await expectAligned(list);
  });
}

test("CSS alone distinguishes the selected tab, including in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const list = await mount(page, { indicator: false, orientation: "vertical", direction: "rtl" });
  await update(page, { value: "files" });
  const selected = list.getByRole("tab", { selected: true });
  await expect(marker(list)).toHaveCount(0);
  const edge = await selected.evaluate((tab) => {
    const computed = getComputedStyle(tab, "::after");
    const reference = document.createElement("span");
    reference.style.cssText = "background: Highlight; forced-color-adjust: none";
    document.body.append(reference);
    const highlight = getComputedStyle(reference).backgroundColor;
    reference.remove();
    return {
      content: computed.content,
      width: computed.width,
      background: computed.backgroundColor,
      highlight,
    };
  });
  expect(edge).toMatchObject({ content: '""', width: "2px", background: edge.highlight });
});

for (const theme of ["standard", "journal", "meow", "ottr", "doodle", "pine", "iris"]) {
  test(`Tabs smoke test in the ${theme} theme`, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 760 });
    await page.goto(`/canvas.html?story=tabs&theme=${theme}`);
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    await expect(page.getByRole("combobox", { name: "Theme", exact: true })).toHaveValue(theme);
    await page.evaluate(() => document.fonts.ready);
    const list = page.getByRole("tablist", { name: "Project views" });
    await list.getByRole("tab", { name: "Overview" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(list.getByRole("tab", { name: "Work notes" })).toBeFocused();
    await expect(list.getByRole("tab", { selected: true })).toHaveText("Work notes");
    await expectAligned(list);
    const path = process.env.TABS_SCREENSHOTS
      ? resolve(process.env.TABS_SCREENSHOTS, `${theme}.png`)
      : info.outputPath(`${theme}.png`);
    await page.screenshot({ path });
    expect(errors).toEqual([]);
  });
}
