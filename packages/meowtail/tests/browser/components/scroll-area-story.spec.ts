import { expect, test } from "@playwright/test";

test("the themed activity log follows new events and preserves an earlier reading position", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=scroll-area&theme=standard");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const area = page.locator('[data-slot="scroll-area"]');
  const viewport = page.getByRole("region", { name: "Activity log" });
  await expect(area).toHaveAttribute("data-at-y-end", "");
  await page.getByRole("button", { name: "Add event" }).click();
  await expect(area).toHaveAttribute("data-at-y-end", "");
  await page.getByRole("button", { name: "Read from start" }).click();
  await expect(area).toHaveAttribute("data-at-y-start", "");
  await page.getByRole("button", { name: "Add event" }).click();
  await expect(area).toHaveAttribute("data-at-y-start", "");
  await expect(viewport).toContainText("Event 17");
  await page.getByRole("button", { name: "Latest", exact: true }).click();
  await expect(area).toHaveAttribute("data-at-y-end", "");
});
