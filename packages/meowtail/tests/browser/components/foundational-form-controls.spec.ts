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

/** Flush queued macrotasks and follow-up microtasks from form.reset() handlers. */
async function flushResetTasks(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        setTimeout(() => queueMicrotask(resolve), 0);
      }),
  );
}

test("Fieldset and Field propagate labels, live errors, and disabled state across all controls", async ({
  page,
}) => {
  await mount(page);

  const fieldset = page.getByRole("group", { name: "Workspace preferences", exact: true });
  await expect(fieldset).toHaveAccessibleDescription("Applies to all fields below.");

  const notes = page.getByRole("textbox", { name: "Notes", exact: true });
  const search = page.getByRole("searchbox", { name: "Search", exact: true });
  const limit = page.getByRole("spinbutton", { name: "Limit", exact: true });
  const volume = page.getByRole("slider", { name: "Volume", exact: true });
  const mode = page.getByRole("combobox", { name: "Mode", exact: true });
  const all = [
    { locator: notes, desc: "Multiline release summary." },
    { locator: search, desc: "Filter matching records." },
    { locator: limit, desc: "Maximum items per page." },
    { locator: volume, desc: "Notification level." },
    { locator: mode, desc: "Execution profile." },
  ];

  await notes.fill("updated notes");
  await search.fill("updated query");
  await limit.fill("24");
  await limit.press("Tab");
  await mode.selectOption("balanced");

  for (const { locator, desc } of all) {
    await expect(locator).toHaveAccessibleDescription(desc);
    await expect(locator).not.toHaveAttribute("aria-invalid", "true");
  }

  await update(page, { error: "Fix this value." });
  for (const { locator, desc } of all) {
    await expect(locator).toHaveAttribute("aria-invalid", "true");
    await expect(locator).toHaveAttribute("data-invalid", "");
    await expect(locator).toHaveAccessibleDescription(`${desc} Fix this value.`);
  }
  await expect(notes).toHaveValue("updated notes");
  await expect(search).toHaveValue("updated query");
  await expect(limit).toHaveValue("24");
  await expect(volume).toHaveValue("30");
  await expect(mode).toHaveValue("balanced");

  await update(page, { fieldsetDisabled: true });
  for (const { locator } of all) await expect(locator).toBeDisabled();
  const limitRoot = limit.locator('xpath=ancestor::*[@data-slot="number-input"]');
  await expect(limitRoot.getByRole("button", { name: "Increase", exact: true })).toBeDisabled();
  await expect(limitRoot.getByRole("button", { name: "Decrease", exact: true })).toBeDisabled();

  const entries = await page
    .locator("#controls-form")
    .evaluate((form: HTMLFormElement) => [...new FormData(form).entries()]);
  expect(entries).toEqual([]);
});

test("single-line controls share outer height across schemes and densities while keeping drafts", async ({
  page,
}) => {
  await mount(page, { scheme: "light", density: "comfortable" });
  const search = page.getByRole("searchbox", { name: "Search", exact: true });
  const limit = page.getByRole("spinbutton", { name: "Limit", exact: true });
  const mode = page.getByRole("combobox", { name: "Mode", exact: true });
  const notes = page.getByRole("textbox", { name: "Notes", exact: true });

  await notes.fill("kept draft");
  await search.fill("kept query");

  const measureHeights = () =>
    page.evaluate(() => {
      const h = (selector: string) =>
        document.querySelector<HTMLElement>(selector)?.getBoundingClientRect().height ?? 0;
      const rootOf = (name: string, part: string) =>
        document
          .querySelector<HTMLElement>(`[name="${name}"]`)
          ?.closest<HTMLElement>(part)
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
  await flushResetTasks(page);

  await expect(page.getByRole("spinbutton", { name: "Limit", exact: true })).toHaveValue("77");
  await expect(page.getByRole("slider", { name: "Volume", exact: true })).toHaveValue("80");
  await expect(page.getByRole("combobox", { name: "Mode", exact: true })).toHaveValue("thorough");
});

test("Textarea and SearchInput keep a write made immediately after form.reset()", async ({
  page,
}) => {
  await mount(page);
  await update(page, { resetThenWrite: true });
  await flushResetTasks(page);

  await expect(page.getByRole("textbox", { name: "Notes", exact: true })).toHaveValue(
    "after-reset",
  );
  await expect(page.getByRole("searchbox", { name: "Search", exact: true })).toHaveValue(
    "after-reset",
  );
});

test("readOnly NumberInput with steppers keeps read-only contrast and cursor", async ({ page }) => {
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
  expect(styles.roNumber.borderColor).toBe(styles.roTextarea.borderColor);
  expect(styles.roNumber.cursor).not.toBe("not-allowed");
});

test("readOnly NativeSelect uses the read-only field surface", async ({ page }) => {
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

test("readOnly Select trigger uses the read-only field surface", async ({ page }) => {
  await mount(page);
  const styles = await page.evaluate(() => {
    const read = (selector: string) => {
      const s = getComputedStyle(document.querySelector(selector)!);
      return {
        backgroundColor: s.backgroundColor,
        borderColor: s.borderTopColor,
        color: s.color,
        cursor: s.cursor,
      };
    };
    return {
      roTextarea: read('[aria-label="Read-only notes"]'),
      roNativeSelect: read('[aria-label="Read-only mode"]'),
      roChoice: read('[aria-label="Read-only choice"]'),
    };
  });

  expect(styles.roChoice.backgroundColor).toBe(styles.roTextarea.backgroundColor);
  expect(styles.roChoice.borderColor).toBe(styles.roTextarea.borderColor);
  expect(styles.roChoice.backgroundColor).toBe(styles.roNativeSelect.backgroundColor);
  expect(styles.roChoice.borderColor).toBe(styles.roNativeSelect.borderColor);
  expect(styles.roChoice.color).toBe(styles.roTextarea.color);
  expect(styles.roChoice.cursor).toBe("default");
});

test("empty SelectValue uses secondary placeholder ink while selected uses primary ink", async ({
  page,
}) => {
  await mount(page);
  const colors = await page.evaluate(() => {
    const valueOf = (label: string) => {
      const trigger = document.querySelector(`[aria-label="${label}"]`)!;
      const value = trigger.querySelector('[data-slot="select-value"]')!;
      return {
        empty: value.hasAttribute("data-empty"),
        color: getComputedStyle(value).color,
      };
    };
    const rootStyle = getComputedStyle(document.getElementById("host")!);
    return {
      empty: valueOf("Empty choice"),
      selected: valueOf("Selected choice"),
      secondaryInk: rootStyle.getPropertyValue("--ui-ink-secondary").trim(),
      primaryInk: rootStyle.getPropertyValue("--ui-ink-primary").trim(),
    };
  });

  expect(colors.empty.empty).toBe(true);
  expect(colors.selected.empty).toBe(false);
  expect(colors.empty.color).not.toBe(colors.selected.color);

  // Compare resolved RGB via a hidden probe on the host element.
  const resolved = await page.evaluate(() => {
    const host = document.getElementById("host")!;
    const resolveColor = (value: string) => {
      const probe = document.createElement("span");
      probe.style.color = value;
      host.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    };
    return {
      secondary: resolveColor("var(--ui-ink-secondary)"),
      primary: resolveColor("var(--ui-ink-primary)"),
    };
  });
  expect(colors.empty.color).toBe(resolved.secondary);
  expect(colors.selected.color).toBe(resolved.primary);
});

test("disabled single-line NativeSelect shows not-allowed cursor", async ({ page }) => {
  await mount(page);
  const cursor = await page
    .getByRole("combobox", { name: "Disabled mode", exact: true })
    .evaluate((el) => getComputedStyle(el).cursor);
  expect(cursor).toBe("not-allowed");
});

test("multiple NativeSelect keeps a visible focus ring on keyboard focus", async ({ page }) => {
  await mount(page);
  await page.locator("#before-multiple").focus();
  await page.keyboard.press("Tab");
  const multiple = page.getByRole("listbox", { name: "Multiple modes", exact: true });
  await expect(multiple).toBeFocused();
  const boxShadow = await multiple.evaluate((el) => getComputedStyle(el).boxShadow);
  expect(boxShadow).not.toBe("none");
});

test("readOnly Slider is visually distinguishable from an editable Slider at the same value", async ({
  page,
}) => {
  await mount(page);
  const styles = await page.evaluate(() => {
    const read = (selector: string) => {
      const control = document.querySelector<HTMLInputElement>(selector)!;
      const root = control.closest('[data-slot="slider"]')!;
      const track = root.querySelector('[data-slot="slider-track"]')!;
      const thumb = root.querySelector('[data-slot="slider-thumb"]')!;
      return {
        value: control.value,
        cursor: getComputedStyle(control).cursor,
        trackBackground: getComputedStyle(track).backgroundImage,
        thumbBoxShadow: getComputedStyle(thumb).boxShadow,
      };
    };
    return {
      editable: read('[name="volume"]'),
      readOnly: read('[aria-label="Read-only volume"]'),
    };
  });

  expect(styles.editable.value).toBe("30");
  expect(styles.readOnly.value).toBe("30");
  expect(
    styles.readOnly.cursor !== styles.editable.cursor ||
      styles.readOnly.trackBackground !== styles.editable.trackBackground ||
      styles.readOnly.thumbBoxShadow !== styles.editable.thumbBoxShadow,
  ).toBe(true);
});

test("Slider thumb shows a visible hover change", async ({ page }) => {
  await mount(page);
  const volume = page.getByRole("slider", { name: "Volume", exact: true });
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
  await expect.poll(readThumb, { timeout: 1000 }).not.toBe(before);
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
