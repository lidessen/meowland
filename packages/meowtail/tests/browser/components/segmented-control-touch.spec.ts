import { expect, test } from "@playwright/test";

const STORY = "segmented-control-geometry";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  await page.goto(`/canvas.html?story=${STORY}&theme=ottr`);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
});

test("a coarse pointer reports touch media and raises the track to the large control height", async ({
  page,
}) => {
  const media = await page.evaluate(() => ({
    coarse: matchMedia("(pointer: coarse)").matches,
    hoverNone: matchMedia("(hover: none)").matches,
  }));
  expect(media.coarse, "(pointer: coarse) matches").toBe(true);
  expect(media.hoverNone, "(hover: none) matches").toBe(true);

  const heights = await page.evaluate(() => {
    const height = (element: Element | null) =>
      element ? element.getBoundingClientRect().height : 0;
    const width = (element: Element) => element.getBoundingClientRect().width;
    const row = document.querySelector("[data-segmented-height-row]")!;
    const list = row.querySelector('[data-slot="segmented-control-list"]')!;
    const content = list.querySelector<HTMLElement>(
      '[data-slot="segmented-control-item-content"]',
    )!;
    const listStyle = getComputedStyle(list);
    return {
      track: height(list),
      contentMinHeight: parseFloat(getComputedStyle(content).minHeight),
      padding: {
        top: parseFloat(listStyle.paddingTop),
        right: parseFloat(listStyle.paddingRight),
        bottom: parseFloat(listStyle.paddingBottom),
        left: parseFloat(listStyle.paddingLeft),
      },
      items: [...list.querySelectorAll('[data-slot="segmented-control-item"]')].map((item) => {
        const input = item.querySelector("input")!;
        return {
          width: width(item),
          inputWidth: width(input),
          inputHeight: height(input),
        };
      }),
      input: height(row.querySelector("[data-segmented-height-field]")),
      button: height(row.querySelector("[data-segmented-height-button]")),
    };
  });
  // The touch field on the same row sets the field-surface 44px expectation; the track matches it.
  expect(heights.track, "coarse track height").toBeGreaterThanOrEqual(44);
  expect(
    Math.abs(heights.track - heights.input),
    "coarse track matches the adjacent field height",
  ).toBeLessThan(0.5);
  // The track keeps the same track inset on all four sides so the active pill is not clipped.
  expect(heights.padding.top, "coarse track top inset").toBeCloseTo(3, 0);
  expect(heights.padding.right, "coarse track right inset").toBeCloseTo(3, 0);
  expect(heights.padding.bottom, "coarse track bottom inset").toBeCloseTo(3, 0);
  expect(heights.padding.left, "coarse track left inset").toBeCloseTo(3, 0);
  expect(heights.contentMinHeight, "coarse pill fits inside the track inset").toBeCloseTo(
    heights.track - heights.padding.top - heights.padding.bottom,
    0,
  );
  // Every pill stretches its native radio across the full 44px target: its touch hit area.
  for (const item of heights.items) {
    expect(item.width, "coarse pill touch width").toBeGreaterThanOrEqual(44);
    expect(item.inputWidth, "coarse radio touch width").toBeGreaterThanOrEqual(44);
    expect(item.inputHeight, "coarse radio touch height").toBeGreaterThanOrEqual(44);
    expect(
      Math.abs(item.inputHeight - heights.track),
      "coarse radio covers the full track height",
    ).toBeLessThan(0.5);
  }
});

test("coarse pills still hold their labels inside the track without page overflow", async ({
  page,
}) => {
  const geometry = await page.evaluate(() => {
    const host = document.querySelector("[data-segmented-narrow]")!;
    const list = host.querySelector<HTMLElement>('[data-slot="segmented-control-list"]')!;
    const items = [...list.querySelectorAll('[data-slot="segmented-control-item"]')];
    const boxes = items.map((item) => {
      const bounds = item.getBoundingClientRect();
      return { left: bounds.left, right: bounds.right };
    });
    const sorted = [...boxes].sort((a, b) => a.left - b.left);
    const overlaps: number[] = [];
    for (let index = 1; index < sorted.length; index++)
      if (sorted[index]!.left < sorted[index - 1]!.right - 0.5) overlaps.push(index);
    return {
      docOverflow:
        document.documentElement.scrollWidth > document.documentElement.clientWidth + 0.5,
      overlaps,
      scrollWidth: list.scrollWidth,
      clientWidth: list.clientWidth,
    };
  });
  expect(geometry.docOverflow, "document scrolled sideways").toBe(false);
  expect(geometry.overlaps, "overlapping pill indexes").toEqual([]);
  expect(geometry.scrollWidth).toBeGreaterThan(geometry.clientWidth);
});
