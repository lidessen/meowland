import { expect, test } from "@playwright/test";

// Bundle a browser-only fixture in this spec so production stories and styles stay unchanged.
const fixture = Bun.build({
  entrypoints: [import.meta.path],
  target: "browser",
  format: "iife",
  plugins: [
    {
      name: "popup-scroll-fixture",
      setup(build) {
        build.onLoad({ filter: /popup-scroll\.spec\.ts$/ }, () => ({
          loader: "tsx",
          contents: `
            import { h, createRuntime } from "meowjsx";
            import { createWebRenderer } from "meowjsx/web";
            import { themeAttributes } from "meowcss";
            import {
              Select, SelectTrigger, SelectValue, SelectContent, SelectList,
              Combobox, ComboboxInput, ComboboxContent, ComboboxList,
              Menu, MenuTrigger, MenuContent, MenuItem,
              createMeowtail,
            } from "meowtail";
            import { defineMeowtailTheme, standardOptions, standardPreset } from "meowtail/theme";

            const theme = defineMeowtailTheme({ preset: standardPreset });
            const style = document.createElement("style");
            style.textContent = theme.cssText;
            document.head.append(style);
            for (const [key, value] of Object.entries(
              themeAttributes(theme, standardOptions.select({ scheme: "light" }))
            )) document.documentElement.setAttribute(key, value);

            const items = Array.from({ length: 40 }, (_, i) => ({
              value: "item-" + i,
              label: "Item " + i,
            }));
            const runtime = createRuntime({ plugins: [createMeowtail()] });
            createWebRenderer(runtime).render(
              <div style="padding:120px 24px 900px;display:flex;gap:16px;align-items:flex-start">
                <Select id="long-select" items={items} defaultValue="item-0" aria-label="Long select">
                  <SelectTrigger id="select-trigger"><SelectValue /></SelectTrigger>
                  <SelectContent id="select-panel"><SelectList /></SelectContent>
                </Select>
                <Combobox id="long-combobox" items={items}>
                  <ComboboxInput id="combobox-input" aria-label="Long combobox" placeholder="Pick" />
                  <ComboboxContent id="combobox-panel"><ComboboxList /></ComboboxContent>
                </Combobox>
                <Menu>
                  <MenuTrigger id="menu-trigger">Open menu</MenuTrigger>
                  <MenuContent id="menu-panel">
                    {items.map((item) => (
                      <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
              </div>,
              document.body,
            );
          `,
        }));
      },
    },
  ],
});

test("long Select, Combobox, and Menu preserve wheel scroll across mutations and page scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 420 });
  await page.setContent("<!doctype html><body></body>");
  const built = await fixture;
  expect(built.success).toBe(true);
  await page.addScriptTag({ content: await built.outputs[0]!.text() });

  const cases = [
    { trigger: "#select-trigger", panel: "#select-panel", key: undefined },
    { trigger: "#combobox-input", panel: "#combobox-panel", key: "ArrowDown" },
    { trigger: "#menu-trigger", panel: "#menu-panel", key: undefined },
  ];

  for (const { trigger, panel, key } of cases) {
    if (key) {
      await page.locator(trigger).focus();
      await page.keyboard.press(key);
    } else {
      await page.locator(trigger).click();
    }
    const surface = page.locator(panel);
    await expect(surface).toBeVisible();
    await surface.evaluate((el) => {
      el.scrollTop = 300;
    });
    const scrolled = await surface.evaluate((el) => el.scrollTop);
    expect(scrolled).toBeGreaterThan(200);

    // Mutate item text inside the popup to trigger MutationObserver -> position().
    await surface.evaluate((el) => {
      const first = el.querySelector('[role="option"], [role="menuitem"]');
      if (first) first.textContent = "Updated Item 0";
    });
    await page.waitForTimeout(50);
    expect(await surface.evaluate((el) => el.scrollTop)).toBe(scrolled);

    // Scroll page slightly to trigger autoUpdate -> position().
    await page.evaluate(() => window.scrollBy(0, 20));
    await page.waitForTimeout(50);
    expect(await surface.evaluate((el) => el.scrollTop)).toBe(scrolled);

    await page.keyboard.press("Escape");
    await expect(surface).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, 0));
  }
});

test("Combobox virtual focus stays visible when viewport shrinks without scrolling the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 420 });
  await page.setContent("<!doctype html><body></body>");
  const built = await fixture;
  expect(built.success).toBe(true);
  await page.addScriptTag({ content: await built.outputs[0]!.text() });

  const input = page.locator("#combobox-input");
  const panel = page.locator("#combobox-panel");
  await input.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  await expect(panel).toBeVisible();
  const activeId = await input.getAttribute("aria-activedescendant");
  expect(activeId).toBeTruthy();

  const last = page.locator(`#${activeId}`);
  const isInside = async () =>
    last.evaluate((el) => {
      const surface = el.closest("#combobox-panel")!.getBoundingClientRect();
      const item = el.getBoundingClientRect();
      return item.top >= surface.top - 1 && item.bottom <= surface.bottom + 1;
    });

  await expect.poll(isInside).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.setViewportSize({ width: 800, height: 320 });
  await expect.poll(isInside).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
