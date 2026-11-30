import { expect, test } from "@playwright/test";

test("the transcript fade disappears at the top and grows with hidden content", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-complete&theme=standard");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const viewport = page.locator('[data-slot="assistant-view-viewport"]');
  await viewport.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(viewport).toHaveCSS("--scroll-area-overflow-y-start", "0px");
  await expect(viewport).toHaveCSS("mask-image", /0px\)/);
  await viewport.evaluate((element) => {
    element.scrollTop = 12;
  });
  await expect(viewport).toHaveCSS("--scroll-area-overflow-y-start", "12px");
  await expect(viewport).toHaveCSS("mask-image", /12px\)/);
});
