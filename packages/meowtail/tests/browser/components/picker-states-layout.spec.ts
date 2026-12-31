import { expect, test, type Locator } from "@playwright/test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxList, ComboboxTrigger } from "meowtail";
import { Icon } from "meowtail/icons";
import { createMeowtail } from "meowtail/registry";
import { themeAttributes } from "meowcss";
import { defineMeowtailTheme, standardPreset, standardOptions } from "meowtail/theme";

// Bundle a browser-only fixture in this spec so the production stories stay unchanged.
const fixture = Bun.build({
  entrypoints: [import.meta.path],
  target: "browser",
  format: "iife",
  plugins: [
    {
      name: "picker-fixture",
      setup(build) {
        build.onLoad({ filter: /picker-states-layout\.spec\.ts$/ }, () => ({
          loader: "tsx",
          contents: `
            import { h, createRuntime } from "meowjsx";
            import { createWebRenderer } from "meowjsx/web";
            import { themeAttributes } from "meowcss";
            import { Select, SelectTrigger, SelectValue, SelectIndicator, SelectContent, SelectList, Combobox, ComboboxInput, ComboboxTrigger, ComboboxContent, ComboboxList, Autocomplete, AutocompleteInput, AutocompleteTrigger, AutocompleteContent, AutocompleteList } from "meowtail";
import { Icon } from "meowtail/icons";
import { createMeowtail } from "meowtail/registry";
            import {
              defineMeowtailTheme, standardOptions, standardPreset, journalPreset, meowPreset,
              ottrPreset, doodlePreset, pinePreset, irisPreset,
            } from "meowtail/theme";

            const { themeName, scheme } = document.body.dataset;
            const theme = defineMeowtailTheme({ preset: {
              standard: standardPreset, journal: journalPreset, meow: meowPreset,
              ottr: ottrPreset, doodle: doodlePreset, pine: pinePreset, iris: irisPreset,
            }[themeName] });
            const style = document.createElement("style");
            style.textContent = theme.cssText;
            document.head.append(style);
            for (const [key, value] of Object.entries(
              themeAttributes(theme, standardOptions.select({ scheme }))
            )) document.documentElement.setAttribute(key, value);

            const items = [
              {
                value: "current",
                label: "ReleaseCandidateWithAnExceptionallyLongIdentifier-OptionA",
                description: "Primary release candidate for the next deployment window Alpha",
              },
              {
                value: "review",
                label: "ReleaseCandidateWithAnExceptionallyLongIdentifier-OptionB",
                description: "Primary release candidate for the next deployment window Beta",
              },
              { value: "draft", label: "Draft", description: "Internal only" },
            ];
            const runtime = createRuntime({ plugins: [createMeowtail()] });
            createWebRenderer(runtime).render(
              <form style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px">
                <Select items={items} defaultValue="current" aria-label="Release">
                  <SelectTrigger><SelectValue /><SelectIndicator /></SelectTrigger>
                  <SelectContent><SelectList /></SelectContent>
                </Select>
                <Combobox items={items} defaultValue="current">
                  <ComboboxInput aria-label="Environment" placeholder="Target" />
                  <ComboboxTrigger><Icon name="chevron-down" /></ComboboxTrigger>
                  <ComboboxContent><ComboboxList /></ComboboxContent>
                </Combobox>
                <Autocomplete items={items}>
                  <AutocompleteInput aria-label="Path" placeholder="Path" />
                  <AutocompleteTrigger><Icon name="chevron-down" /></AutocompleteTrigger>
                  <AutocompleteContent><AutocompleteList /></AutocompleteContent>
                </Autocomplete>
              </form>, document.body,
            );
          `,
        }));
      },
    },
  ],
});

const themes = ["standard", "journal", "meow", "ottr", "doodle", "pine", "iris"];
const schemes = ["light", "dark"];

function paint(option: Locator) {
  return option.evaluate((row) => {
    const style = getComputedStyle(row);
    return {
      fill: style.backgroundColor,
      mark: getComputedStyle(row, "::after").content,
    };
  });
}

function fillAlpha(color: string) {
  const match = color.match(/^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/);
  return match ? Number(match[1]) : 1;
}

for (const theme of themes) {
  for (const scheme of schemes) {
    test(`${theme} ${scheme} picker states and narrow form alignment`, async ({ page }, info) => {
      await page.setViewportSize({ width: 375, height: 540 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setContent(
        `<!doctype html><body data-theme-name="${theme}" data-scheme="${scheme}"></body>`,
      );
      const built = await fixture;
      expect(built.success).toBe(true);
      await page.addScriptTag({ content: await built.outputs[0]!.text() });

      const controls = page.locator(
        ':is([data-slot="select-trigger"], [data-slot="combobox-input"], [data-slot="autocomplete-input"])',
      );
      await expect(controls).toHaveCount(3);
      const boxes = await controls.evaluateAll((nodes) =>
        nodes.map((node) => {
          const box = node.getBoundingClientRect();
          const glyph = node
            .parentElement!.querySelector<SVGElement>(
              ':is([data-slot="select-indicator"], [data-slot="combobox-trigger"], [data-slot="autocomplete-trigger"]) > svg',
            )!
            .getBoundingClientRect();
          const style = getComputedStyle(node);
          return {
            top: box.top,
            height: box.height,
            font: style.font,
            inset: style.paddingInlineStart,
            glyphEnd: box.right - glyph.right,
            glyphCenterOffset: Math.abs(box.top + box.height / 2 - glyph.top - glyph.height / 2),
            glyphWidth: glyph.width,
          };
        }),
      );
      const [selectBox, ...inputBoxes] = boxes;
      for (const box of inputBoxes) {
        expect(box).toEqual(selectBox!);
      }
      expect(selectBox!.glyphCenterOffset).toBeLessThanOrEqual(1);
      expect(selectBox!.glyphWidth).toBeGreaterThan(0);

      // Keep truncation/ellipsis on the closed Select trigger value.
      const closedValueStyle = await page.locator('[data-slot="select-value"]').evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          overflow: style.overflow,
          textOverflow: style.textOverflow,
          whiteSpace: style.whiteSpace,
        };
      });
      expect(closedValueStyle).toEqual({
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      });

      await page.mouse.move(0, 0);

      for (const [index, control] of (await controls.all()).entries()) {
        const select = index === 0;
        const combobox = index === 1;
        await control.press("ArrowDown");
        const list = page.getByRole("listbox");
        await expect(list).toBeVisible();
        const current = list.getByRole("option", { name: /OptionA/ });
        const review = list.getByRole("option", { name: /OptionB/ });
        const draft = list.getByRole("option", { name: /Draft/ });
        await page.keyboard.press("ArrowDown");
        await expect(review).toHaveAttribute("data-highlighted", "");

        const measureRow = (
          row: HTMLElement,
          { labelSuffix, descriptionSuffix }: { labelSuffix: string; descriptionSuffix: string },
        ) => {
          const bounds = row.getBoundingClientRect();
          const rowStyle = getComputedStyle(row);
          const marker = getComputedStyle(row, "::after");
          const label = row.querySelector<HTMLElement>('[data-slot$="-item-label"]')!;
          const description = row.querySelector<HTMLElement>('[data-slot$="-item-description"]')!;
          const labelStyle = getComputedStyle(label);
          const descriptionStyle = getComputedStyle(description);
          const labelBounds = label.getBoundingClientRect();
          const descriptionBounds = description.getBoundingClientRect();
          const rangeLines = (el: HTMLElement) => {
            const range = document.createRange();
            range.selectNodeContents(el);
            return range.getClientRects().length;
          };
          const suffixFits = (el: HTMLElement, suffix: string) => {
            const node = [...el.childNodes].find(
              (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.includes(suffix),
            );
            if (!node) return false;
            const start = node.textContent!.indexOf(suffix);
            const range = document.createRange();
            range.setStart(node, start);
            range.setEnd(node, start + suffix.length);
            const rects = [...range.getClientRects()];
            return (
              rects.length > 0 &&
              rects.every(
                (rect) =>
                  rect.width > 0 &&
                  rect.height > 0 &&
                  rect.left >= bounds.left - 1 &&
                  rect.right <= bounds.right + 1 &&
                  rect.top >= bounds.top - 1 &&
                  rect.bottom <= bounds.bottom + 1,
              )
            );
          };
          const paddingRight = parseFloat(rowStyle.paddingRight);
          const markerWidth = parseFloat(marker.width);
          const columnGap = parseFloat(rowStyle.columnGap) || 0;
          const markerLeft = bounds.right - paddingRight - markerWidth;
          return {
            height: bounds.height,
            overflow: row.scrollWidth - row.clientWidth,
            labelOverflowX: label.scrollWidth - label.clientWidth,
            descriptionOverflowX: description.scrollWidth - description.clientWidth,
            labelTextOverflow: labelStyle.textOverflow,
            descriptionTextOverflow: descriptionStyle.textOverflow,
            labelWhiteSpace: labelStyle.whiteSpace,
            descriptionWhiteSpace: descriptionStyle.whiteSpace,
            labelOverflowWrap: labelStyle.overflowWrap,
            descriptionOverflowWrap: descriptionStyle.overflowWrap,
            labelLines: rangeLines(label),
            descriptionLines: rangeLines(description),
            labelSuffixFits: suffixFits(label, labelSuffix),
            descriptionSuffixFits: suffixFits(description, descriptionSuffix),
            textRight: Math.max(labelBounds.right, descriptionBounds.right),
            markerWidth,
            markerHeight: parseFloat(marker.height),
            markerLeft,
            columnGap,
            markerColumn: marker.gridColumnStart,
            markerAlignSelf: marker.alignSelf,
            rowAlignItems: rowStyle.alignItems,
          };
        };

        const currentLayout = await current.evaluate(measureRow, {
          labelSuffix: "-OptionA",
          descriptionSuffix: "Alpha",
        });
        const reviewLayout = await review.evaluate(measureRow, {
          labelSuffix: "-OptionB",
          descriptionSuffix: "Beta",
        });
        const draftBounds = (await draft.boundingBox())!;
        const listOverflow = await list.evaluate((el) => el.scrollWidth - el.clientWidth);

        expect(listOverflow).toBeLessThanOrEqual(1);
        for (const layout of [currentLayout, reviewLayout]) {
          expect(layout.overflow).toBeLessThanOrEqual(1);
          expect(layout.labelOverflowX).toBeLessThanOrEqual(1);
          expect(layout.descriptionOverflowX).toBeLessThanOrEqual(1);
          expect(layout.labelTextOverflow).not.toBe("ellipsis");
          expect(layout.descriptionTextOverflow).not.toBe("ellipsis");
          expect(layout.labelWhiteSpace).not.toBe("nowrap");
          expect(layout.descriptionWhiteSpace).not.toBe("nowrap");
          expect(layout.labelOverflowWrap).toBe("anywhere");
          expect(layout.descriptionOverflowWrap).toBe("anywhere");
          expect(layout.labelLines).toBeGreaterThan(1);
          expect(layout.descriptionLines).toBeGreaterThan(1);
          expect(layout.labelSuffixFits).toBe(true);
          expect(layout.descriptionSuffixFits).toBe(true);
          expect(layout.height).toBeGreaterThan(draftBounds.height);
        }
        expect(await current.textContent()).toContain("-OptionA");
        expect(await review.textContent()).toContain("-OptionB");

        if (select || combobox) {
          expect(currentLayout.markerWidth).toBeGreaterThan(0);
          expect(currentLayout.markerHeight).toBeGreaterThan(0);
          expect(currentLayout.markerColumn).toBe("2");
          expect(currentLayout.markerAlignSelf).toBe("center");
          if (select) expect(currentLayout.rowAlignItems).toBe("center");
          expect(currentLayout.markerLeft).toBeGreaterThanOrEqual(
            currentLayout.textRight + currentLayout.columnGap - 1,
          );
        }

        const resting = await paint(current);
        const highlighted = await paint(review);
        expect(highlighted.fill).not.toBe(resting.fill);
        await draft.hover();
        await expect.poll(async () => (await paint(draft)).fill).not.toBe(resting.fill);
        const hovered = await paint(draft);
        expect(hovered.fill).not.toBe(highlighted.fill);
        expect(await paint(review)).toEqual(highlighted);
        await page.screenshot({ path: info.outputPath(`picker-${index}.png`) });

        await review.hover();
        const overlap = await paint(review);
        expect([resting.fill, hovered.fill, highlighted.fill]).not.toContain(overlap.fill);

        if (select || combobox) {
          await expect(current).toHaveAttribute("aria-selected", "true");
          await expect(current).toHaveAttribute("data-selected", "");
          await expect(review).toHaveAttribute("aria-selected", "false");
          await expect(review).not.toHaveAttribute("data-selected");
          const selectedWeight = await current.evaluate((el) => getComputedStyle(el).fontWeight);
          const unselectedWeight = await review.evaluate((el) => getComputedStyle(el).fontWeight);
          expect(Number(selectedWeight)).toBeGreaterThan(Number(unselectedWeight));
          expect(resting.mark).toContain("✓");
          expect(highlighted.mark).not.toBe(resting.mark);
          await current.hover();
          expect(await paint(current)).toEqual({ ...resting, fill: hovered.fill });
          await page.mouse.move(0, 0);
          await page.keyboard.press("Home");
          await expect(current).toHaveAttribute("data-highlighted", "");
          expect(await paint(current)).toEqual({ ...resting, fill: highlighted.fill });
          await current.hover();
          expect(await paint(current)).toEqual({ ...resting, fill: overlap.fill });
          await page.screenshot({
            path: info.outputPath(select ? "select-overlap.png" : "combobox-overlap.png"),
          });
        }
        await page.keyboard.press("Escape");
        await expect(list).toBeHidden();
        await page.mouse.move(0, 0);
      }

      for (const trigger of await page.getByRole("button", { name: "Show suggestions" }).all()) {
        await trigger.click();
        await expect(page.getByRole("listbox")).toBeVisible();
        await page.keyboard.press("Escape");
      }
    });
  }
}

for (const picker of [
  { story: "choice-select-grouped", slot: "select-trigger", choice: "Claude" },
  { story: "combobox", slot: "combobox-input", choice: "Production" },
]) {
  test(`Iris ${picker.story} prioritizes keyboard navigation over stationary hover`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/canvas.html?story=${picker.story}&theme=iris`);
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    const control = page.locator(`[data-slot="${picker.slot}"]`);
    const edge = () =>
      control.evaluate((element) => {
        const style = getComputedStyle(element);
        return { border: style.borderColor, shadow: style.boxShadow };
      });
    const closed = await edge();
    await control.press("ArrowDown");
    await expect(control).toHaveAttribute("aria-expanded", "true");
    const opened = await edge();
    expect(opened.border).not.toBe(closed.border);
    expect(opened.shadow).toBe(closed.shadow);
    const options = page.getByRole("listbox").getByRole("option");
    const first = options.first();
    const last = options.filter({ hasText: picker.choice });
    const resting = (await paint(last)).fill;
    const firstMark = (await paint(first)).mark;
    await first.hover();
    expect((await paint(first)).fill).not.toBe(resting);

    await page.keyboard.press("End");
    await expect(last).toHaveAttribute("data-highlighted", "");
    expect(await first.evaluate((row) => row.matches(":hover"))).toBe(true);
    expect(await paint(first)).toEqual({ fill: resting, mark: firstMark });
    const highlighted = await paint(last);
    expect(highlighted.fill).not.toBe(resting);

    // Real pointer movement over another option restores its lighter hover fill
    // while the keyboard target stays highlighted.
    await first.hover({ position: { x: 5, y: 5 } });
    const hoverFill = (await paint(first)).fill;
    expect(hoverFill).not.toBe(resting);
    expect(hoverFill).not.toBe(highlighted.fill);
    expect(fillAlpha(hoverFill)).toBeGreaterThan(fillAlpha(resting));
    expect(fillAlpha(hoverFill)).toBeLessThan(fillAlpha(highlighted.fill));
    expect(await paint(last)).toEqual(highlighted);
    await expect(last).toHaveAttribute("data-highlighted", "");

    await page.keyboard.press("Enter");
    await expect(control).toHaveAttribute("aria-expanded", "false");
    if (picker.slot === "combobox-input") await expect(control).toHaveValue(picker.choice);
    else await expect(control).toHaveText(picker.choice);

    await page.emulateMedia({ forcedColors: "active" });
    await control.press("ArrowDown");
    await expect(control).toHaveAttribute("aria-expanded", "true");
    await expect(control).toHaveCSS("outline-style", "solid");
  });
}

test("unenhanced Combobox hides its orphaned trigger and styles the native fallback", async ({
  browser,
}) => {
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const theme = defineMeowtailTheme({ preset: standardPreset });
  const html = createWebRenderer(runtime).renderToHtml(
    h(Combobox, {
      id: "unenhanced-choice",
      name: "choice",
      items: [{ value: "alpha", label: "Alpha" }],
      children: [
        h(ComboboxInput, { placeholder: "Target" }),
        h(ComboboxTrigger, { children: h(Icon, { name: "chevron-down" }) }),
        h(ComboboxContent, { children: h(ComboboxList, {}) }),
      ],
    }),
  );
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    const attrs = Object.entries(
      themeAttributes(theme, standardOptions.select({ scheme: "light" })),
    )
      .map(([key, value]) => key + "=" + JSON.stringify(value))
      .join(" ");
    await page.setContent(
      `<!doctype html><html ${attrs}><head><style>${theme.cssText}</style></head><body>${html}<div dir="rtl">${html.replaceAll("unenhanced-choice", "unenhanced-choice-rtl")}</div></body></html>`,
    );
    const native = page.locator("#unenhanced-choice");
    await expect(native).toBeVisible();
    await expect(page.locator('[data-slot="combobox-input"]').first()).toHaveAttribute(
      "hidden",
      "",
    );
    await expect(page.locator('[data-slot="combobox-input"]').first()).toBeHidden();
    const trigger = page.locator('[data-slot="combobox-trigger"]').first();
    await expect(trigger).toBeHidden();
    expect(await trigger.evaluate((el) => getComputedStyle(el).display)).toBe("none");

    const ltrStyle = await native.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        appearance: style.appearance,
        backgroundImage: style.backgroundImage,
        backgroundPosition: style.backgroundPosition,
        backgroundSize: style.backgroundSize,
        backgroundRepeat: style.backgroundRepeat,
        paddingInlineEnd: style.paddingInlineEnd,
        textOverflow: style.textOverflow,
        cursor: style.cursor,
        widthMatchesParent:
          Math.abs(el.getBoundingClientRect().width - el.parentElement!.clientWidth) <= 1,
      };
    });
    expect(ltrStyle.appearance).toBe("none");
    expect(ltrStyle.backgroundImage).not.toBe("none");
    expect(ltrStyle.backgroundPosition).toBe("calc(100% - 10px) 50%");
    expect(ltrStyle.backgroundSize).toBe("14px 14px");
    expect(ltrStyle.backgroundRepeat).toBe("no-repeat");
    expect(ltrStyle.paddingInlineEnd).toBe("34px");
    expect(ltrStyle.textOverflow).toBe("ellipsis");
    expect(ltrStyle.cursor).toBe("pointer");
    expect(ltrStyle.widthMatchesParent).toBe(true);

    const rtlPosition = await page
      .locator("#unenhanced-choice-rtl")
      .evaluate((el) => getComputedStyle(el).backgroundPosition);
    expect(rtlPosition).toBe("10px 50%");

    await page.emulateMedia({ forcedColors: "active" });
    const forcedStyle = await native.evaluate((el) => {
      const style = getComputedStyle(el);
      return { appearance: style.appearance, backgroundImage: style.backgroundImage };
    });
    expect(forcedStyle).toEqual({ appearance: "auto", backgroundImage: "none" });
  } finally {
    await context.close();
  }
});
