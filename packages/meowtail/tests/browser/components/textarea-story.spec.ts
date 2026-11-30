import { expect, test } from "@playwright/test";

test("textarea story keeps controlled and readonly fields usable", async ({ page }) => {
  await page.goto("/canvas.html?story=textarea");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const notes = page.getByRole("textbox", { name: "Notes" });
  await notes.fill("First line\nSecond line");
  await expect(notes).toHaveValue("First line\nSecond line");
  await expect(page.getByText("Draft: First line Second line")).toBeVisible();
  const readonly = page.getByRole("textbox", { name: "Review record" });
  await expect(readonly).toHaveJSProperty("readOnly", true);
  await expect(readonly).toHaveValue(/Review the complete document/);
  await expect(page.getByRole("textbox", { name: "Unavailable draft" })).toBeDisabled();
  await page.screenshot({ path: test.info().outputPath("textarea-story.png") });
});

test("FormCard retains its native textarea entry", async ({ page }) => {
  await page.goto("/canvas.html?story=console-block-form");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const prompt = page.getByRole("textbox", { name: "Prompt" });
  await expect(prompt).toHaveJSProperty("required", true);
  await prompt.fill("Run the task\nwith context");
  await expect(prompt).toHaveValue("Run the task\nwith context");
});
