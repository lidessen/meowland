import { expect, test } from "@playwright/test";

test("tabs skip disabled controls with the keyboard and retain an inactive draft", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto("/canvas.html?story=tabs");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const list = page.getByRole("tablist", { name: "Project views" });
  const overview = list.getByRole("tab", { name: "Overview" });
  const notes = list.getByRole("tab", { name: "Work notes" });
  const files = list.getByRole("tab", { name: "Files" });
  await expect(overview).toHaveAttribute("aria-selected", "true");
  await overview.focus();
  await page.keyboard.press("ArrowRight");
  await expect(notes).toBeFocused();
  await expect(notes).toHaveAttribute("aria-selected", "true");
  const draft = page.getByRole("textbox", { name: "Work draft" });
  await draft.fill("An unfinished note");
  await notes.focus();
  await page.keyboard.press("End");
  await expect(files).toBeFocused();
  await expect(draft).toHaveCount(0);
  await page.keyboard.press("ArrowLeft");
  await expect(notes).toBeFocused();
  await expect(draft).toHaveValue("An unfinished note");
  const activePanel = page.getByRole("tabpanel", { name: "Work notes" });
  await expect(activePanel).toBeVisible();
  const selected = page
    .getByRole("tablist", { name: "Controlled views" })
    .getByRole("tab", { name: "Details" });
  await selected.click();
  await expect(selected).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Details" })).toContainText("detailed record");
});
