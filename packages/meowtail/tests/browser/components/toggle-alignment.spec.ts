import { expect, test, type Page } from "@playwright/test";

interface ToggleCase {
  id: string;
  kind: "checkbox" | "switch";
  multiline: boolean;
  dir: "ltr" | "rtl";
  labelFirst?: boolean;
}

interface ToggleGeometry {
  direction: string;
  rootHeight: number;
  rootCenterY: number;
  controlCenterY: number;
  controlLeft: number;
  controlRight: number;
  labelHeight: number;
  labelLeft: number;
  labelRight: number;
  firstLineHeight: number;
  firstLineCenterY: number;
  overlayTrackDelta: number | null;
}

const CASES: ToggleCase[] = [
  { id: "checkbox-single-ltr", kind: "checkbox", multiline: false, dir: "ltr" },
  { id: "checkbox-multi-ltr", kind: "checkbox", multiline: true, dir: "ltr" },
  { id: "switch-single-ltr", kind: "switch", multiline: false, dir: "ltr" },
  { id: "switch-multi-ltr", kind: "switch", multiline: true, dir: "ltr" },
  {
    id: "switch-label-first-single-ltr",
    kind: "switch",
    multiline: false,
    dir: "ltr",
    labelFirst: true,
  },
  {
    id: "switch-label-first-multi-ltr",
    kind: "switch",
    multiline: true,
    dir: "ltr",
    labelFirst: true,
  },
  { id: "checkbox-single-rtl", kind: "checkbox", multiline: false, dir: "rtl" },
  { id: "checkbox-multi-rtl", kind: "checkbox", multiline: true, dir: "rtl" },
  { id: "switch-single-rtl", kind: "switch", multiline: false, dir: "rtl" },
  { id: "switch-multi-rtl", kind: "switch", multiline: true, dir: "rtl" },
  {
    id: "switch-label-first-single-rtl",
    kind: "switch",
    multiline: false,
    dir: "rtl",
    labelFirst: true,
  },
  {
    id: "switch-label-first-multi-rtl",
    kind: "switch",
    multiline: true,
    dir: "rtl",
    labelFirst: true,
  },
];

async function openFixture(page: Page) {
  await page.goto("/canvas.html?story=toggle-alignment");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
}

async function measureToggle(page: Page, item: ToggleCase): Promise<ToggleGeometry> {
  const wrapper = page.getByTestId(item.id);
  return wrapper.evaluate((container, kind) => {
    const root = container.querySelector<HTMLElement>(`[data-slot="${kind}"]`);
    const input = container.querySelector<HTMLInputElement>(`[data-slot="${kind}-input"]`);
    const control =
      kind === "switch"
        ? container.querySelector<HTMLElement>('[data-slot="switch-track"]')
        : input;
    const label = container.querySelector<HTMLLabelElement>(`[data-slot="${kind}-label"]`);
    if (!root || !input || !control || !label) {
      throw new Error(`Missing parts for ${kind}`);
    }
    const firstTextNode = [...label.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    );
    if (!firstTextNode) {
      throw new Error(`Missing first text node for ${kind}`);
    }
    const range = document.createRange();
    range.selectNodeContents(firstTextNode);
    const firstLineRect = range.getClientRects()[0];
    if (!firstLineRect) {
      throw new Error(`Missing first line rect for ${kind}`);
    }
    const rootRect = root.getBoundingClientRect();
    const controlRect = control.getBoundingClientRect();
    const labelRect = label.getBoundingClientRect();
    let overlayTrackDelta: number | null = null;
    if (kind === "switch") {
      const overlayRect = input.getBoundingClientRect();
      overlayTrackDelta = Math.max(
        Math.abs(overlayRect.top - controlRect.top),
        Math.abs(overlayRect.left - controlRect.left),
        Math.abs(overlayRect.right - controlRect.right),
        Math.abs(overlayRect.bottom - controlRect.bottom),
        Math.abs(overlayRect.width - controlRect.width),
        Math.abs(overlayRect.height - controlRect.height),
      );
    }
    return {
      direction: getComputedStyle(root).direction,
      rootHeight: rootRect.height,
      rootCenterY: rootRect.top + rootRect.height / 2,
      controlCenterY: controlRect.top + controlRect.height / 2,
      controlLeft: controlRect.left,
      controlRight: controlRect.right,
      labelHeight: labelRect.height,
      labelLeft: labelRect.left,
      labelRight: labelRect.right,
      firstLineHeight: firstLineRect.height,
      firstLineCenterY: firstLineRect.top + firstLineRect.height / 2,
      overlayTrackDelta,
    };
  }, item.kind);
}

async function assertAlignmentSuite(page: Page, pointer: "fine" | "coarse") {
  await openFixture(page);
  expect(await page.evaluate((mode) => matchMedia(`(pointer: ${mode})`).matches, pointer)).toBe(
    true,
  );

  for (const item of CASES) {
    const measured = await measureToggle(page, item);
    expect(measured.direction, `${item.id} direction`).toBe(item.dir);

    // Ensure the fixture really rendered 4 lines for multiline and 1 line for single-line.
    if (item.multiline) {
      expect(measured.labelHeight, `${item.id} should wrap to 4 lines`).toBeGreaterThan(
        measured.firstLineHeight * 3,
      );
    } else {
      expect(measured.labelHeight, `${item.id} should stay single-line`).toBeLessThan(
        measured.firstLineHeight * 1.5,
      );
      if (pointer === "coarse") {
        expect(measured.rootHeight, `${item.id} coarse touch target height`).toBe(44);
      }
      expect(
        Math.abs(measured.controlCenterY - measured.rootCenterY),
        `${item.id} control vertical centering`,
      ).toBeLessThan(1);
      expect(
        Math.abs(measured.firstLineCenterY - measured.rootCenterY),
        `${item.id} label vertical centering`,
      ).toBeLessThan(1.5);
    }

    expect(
      Math.abs(measured.controlCenterY - measured.firstLineCenterY),
      `${item.id} first-line alignment`,
    ).toBeLessThan(1.5);

    if (item.kind === "switch") {
      expect(measured.overlayTrackDelta, `${item.id} switch overlay alignment`).toBe(0);
    }

    if (item.labelFirst) {
      if (item.dir === "ltr") {
        expect(measured.labelRight, `${item.id} LTR label-first order`).toBeLessThanOrEqual(
          measured.controlLeft,
        );
      } else {
        expect(measured.labelLeft, `${item.id} RTL label-first order`).toBeGreaterThanOrEqual(
          measured.controlRight,
        );
      }
    } else if (item.dir === "ltr") {
      expect(measured.controlRight, `${item.id} LTR order`).toBeLessThanOrEqual(measured.labelLeft);
    } else {
      expect(measured.controlLeft, `${item.id} RTL order`).toBeGreaterThanOrEqual(
        measured.labelRight,
      );
    }
  }

  for (const item of CASES) {
    const wrapper = page.getByTestId(item.id);
    const input = wrapper.locator(`[data-slot="${item.kind}-input"]`);
    const label = wrapper.locator(`[data-slot="${item.kind}-label"]`);
    await expect(input, `${item.id} initial unchecked`).not.toBeChecked();
    await label.click();
    await expect(input, `${item.id} toggled by label click`).toBeChecked();
    await input.focus();
    await page.keyboard.press("Space");
    await expect(input, `${item.id} toggled by Space`).not.toBeChecked();
  }
}

test.describe("fine pointer", () => {
  test("aligns checkbox and switch controls to the first line in LTR and RTL", async ({ page }) => {
    await assertAlignmentSuite(page, "fine");
  });
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("aligns checkbox and switch controls and keeps 44px single-line height", async ({
    page,
  }) => {
    await assertAlignmentSuite(page, "coarse");
  });
});
