import { expect, test } from "@playwright/test";

test("breadcrumb links stay navigable while the current page is identified", async ({ page }) => {
  await page.goto("/canvas.html?story=breadcrumb");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const nav = page.getByRole("navigation", { name: "Current location" });
  await expect(nav.getByRole("link", { name: "Workspace" })).toHaveAttribute(
    "href",
    "#breadcrumb-workspace",
  );
  await expect(nav.locator('[aria-current="page"]')).toHaveText(
    "Stage one component and interaction design notes",
  );
  await expect(nav.locator('[data-slot="breadcrumb-separator"]')).toHaveCount(2);
  await nav.getByRole("link", { name: "Website redesign" }).click();
  await expect(page).toHaveURL(/#breadcrumb-project$/);
});
