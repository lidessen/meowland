import { expect, test, type Page } from "@playwright/test";

const STORY = "segmented-control-geometry";
const NAMES = ["All", "Board 12", "Notes 3", "Done"];

interface NarrowGeometry {
  docOverflow: boolean;
  control: { left: number; right: number; top: number; bottom: number };
  host: { left: number; right: number; top: number; bottom: number };
  track: number;
  scrollWidth: number;
  clientWidth: number;
  overlaps: number[];
  spills: boolean[];
  itemHeights: number[];
  labelHeights: number[];
}

interface RowHeights {
  input: number;
  button: number;
  track: number;
  itemHeights: number[];
}

/** The 220px host: page, pills and labels must stay one coherent group. */
async function narrowGeometry(page: Page): Promise<NarrowGeometry> {
  return page.evaluate(() => {
    const box = (element: Element) => {
      const bounds = element.getBoundingClientRect();
      return {
        left: bounds.left,
        right: bounds.right,
        top: bounds.top,
        bottom: bounds.bottom,
        height: bounds.bottom - bounds.top,
      };
    };
    const host = document.querySelector("[data-segmented-narrow]")!;
    const control = host.querySelector('[data-slot="segmented-control"]')!;
    const list = host.querySelector('[data-slot="segmented-control-list"]')!;
    const items = [...list.querySelectorAll<HTMLElement>('[data-slot="segmented-control-item"]')];
    const boxes = items.map(box);
    const sorted = [...boxes].sort((a, b) => a.left - b.left);
    const overlaps: number[] = [];
    for (let index = 1; index < sorted.length; index++)
      if (sorted[index]!.left < sorted[index - 1]!.right - 0.5) overlaps.push(index);
    const spills = items.map((item, index) => {
      const bounds = box(item.querySelector('[data-slot="segmented-control-item-label"]')!);
      const pill = boxes[index]!;
      return (
        bounds.left < pill.left - 0.5 ||
        bounds.right > pill.right + 0.5 ||
        bounds.top < pill.top - 0.5 ||
        bounds.bottom > pill.bottom + 0.5
      );
    });
    const documentBox = document.documentElement;
    return {
      docOverflow: documentBox.scrollWidth > documentBox.clientWidth + 0.5,
      control: box(control),
      host: box(host),
      track: box(list).height,
      scrollWidth: (list as HTMLElement).scrollWidth,
      clientWidth: (list as HTMLElement).clientWidth,
      overlaps,
      spills,
      itemHeights: boxes.map((entry) => entry.height),
      labelHeights: items.map(
        (item) => box(item.querySelector('[data-slot="segmented-control-item-label"]')!).height,
      ),
    };
  });
}

/** The adjacent field, track and action in one row. */
async function rowHeights(page: Page): Promise<RowHeights> {
  return page.evaluate(() => {
    const height = (element: Element | null) =>
      element ? element.getBoundingClientRect().height : 0;
    const row = document.querySelector("[data-segmented-height-row]")!;
    const list = row.querySelector('[data-slot="segmented-control-list"]')!;
    return {
      input: height(row.querySelector("[data-segmented-height-field]")),
      button: height(row.querySelector("[data-segmented-height-button]")),
      track: height(list),
      itemHeights: [...list.querySelectorAll('[data-slot="segmented-control-item"]')].map(height),
    };
  });
}

async function gotoStory(page: Page, theme: string) {
  await page.goto(`/canvas.html?story=${STORY}&theme=${theme}`);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
}

test.beforeEach(async ({ page }) => {
  await gotoStory(page, "ottr");
});

test("a 220px group with four mixed labels keeps one coherent row without page overflow", async ({
  page,
}) => {
  for (const theme of ["ottr", "iris"]) {
    await gotoStory(page, theme);
    const group = page.getByRole("radiogroup", { name: "Library filter" });
    for (const name of NAMES) await expect(group.getByRole("radio", { name })).toBeAttached();
    const geometry = await narrowGeometry(page);

    // The whole control stays inside its host and never spills onto the page.
    expect(geometry.docOverflow, `${theme}: document scrolled sideways`).toBe(false);
    expect(
      geometry.control.right,
      `${theme}: control right edge outside the 220px host`,
    ).toBeLessThanOrEqual(geometry.host.right + 0.5);
    expect(
      geometry.control.left,
      `${theme}: control left edge outside the host`,
    ).toBeGreaterThanOrEqual(geometry.host.left - 0.5);

    // Pills keep their label width, so the track scrolls instead of squeezing them.
    expect(
      geometry.scrollWidth,
      `${theme}: pills should hold their labels, not shrink`,
    ).toBeGreaterThan(geometry.clientWidth);
    expect(geometry.overlaps, `${theme}: pill overlap at indexes`).toEqual([]);
    expect(geometry.spills, `${theme}: labels escaping their pill at indexes`).toEqual(
      Array(NAMES.length).fill(false),
    );
    // No label stacks into a second line: every pill keeps the single-line item box.
    const inset = geometry.track - Math.max(...geometry.itemHeights);
    expect(inset, `${theme}: track inset around the pills`).toBeCloseTo(6, 0);
    for (const height of geometry.itemHeights)
      expect(height, `${theme}: stacked pill height`).toBeLessThan(30);
  }
});

test("the track matches adjacent Button and Input heights on every theme", async ({ page }) => {
  for (const theme of ["standard", "journal", "meow", "ottr", "doodle", "pine", "iris"]) {
    await gotoStory(page, theme);
    const heights = await rowHeights(page);
    expect(
      Math.abs(heights.track - heights.input),
      `${theme}: track ${heights.track}px vs input ${heights.input}px`,
    ).toBeLessThan(0.5);
    expect(
      Math.abs(heights.track - heights.button),
      `${theme}: track ${heights.track}px vs button ${heights.button}px`,
    ).toBeLessThan(0.5);
    for (const item of heights.itemHeights)
      expect(
        Math.abs(item - (heights.track - 6)),
        `${theme}: pill ${item}px vs track ${heights.track}px minus the track inset`,
      ).toBeLessThan(0.5);
  }
});

test("keyboard reaches every option, reveals it cleanly, and shows the focus ring", async ({
  page,
}) => {
  const group = page.getByRole("radiogroup", { name: "Library filter" });
  const all = group.getByRole("radio", { name: "All" });

  // A native radio group is one Tab stop: Tab enters at the checked choice and exits past it.
  await page.locator("[data-segmented-before]").focus();
  await page.keyboard.press("Tab");
  await expect(all).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("[data-segmented-height-field]")).toBeFocused();

  // Arrow to the last, off-view pill; it must be checked, revealed and visibly focused.
  await all.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  const last = group.getByRole("radio", { name: "Done" });
  await expect(last).toBeFocused();
  await expect(last).toBeChecked();
  const reveal = await page.evaluate(() => {
    const list = document.querySelector<HTMLElement>(
      '[data-segmented-narrow] [data-slot="segmented-control-list"]',
    )!;
    const items = [...list.querySelectorAll<HTMLElement>('[data-slot="segmented-control-item"]')];
    const focused = document.activeElement as HTMLElement;
    const index = items.findIndex((item) => item.contains(focused));
    const visible = list.getBoundingClientRect();
    const pill = items[index]!.getBoundingClientRect();
    const content = items[index]!.querySelector<HTMLElement>(
      '[data-slot="segmented-control-item-content"]',
    )!;
    const style = getComputedStyle(content);
    return {
      focusedIndex: index,
      revealed:
        pill.left >= visible.left - 0.5 &&
        pill.right <= visible.right + 0.5 &&
        pill.top >= visible.top - 0.5 &&
        pill.bottom <= visible.bottom + 0.5,
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineOffset: style.outlineOffset,
      outlineColor: style.outlineColor,
    };
  });
  expect(reveal.focusedIndex, "the last option holds focus").toBe(NAMES.length - 1);
  expect(reveal.revealed, "the focused pill sits fully inside the visible track").toBe(true);
  expect(reveal.outlineWidth, "focus ring width").toBe("2px");
  expect(reveal.outlineStyle, "focus ring style").toBe("solid");
  // The inset ring stays inside the pill, so the scroll track cannot clip it.
  expect(parseFloat(reveal.outlineOffset), "focus ring offset").toBeLessThanOrEqual(0);
  expect(reveal.outlineColor, "focus ring color").not.toBe("rgba(0, 0, 0, 0)");
});

test("the group keeps native radio semantics and its label names the group", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "Library filter" });
  await expect(group).toBeAttached();
  const all = group.getByRole("radio", { name: "All" });
  await expect(all).toBeChecked();
  await group.getByRole("radio", { name: "Notes 3" }).check();
  await expect(group.getByRole("radio", { name: "Notes 3" })).toBeChecked();
  await expect(all).not.toBeChecked();
  const slots = await page.evaluate(() =>
    ["segmented-control", "segmented-control-list", "segmented-control-item"].map(
      (slot) => !!document.querySelector(`[data-slot="${slot}"]`),
    ),
  );
  expect(slots, "root, list and item parts keep their slots").toEqual([true, true, true]);
});

test("group-level and item-level disabling keep selection edits out", async ({ page }) => {
  const disabledGroup = page.getByRole("radiogroup", { name: "Snap setting" });
  for (const name of ["Snap", "Free"])
    await expect(disabledGroup.getByRole("radio", { name })).toBeDisabled();
  await expect(disabledGroup).toHaveAttribute("data-disabled", "");
  await disabledGroup.getByRole("radio", { name: "Free" }).click({ force: true });
  await expect(disabledGroup.getByRole("radio", { name: "Snap" })).toBeChecked();

  const group = page.getByRole("radiogroup", { name: "Grid lines" });
  await expect(group.getByRole("radio", { name: "Off" })).toBeDisabled();
  await expect(group.getByRole("radio", { name: "On" })).toBeEnabled();
  await expect(group.getByRole("radio", { name: "Auto" })).toBeEnabled();
  await group.getByRole("radio", { name: "Auto" }).check();
  await expect(group.getByRole("radio", { name: "Auto" })).toBeChecked();
  await expect(group.getByRole("radio", { name: "Off" })).not.toBeChecked();
});

test("a right-to-left narrow group navigates and reveals in reading order", async ({ page }) => {
  const group = page.getByRole("radiogroup", { name: "RTL filter" });
  const geometry = await page.evaluate(() => {
    const documentBox = document.documentElement;
    const list = document.querySelector<HTMLElement>(
      '[data-segmented-rtl] [data-slot="segmented-control-list"]',
    )!;
    return {
      docOverflow: documentBox.scrollWidth > documentBox.clientWidth + 0.5,
      scrollWidth: list.scrollWidth,
      clientWidth: list.clientWidth,
    };
  });
  expect(geometry.docOverflow, "RTL: document scrolled sideways").toBe(false);
  expect(geometry.scrollWidth, "RTL: pills keep their labels").toBeGreaterThan(
    geometry.clientWidth,
  );

  // Visually right in RTL is the previous DOM choice. Start on the last, off-view choice:
  // ArrowRight moves to its previous DOM sibling (Notes), ArrowLeft returns to Done.
  const done = group.getByRole("radio", { name: "Done" });
  await done.focus();
  await page.keyboard.press("ArrowRight");
  const notes = group.getByRole("radio", { name: "Notes 3" });
  await expect(notes).toBeFocused();
  await expect(notes).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(done).toBeFocused();
  await expect(done).toBeChecked();
  const revealed = await page.evaluate(() => {
    const list = document.querySelector<HTMLElement>(
      '[data-segmented-rtl] [data-slot="segmented-control-list"]',
    )!;
    const items = [...list.querySelectorAll<HTMLElement>('[data-slot="segmented-control-item"]')];
    const focused = document.activeElement as HTMLElement;
    const index = items.findIndex((item) => item.contains(focused));
    const visible = list.getBoundingClientRect();
    const pill = items[index]!.getBoundingClientRect();
    return (
      pill.left >= visible.left - 0.5 &&
      pill.right <= visible.right + 0.5 &&
      pill.top >= visible.top - 0.5 &&
      pill.bottom <= visible.bottom + 0.5
    );
  });
  expect(revealed, "the RTL-focused pill sits fully inside the visible track").toBe(true);
});
