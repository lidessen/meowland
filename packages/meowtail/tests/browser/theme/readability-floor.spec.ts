import { expect, test } from "@playwright/test";

const contrast = (foreground: number[], background: number[]) => {
  const luminance = (color: number[]) =>
    color
      .map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      })
      .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index]!, 0);
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

const rgb = (color: string) =>
  color
    .match(/[\d.]+/g)!
    .slice(0, 3)
    .map(Number);

test("metadata and warning text keep the normal-text contrast floor in both schemes", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=block-sidebar-02");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  for (const scheme of ["light", "dark"] as const) {
    await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption(scheme);
    const pairs = await page.evaluate(() => {
      const background = (element: HTMLElement) => {
        for (let node: HTMLElement | null = element; node; node = node.parentElement) {
          const fill = getComputedStyle(node).backgroundColor;
          if (fill.startsWith("rgb(")) return fill;
          const alpha = fill.match(/^rgba\(([^)]+)\)$/)?.[1]?.split(",")[3];
          if (alpha !== undefined && Number(alpha) >= 1) return fill;
        }
        return "rgb(255, 255, 255)";
      };
      return [
        ["status", '[data-slot="chat-status-label"]'],
        ["time", '[data-slot="message-time"]'],
      ].map(([role, selector]) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return { role, color: "", background: "", text: "" };
        const style = getComputedStyle(element);
        return {
          role,
          color: style.color,
          background: background(element),
          text: element.textContent ?? "",
        };
      });
    });
    for (const pair of pairs) {
      expect(pair.color, `${scheme} ${pair.role} color`).toBeTruthy();
      expect(
        contrast(rgb(pair.color), rgb(pair.background)),
        `${scheme} ${pair.role} ${pair.text}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  }

  await page.goto("/canvas.html?story=tag-facts");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  for (const scheme of ["light", "dark"] as const) {
    await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption(scheme);
    const warning = await page
      .locator('[data-slot="badge"][data-option-badge-tone="warning"]')
      .first()
      .evaluate((element) => {
        // A soft tag's fill is a translucent tint: measure it composited over the opaque surface
        // beneath, which is what the reader sees.
        const parse = (value: string) => value.match(/[\d.]+/g)!.map(Number);
        let below = [255, 255, 255];
        for (let node = element.parentElement; node; node = node.parentElement) {
          const fill = parse(getComputedStyle(node).backgroundColor);
          if (fill.length === 3 || fill[3] === 1) {
            below = fill.slice(0, 3);
            break;
          }
        }
        const own = parse(getComputedStyle(element).backgroundColor);
        const alpha = own.length === 4 ? own[3]! : 1;
        const mixed = own
          .slice(0, 3)
          .map((channel, index) => channel * alpha + below[index]! * (1 - alpha));
        return { color: getComputedStyle(element).color, background: `rgb(${mixed.join(", ")})` };
      });
    expect(warning.background).toBeTruthy();
    expect(
      contrast(rgb(warning.color), rgb(warning.background)),
      `${scheme} warning tag`,
    ).toBeGreaterThanOrEqual(4.5);
  }
});

test("Badge treatments keep each tone readable on light and dark surfaces", async ({ page }) => {
  await page.goto("/canvas.html?story=badge-counts");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const badges = page.locator('[data-slot="badge"]');
  await expect(badges).toHaveCount(40);
  const samples = await badges.evaluateAll((nodes) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const paint = canvas.getContext("2d")!;
    const pixel = () => Array.from(paint.getImageData(0, 0, 1, 1).data.slice(0, 3));
    const fill = (color: string) => {
      paint.fillStyle = color;
      paint.fillRect(0, 0, 1, 1);
    };
    return nodes.map((badge) => {
      const ancestors: Element[] = [];
      for (let node: Element | null = badge; node; node = node.parentElement)
        ancestors.unshift(node);
      fill("white");
      for (const node of ancestors) fill(getComputedStyle(node).backgroundColor);
      const background = pixel();
      fill(getComputedStyle(badge).color);
      return {
        background,
        foreground: pixel(),
        scheme: badge
          .closest("[data-meowcss-color-scheme]")
          ?.getAttribute("data-meowcss-color-scheme"),
        variant: badge.getAttribute("data-option-badge-variant"),
        tone: badge.getAttribute("data-option-badge-tone"),
      };
    });
  });
  for (const sample of samples) {
    expect
      .soft(
        contrast(sample.foreground, sample.background),
        `${sample.scheme} ${sample.variant} ${sample.tone}`,
      )
      .toBeGreaterThanOrEqual(4.5);
  }
});
