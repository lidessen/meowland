import { expect, test } from "@playwright/test";

const colors = {
  light: { accent: "rgb(91, 91, 214)", canvas: "rgb(244, 244, 246)", raised: "rgb(255, 255, 255)" },
  dark: { accent: "rgb(142, 143, 247)", canvas: "rgb(11, 11, 13)", raised: "rgb(20, 20, 23)" },
} as const;

test("Iris opens compact with pill controls, E's palette and Geist, Inter and Geist Mono", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 860 });
  await page.goto("/canvas.html?story=theme-workbench&theme=iris");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await page.evaluate(() => document.fonts.ready);
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-option-meowtail-density", "compact");
  const save = page.getByRole("button", { name: "Save draft" });
  await expect(save).toHaveCSS("min-height", "32px");
  await expect(save).toHaveCSS("font-size", "13px");
  const radius = await save.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);
  expect(parseFloat(radius)).toBeGreaterThan(100);
  await expect(page.getByRole("textbox", { name: "Survey title" })).toHaveCSS("min-height", "32px");
  const fonts = await page.evaluate(async () => {
    const families = ["Inter Variable", "Geist Variable", "Geist Mono Variable"];
    // Faces load when text uses them; ask for each so the check does not depend on the story.
    await Promise.all(families.map((family) => document.fonts.load(`13px "${family}"`, "Aa")));
    return {
      sans: getComputedStyle(document.body).getPropertyValue("--ui-type-sans"),
      mono: getComputedStyle(document.body).getPropertyValue("--ui-type-mono"),
      loaded: families.map((family) => document.fonts.check(`13px "${family}"`, "Aa")),
    };
  });
  expect(fonts.mono).toContain("Geist Mono Variable");
  expect(fonts.sans).toContain("Inter Variable");
  expect(fonts.loaded).toEqual([true, true, true]);
  for (const scheme of ["light", "dark"] as const) {
    await root.evaluate((element, value) => {
      element.dataset.meowcssColorScheme = value;
    }, scheme);
    const tokens = await root.evaluate((element) => {
      const style = getComputedStyle(element);
      const read = (name: string) => style.getPropertyValue(name).trim();
      return {
        accent: read("--ui-accent-base"),
        canvas: read("--ui-surface-canvas"),
        raised: read("--ui-surface-raised"),
      };
    });
    const hex = (value: string) => {
      const channels = value.match(/\d+/g)!.map(Number);
      return `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
    };
    const expected = (rgb: string) => hex(rgb);
    for (const [name, value] of Object.entries(tokens))
      expect(value.toLowerCase(), `${scheme} ${name}`).toBe(
        expected(colors[scheme][name as keyof (typeof colors)["light"]]),
      );
  }
});

test("density is selected per region and comfortable restores the standard scale", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 860 });
  await page.goto("/canvas.html?story=theme-density");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const comfortable = page.getByRole("textbox", { name: "comfortable search" });
  const compact = page.getByRole("textbox", { name: "compact search" });
  await expect(comfortable).toHaveCSS("min-height", "36px");
  await expect(compact).toHaveCSS("min-height", "32px");
  await expect(comfortable).toHaveCSS("font-size", "14px");
  await expect(compact).toHaveCSS("font-size", "13px");
});

test("the inset PageFrame lifts the body onto a panel inset from the canvas", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 860 });
  for (const theme of ["standard", "iris"]) {
    await page.goto(`/canvas.html?story=page-frame-inset&theme=${theme}`);
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    const body = page.locator('[data-slot="page-frame-body"]');
    await expect(body).toHaveCSS("border-top-width", "1px");
    await expect(body).toHaveCSS("border-top-left-radius", theme === "iris" ? "16px" : "14px");
    const gap = await body.evaluate((element) => {
      const frame = element.parentElement!.getBoundingClientRect();
      const panel = element.getBoundingClientRect();
      return { left: panel.left - frame.left, right: frame.right - panel.right };
    });
    expect(gap.left).toBeGreaterThanOrEqual(8);
    expect(gap.right).toBeGreaterThanOrEqual(8);
  }
});

test("glass chrome is translucent over a blur with a solid fallback in the rule", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=theme-density&theme=iris");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const glass = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.className = "ui-surface-glass";
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const result = { background: style.backgroundColor, blur: style.backdropFilter };
    probe.remove();
    return result;
  });
  expect(glass.background).toMatch(/^rgba\(/);
  expect(glass.blur).toContain("blur(18px)");
  // Chromium cannot emulate reduced transparency, so read the rule: the base paint is solid and
  // the translucent paint sits inside a support test and a reduced-transparency opt-out.
  const text = await page.evaluate(() => {
    const found: string[] = [];
    const inspect = (rules: CSSRuleList, groups: readonly string[] = []) => {
      for (const rule of rules) {
        if (rule instanceof CSSStyleRule && rule.selectorText.includes("ui-surface-glass")) {
          found.push([...groups, rule.cssText].join(" "));
        } else if (rule instanceof CSSGroupingRule) {
          const group = rule.cssText.slice(0, rule.cssText.indexOf("{")).trim();
          inspect(rule.cssRules, [...groups, group]);
        }
      }
    };
    for (const sheet of document.styleSheets) inspect(sheet.cssRules);
    return found.join("\n");
  });
  expect(text).toContain("var(--ui-surface-overlay)");
  expect(text).toMatch(/@supports[^{]*backdrop-filter/);
  expect(text).toMatch(/@media[^{]*not[^{]*prefers-reduced-transparency/);
  expect(text.indexOf("var(--ui-surface-overlay)")).toBeLessThan(text.indexOf("@supports"));
  expect(text.indexOf("@supports")).toBeLessThan(text.indexOf("var(--ui-surface-glass)"));
  expect(text.indexOf("@media")).toBeLessThan(text.indexOf("var(--ui-effect-backdrop)"));
});
