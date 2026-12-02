import { expect, test } from "@playwright/test";
import { blockStoryId, blocks } from "../../../blocks/catalog";

const widths = [390, 768, 1280] as const;

for (const block of blocks) {
  test(`${block.name} fits at 390, 768 and 1280 without overflow or console errors`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));
    for (const width of widths) {
      await page.setViewportSize({ width, height: Math.min(block.height, 900) });
      await page.goto(`/canvas.html?story=${blockStoryId(block.name)}&embedded=1`);
      await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
      await expect(page.locator("[data-block-frame]")).toBeVisible();
      const overflow = await page.evaluate(() => {
        const frame = document.querySelector<HTMLElement>("[data-block-frame]")!;
        return {
          page: document.documentElement.scrollWidth - innerWidth,
          frame: frame.scrollWidth - frame.clientWidth,
        };
      });
      expect(overflow.page, `${block.name} page overflow at ${width}`).toBeLessThanOrEqual(1);
      expect(overflow.frame, `${block.name} frame overflow at ${width}`).toBeLessThanOrEqual(1);
    }
    expect(problems).toEqual([]);
  });
}
