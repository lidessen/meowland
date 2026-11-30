import { expect, test } from "@playwright/test";

test("rail preserves rich labels and explicit author names, and current remains live", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=nav-list-v2-contract");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const nav = page.getByRole("navigation", { name: "Section navigation" });
  const rich = nav.getByRole("link", { name: "Rich label" });
  const author = nav.getByRole("link", { name: "Author name" });
  await expect(author).toHaveAttribute("aria-current", "location");
  await expect(rich).toHaveAccessibleDescription("More detail");
  await page.getByRole("button", { name: "Rail", exact: true }).click();
  await expect(rich).toBeVisible();
  await expect(rich).toHaveAccessibleName("Rich label");
  await expect(author).toHaveAccessibleName("Author name");
  await page.getByRole("button", { name: "Change current" }).click();
  await expect(rich).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Bar", exact: true }).click();
  await expect(rich).toHaveAccessibleName("Rich label");
  const size = await nav.evaluate((node) => ({
    width: node.clientWidth,
    scroll: node.scrollWidth,
  }));
  expect(size.scroll).toBeGreaterThan(size.width);
});

test("disabled rendered links leave the tab order and cannot navigate", async ({ page }) => {
  await page.goto("/canvas.html?story=nav-list-v2-contract");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const blocked = page.getByRole("link", { name: "Blocked" });
  await expect(blocked).toHaveAttribute("aria-disabled", "true");
  await expect(blocked).toHaveAttribute("tabindex", "-1");
  await blocked.click({ force: true });
  await expect(page).not.toHaveURL(/#blocked$/);
});
