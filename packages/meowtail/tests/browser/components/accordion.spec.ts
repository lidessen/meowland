import { expect, test } from "@playwright/test";

test("native accordion keeps one section open and retains drafts when keyboard focus moves", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=accordion");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const settings = page.getByRole("group", { name: "Settings sections" });
  const general = settings.locator("summary", { hasText: "General" });
  const privacy = settings.locator("summary", { hasText: "Privacy" });
  await expect(settings.locator("details[open]")).toContainText("General");
  await general.focus();
  await page.keyboard.press("ArrowDown");
  await expect(privacy).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(settings.locator("details[open]")).toHaveCount(1);
  await expect(settings.locator("details[open]")).toContainText("Privacy");
  const draft = page.getByRole("textbox", { name: "Policy draft" });
  await draft.fill("A retained policy");
  await general.press("Enter");
  await expect(draft).toHaveCount(0);
  await privacy.press("Enter");
  await expect(draft).toHaveValue("A retained policy");
  await privacy.press("ArrowDown");
  await expect(general).toBeFocused();
  const releases = page.getByRole("group", { name: "Release notes" });
  await releases.locator("summary", { hasText: "Left as they were" }).click();
  await expect(releases.locator("details[open]")).toHaveCount(2);
});
