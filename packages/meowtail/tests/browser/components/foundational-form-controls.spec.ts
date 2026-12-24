import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";
import type {
  mountFoundationalFormControls,
  UpdateControls,
} from "./foundational-form-controls.fixture";

type FixtureWindow = Window & {
  mountFoundationalFormControls: typeof mountFoundationalFormControls;
  updateFoundationalFormControls(next: UpdateControls): void;
};

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "foundational-form-controls.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(
  page: Page,
  options: Parameters<typeof mountFoundationalFormControls>[0] = {},
) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  await page.evaluate(
    (opts) => (window as unknown as FixtureWindow).mountFoundationalFormControls(opts),
    options,
  );
}

async function update(page: Page, next: UpdateControls) {
  await page.evaluate(
    (opts) => (window as unknown as FixtureWindow).updateFoundationalFormControls(opts),
    next,
  );
}

test("Fieldset and Field propagate labels, live errors, and disabled state across all controls", async ({
  page,
}) => {
  await mount(page);

  const fieldset = page.getByRole("group", { name: "Workspace preferences" });
  await expect(fieldset).toHaveAccessibleDescription("Applies to all fields below.");

  const notes = page.getByRole("textbox", { name: "Notes" });
  const search = page.getByRole("searchbox", { name: "Search" });
  const limit = page.getByRole("spinbutton", { name: "Limit" });
  const volume = page.getByRole("slider", { name: "Volume" });
  const mode = page.getByRole("combobox", { name: "Mode" });
  const all = [
    { locator: notes, desc: "Multiline release summary." },
    { locator: search, desc: "Filter matching records." },
    { locator: limit, desc: "Maximum items per page." },
    { locator: volume, desc: "Notification level." },
    { locator: mode, desc: "Execution profile." },
  ];

  // Edit drafts before toggling live error state.
  await notes.fill("updated notes");
  await search.fill("updated query");
  await limit.fill("24");
  await limit.press("Tab");
  await mode.selectOption("balanced");

  for (const { locator, desc } of all) {
    await expect(locator).toHaveAccessibleDescription(desc);
    await expect(locator).not.toHaveAttribute("aria-invalid", "true");
  }

  // Live error reaches every control without clearing drafts.
  await update(page, { error: "Fix this value." });
  for (const { locator, desc } of all) {
    await expect(locator).toHaveAttribute("aria-invalid", "true");
    await expect(locator).toHaveAttribute("data-invalid", "");
    await expect(locator).toHaveAccessibleDescription(`${desc} Fix this value.`);
  }
  await expect(notes).toHaveValue("updated notes");
  await expect(search).toHaveValue("updated query");
  await expect(limit).toHaveValue("24");
  await expect(mode).toHaveValue("balanced");

  // Ancestor Fieldset disabled propagates natively and removes entries from FormData.
  await update(page, { fieldsetDisabled: true });
  for (const { locator } of all) await expect(locator).toBeDisabled();
  const limitRoot = limit.locator('xpath=ancestor::*[@data-slot="number-input"]');
  await expect(limitRoot.getByRole("button", { name: "Increase" })).toBeDisabled();
  await expect(limitRoot.getByRole("button", { name: "Decrease" })).toBeDisabled();

  const entries = await page
    .locator("#controls-form")
    .evaluate((form: HTMLFormElement) => [...new FormData(form).entries()]);
  expect(entries).toEqual([]);
});

test("single-line controls share outer height across schemes and densities while keeping drafts", async ({
  page,
}) => {
  await mount(page, { scheme: "light", density: "comfortable" });
  const search = page.getByRole("searchbox", { name: "Search" });
  const limit = page.getByRole("spinbutton", { name: "Limit" });
  const mode = page.getByRole("combobox", { name: "Mode" });
  const notes = page.getByRole("textbox", { name: "Notes" });

  await notes.fill("kept draft");
  await search.fill("kept query");

  const measureHeights = () =>
    page.evaluate(() => {
      const h = (selector: string) =>
        document.querySelector<HTMLElement>(selector)?.getBoundingClientRect().height ?? 0;
      const rootOf = (name: string, part: string) =>
        document.querySelector<HTMLElement>(`[name="${name}"]`)?.closest<HTMLElement>(part)
          ?.getBoundingClientRect().height ?? 0;
      return {
        search: rootOf("query", '[data-slot="search-input"]'),
        number: rootOf("limit", '[data-slot="number-input"]'),
        select: h('[name="mode"]'),
      };
    });

  expect(await measureHeights()).toEqual({ search: 36, number: 36, select: 36 });

  await update(page, { scheme: "dark", density: "compact" });
  expect(await measureHeights()).toEqual({ search: 32, number: 32, select: 32 });
  await expect(notes).toHaveValue("kept draft");
  await expect(search).toHaveValue("kept query");
  await expect(limit).toHaveValue("10");
  await expect(mode).toHaveValue("fast");
});

test("NumberInput, Slider, and NativeSelect keep a write made immediately after form.reset()", async ({
  page,
}) => {
  await mount(page);
  await update(page, { resetThenWrite: true });
  await page.waitForTimeout(50);

  await expect(page.getByRole("spinbutton", { name: "Limit" })).toHaveValue("77");
  await expect(page.getByRole("slider", { name: "Volume" })).toHaveValue("80");
  await expect(page.getByRole("combobox", { name: "Mode" })).toHaveValue("thorough");
});

// --- Expected-failure bug probes grounded in source at 64151be4 ---

test("Textarea and SearchInput keep a write made immediately after form.reset()", async ({
  page,
}) => {
  // Known bug at 64151be4: src/internal/text-control.ts installs its own setTimeout reset handler
  // instead of using bindFormReset with a revision check, so delayed resets overwrite newer writes.
  test.fail();
  await mount(page);
  await update(page, { resetThenWrite: true });
  await page.waitForTimeout(50);

  await expect(page.getByRole("textbox", { name: "Notes" })).toHaveValue("after-reset");
  await expect(page.getByRole("searchbox", { name: "Search" })).toHaveValue("after-reset");
});

test("readOnly NumberInput with steppers keeps read-only contrast and cursor", async ({ page }) => {
  // Known bug at 64151be4: NumberInputDecrement/Increment receive native disabled under readOnly,
  // matching :has(:disabled) in field-surface.styles.ts (after :has([readonly])).
  test.fail();
  await mount(page);
  const styles = await page.evaluate(() => {
    const read = (el: Element | null) => {
      const s = getComputedStyle(el!);
      return { color: s.color, cursor: s.cursor, borderColor: s.borderTopColor };
    };
    const roTextarea = document.querySelector('[aria-label="Read-only notes"]');
    const roNumber = document
      .querySelector('[aria-label="Read-only limit"]')
      ?.closest('[data-slot="number-input"]');
    return { roTextarea: read(roTextarea), roNumber: read(roNumber ?? null) };
  });

  expect(styles.roNumber.color).toBe(styles.roTextarea.color);
  expect(styles.roNumber.cursor).not.toBe("not-allowed");
});

test("readOnly NativeSelect uses the read-only field surface", async ({ page }) => {
  // Known bug at 64151be4: field-surface.styles.ts readOnly selector omits NativeSelect [data-readonly].
  test.fail();
  await mount(page);
  const styles = await page.evaluate(() => {
    const read = (selector: string) => {
      const s = getComputedStyle(document.querySelector(selector)!);
      return { backgroundColor: s.backgroundColor, borderColor: s.borderTopColor };
    };
    return {
      roTextarea: read('[aria-label="Read-only notes"]'),
      roSelect: read('[aria-label="Read-only mode"]'),
    };
  });

  expect(styles.roSelect.backgroundColor).toBe(styles.roTextarea.backgroundColor);
  expect(styles.roSelect.borderColor).toBe(styles.roTextarea.borderColor);
});

test("disabled single-line NativeSelect shows not-allowed cursor", async ({ page }) => {
  // Known bug at 64151be4: nativeInputStyles mounts after fieldSurfaceStyles in theme/index.ts;
  // zero-specificity cursor: pointer overrides :disabled cursor: not-allowed.
  test.fail();
  await mount(page);
  const cursor = await page
    .getByRole("combobox", { name: "Disabled mode" })
    .evaluate((el) => getComputedStyle(el).cursor);
  expect(cursor).toBe("not-allowed");
});

test("multiple NativeSelect keeps a visible focus ring on keyboard focus", async ({ page }) => {
  // Known bug at 64151be4: nativeInputStyles mounts after fieldSurfaceStyles in theme/index.ts;
  // zero-specificity box-shadow: none wipes out the focus ring on multiple/size>1 selects.
  test.fail();
  await mount(page);
  await page.locator("#before-multiple").focus();
  await page.keyboard.press("Tab");
  const multiple = page.getByRole("listbox", { name: "Multiple modes" });
  await expect(multiple).toBeFocused();
  const boxShadow = await multiple.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(boxShadow).not.toBe("none");
});

test("readOnly Slider is visually distinguishable from an editable Slider", async ({ page }) => {
  // Known bug at 64151be4: slider.styles.ts defines no [data-readonly] or [aria-readonly="true"] rule.
  test.fail();
  await mount(page);
  const styles = await page.evaluate(() => {
    const read = (label: string) => {
      const control = document.querySelector<HTMLInputElement>(
        `[aria-label="${label}"], [name="${label}"]`,
      )!;
      const root = control.closest('[data-slot="slider"]')!;
      const track = root.querySelector('[data-slot="slider-track"]')!;
      return {
        cursor: getComputedStyle(control).cursor,
        trackBackground: getComputedStyle(track).backgroundImage,
      };
    };
    return {
      editable: read("volume"),
      readOnly: read("Read-only volume"),
    };
  });

  expect(
    styles.readOnly.cursor !== styles.editable.cursor ||
      styles.readOnly.trackBackground !== styles.editable.trackBackground,
  ).toBe(true);
});

test("Slider thumb shows a visible hover change", async ({ page }) => {
  // Known bug at 64151be4: slider.styles.ts hover rule repeats the resting uiTokens.shadow.knob.
  test.fail();
  await mount(page);
  const volume = page.getByRole("slider", { name: "Volume" });
  const readThumb = () =>
    volume.evaluate((el) => {
      const thumb = el
        .closest('[data-slot="slider"]')!
        .querySelector('[data-slot="slider-thumb"]')!;
      const s = getComputedStyle(thumb);
      return `${s.boxShadow}|${s.backgroundColor}|${s.borderTopColor}|${s.transform}`;
    });
  const before = await readThumb();
  await volume.hover();
  const after = await readThumb();
  expect(after).not.toBe(before);
});

test.describe("coarse pointer", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("field-surface roots hit 44px height and 16px font size", async ({ page }) => {
    await mount(page);
    const metrics = await page.evaluate(() => {
      const styleOf = (selector: string) => {
        const el = document.querySelector<HTMLElement>(selector)!;
        return {
          height: el.getBoundingClientRect().height,
          fontSize: getComputedStyle(el).fontSize,
        };
      };
      return {
        textarea: styleOf('[name="notes"]'),
        searchRoot: {
          height: document
            .querySelector('[name="query"]')!
            .closest<HTMLElement>('[data-slot="search-input"]')!
            .getBoundingClientRect().height,
          fontSize: getComputedStyle(document.querySelector('[name="query"]')!).fontSize,
        },
        numberRoot: {
          height: document
            .querySelector('[name="limit"]')!
            .closest<HTMLElement>('[data-slot="number-input"]')!
            .getBoundingClientRect().height,
          fontSize: getComputedStyle(document.querySelector('[name="limit"]')!).fontSize,
        },
        select: styleOf('[name="mode"]'),
      };
    });

    expect(metrics.textarea.fontSize).toBe("16px");
    expect(metrics.searchRoot.height).toBe(44);
    expect(metrics.numberRoot).toEqual({ height: 44, fontSize: "16px" });
    expect(metrics.select).toEqual({ height: 44, fontSize: "16px" });
  });

  test("SearchInput control, NumberInput steppers, and Slider control meet coarse-pointer targets", async ({
    page,
  }) => {
    // Known gaps at 64151be4: search-input.styles.ts hardcodes body font (14px, not inherited
    // 16px touchField) and control min-height at regular - 2px; number-input.styles.ts leaves
    // steppers at 28px; slider.styles.ts has no @media (pointer: coarse) rule.
    test.fail();
    await mount(page);
    const metrics = await page.evaluate(() => {
      const h = (el: Element | null) => el?.getBoundingClientRect().height ?? 0;
      const searchControl = document.querySelector<HTMLElement>('[name="query"]')!;
      const numberRoot = document
        .querySelector('[name="limit"]')!
        .closest('[data-slot="number-input"]')!;
      return {
        searchControlHeight: h(searchControl),
        searchControlFontSize: getComputedStyle(searchControl).fontSize,
        numberDecrement: h(numberRoot.querySelector('[data-slot="number-input-decrement"]')),
        numberIncrement: h(numberRoot.querySelector('[data-slot="number-input-increment"]')),
        sliderControl: h(document.querySelector('[name="volume"]')),
      };
    });

    expect(metrics.searchControlFontSize).toBe("16px");
    expect(metrics.searchControlHeight).toBeGreaterThanOrEqual(42);
    expect(metrics.numberDecrement).toBeGreaterThanOrEqual(44);
    expect(metrics.numberIncrement).toBeGreaterThanOrEqual(44);
    expect(metrics.sliderControl).toBeGreaterThanOrEqual(44);
  });
});
