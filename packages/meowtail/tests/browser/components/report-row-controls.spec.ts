import { expect, test } from "@playwright/test";

test("report rows distinguish a filter, passive metadata and a navigation action", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=report-row-controls");
  const toggle = page.getByRole("button", { name: "Flag row", exact: true });
  const disabled = page.getByRole("button", { name: "Locked flag" });
  const badge = page.getByText("Exported", { exact: true });
  const link = page.getByRole("link", { name: "View report" });
  const remove = page.getByRole("button", { name: "Remove source" });

  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveAttribute("aria-pressed", "true");
  await expect(badge).toHaveJSProperty("tagName", "SPAN");
  const badgeBorder = await badge.evaluate((el) => getComputedStyle(el).borderTopWidth);
  await expect(toggle).not.toHaveCSS("border-top-width", badgeBorder);
  await expect(link).toHaveCSS("text-decoration-line", "underline");

  await link.focus();
  await page.keyboard.press("Shift+Tab");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveCSS("outline-style", "solid");
  await page.keyboard.down("Space");
  await expect(toggle).not.toHaveCSS("background-image", "none");
  await page.keyboard.up("Space");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toHaveAttribute("data-pressed", /.*/);
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await expect(page).not.toHaveURL(/#report-details$/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#report-details$/);

  await page.keyboard.press("Tab");
  await expect(remove).toBeFocused();
  await expect(remove).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await expect(remove).toHaveCount(0);

  await link.hover();
  const hoverThickness = await link.evaluate((el) => getComputedStyle(el).textDecorationThickness);
  await page.mouse.down();
  await expect(link).not.toHaveCSS("text-decoration-thickness", hoverThickness);
  await page.mouse.up();
});
