import { expect, test } from "@playwright/test";

test("App shell keeps the bar, notice, scrolling body and composer in one page", async ({
  page,
}) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/canvas.html?story=block-sidebar-02");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    await expect(page.locator('[data-slot="app-bar"]')).toBeVisible();
    await expect(page.locator('[data-slot="alert"]')).toBeVisible();
    await expect(page.locator('[data-slot="page-frame-footer"]')).toBeVisible();
    await expect(page.locator('[data-slot="prompt-input-surface"]')).toBeVisible();
    const geometry = await page.evaluate(() => {
      const box = (selector: string) => {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) return null;
        const bounds = element.getBoundingClientRect();
        return { top: bounds.top, bottom: bounds.bottom, left: bounds.left, right: bounds.right };
      };
      return {
        header: box('[data-slot="app-bar"]'),
        notice: box('[data-slot="alert"]'),
        body: box('[data-slot="page-frame-body"]'),
        footer: box('[data-slot="page-frame-footer"]'),
        surface: box('[data-slot="prompt-input-surface"]'),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    expect(geometry.header!.bottom).toBeLessThanOrEqual(geometry.notice!.top + 1);
    expect(geometry.notice!.bottom).toBeLessThanOrEqual(geometry.body!.top + 1);
    expect(geometry.body!.bottom).toBeLessThanOrEqual(geometry.footer!.top + 1);
    expect(geometry.surface!.bottom).toBeLessThanOrEqual(geometry.footer!.bottom + 1);
    expect(geometry.overflow).toBe(false);
  }
});
