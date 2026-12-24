import { expect, test, type Locator } from "@playwright/test";

// Bundle a browser-only fixture in this spec so the production stories stay unchanged.
const fixture = Bun.build({
  entrypoints: [import.meta.path],
  target: "browser",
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
            import {
              Select, SelectTrigger, SelectValue, SelectIndicator, SelectContent, SelectList,
              Combobox, ComboboxInput, ComboboxTrigger, ComboboxContent, ComboboxList,
              Autocomplete, AutocompleteInput, AutocompleteTrigger, AutocompleteContent,
              AutocompleteList, Icon, createMeowtail,
            } from "meowtail";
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
              { value: "current", label: "ReleaseCandidateWithAnExceptionallyLongIdentifier", description: "Primary release candidate for the next deployment window" },
              { value: "review", label: "Review", description: "Awaiting approval" },
              { value: "draft", label: "Draft", description: "Internal only" },
            ];
            const runtime = createRuntime({ plugins: [createMeowtail()] });
            createWebRenderer(runtime).render(
              <form style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px">
                <Select items={items} defaultValue="current" aria-label="Release">
                  <SelectTrigger><SelectValue /><SelectIndicator /></SelectTrigger>
                  <SelectContent><SelectList /></SelectContent>
                </Select>
                <Combobox items={items}>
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

for (const theme of themes) {
  for (const scheme of schemes) {
    test(`${theme} ${scheme} picker states and narrow form alignment`, async ({ page }, info) => {
      await page.setViewportSize({ width: 375, height: 540 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setContent(`<body data-theme-name="${theme}" data-scheme="${scheme}"></body>`);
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

      for (const [index, control] of (await controls.all()).entries()) {
        const select = index === 0;
        await control.press("ArrowDown");
        const list = page.getByRole("listbox");
        await expect(list).toBeVisible();
        const current = list.getByRole("option", { name: /ReleaseCandidate/ });
        const review = list.getByRole("option", { name: /Review/ });
        const draft = list.getByRole("option", { name: /Draft/ });
        await page.keyboard.press("ArrowDown");
        await expect(review).toHaveAttribute("data-highlighted", "");

        const layout = await current.evaluate((row) => {
          const bounds = row.getBoundingClientRect();
          const marker = getComputedStyle(row, "::after");
          const label = row.querySelector<HTMLElement>('[data-slot$="-item-label"]')!;
          const description = row.querySelector<HTMLElement>('[data-slot$="-item-description"]')!;
          return {
            height: bounds.height,
            overflow: row.scrollWidth - row.clientWidth,
            labelClipped: label.scrollWidth > label.clientWidth,
            descriptionClipped: description.scrollWidth > description.clientWidth,
            labelOverflow: getComputedStyle(label).textOverflow,
            descriptionOverflow: getComputedStyle(description).textOverflow,
            trailingSpace: bounds.right - label.getBoundingClientRect().right,
            markerWidth: parseFloat(marker.width),
          };
        });
        expect(layout.overflow).toBeLessThanOrEqual(1);
        expect(layout.labelClipped).toBe(true);
        expect(layout.descriptionClipped).toBe(true);
        expect(layout.labelOverflow).toBe("ellipsis");
        expect(layout.descriptionOverflow).toBe("ellipsis");
        expect(layout.height).toBeCloseTo((await review.boundingBox())!.height);
        if (select) {
          expect(layout.markerWidth).toBeGreaterThan(0);
          expect(layout.trailingSpace).toBeGreaterThan(layout.markerWidth);
        }

        const resting = await paint(current);
        const highlighted = await paint(review);
        expect(highlighted.fill).not.toBe(resting.fill);
        await draft.hover();
        const hovered = await paint(draft);
        expect(hovered.fill).not.toBe(resting.fill);
        expect(hovered.fill).not.toBe(highlighted.fill);
        expect(await paint(review)).toEqual(highlighted);
        await page.screenshot({ path: info.outputPath(`picker-${index}.png`) });

        await review.hover();
        const overlap = await paint(review);
        expect([resting.fill, hovered.fill, highlighted.fill]).not.toContain(overlap.fill);

        if (select) {
          await expect(current).toHaveAttribute("aria-selected", "true");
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
          await page.screenshot({ path: info.outputPath("select-overlap.png") });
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
