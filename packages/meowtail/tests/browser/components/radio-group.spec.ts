import { expect, test } from "@playwright/test";

test("radio group preserves native naming, keyboard origin and cancellation", async ({ page }) => {
  await page.goto("/canvas.html?story=radio-group-controls");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const group = page.getByRole("group", { name: "Delivery target" });
  const draft = group.getByRole("radio", { name: "Draft" });
  const review = group.getByRole("radio", { name: "Review" });
  const blocked = group.getByRole("radio", { name: "Blocked" });
  await expect(draft).toBeChecked();
  await expect(review).toHaveAccessibleDescription("Send for review");
  await draft.focus();
  await page.keyboard.press("ArrowRight");
  await expect(review).toBeChecked();
  await expect(page.getByTestId("change")).toHaveText("review:arrow-key:keyboard");
  await page.keyboard.press("ArrowRight");
  await expect(review).toBeChecked();
  await expect(review).toBeFocused();
  await expect(page.getByTestId("change")).toHaveText("blocked:arrow-key:keyboard");
  await draft.focus();
  await page.keyboard.press("Space");
  await expect(draft).toBeChecked();
  await expect(page.getByTestId("change")).toHaveText("draft:item-press:keyboard");
  await blocked.click();
  await expect(draft).toBeChecked();
  await expect(page.getByTestId("change")).toHaveText("blocked:item-press:mouse");
  await expect(group.getByRole("radio", { name: "Disabled" })).toBeDisabled();
});

test("uncontrolled radio group participates in form data and reset", async ({ page }) => {
  await page.goto("/canvas.html?story=choice-group");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const form = page.locator("form").last();
  const last = form.getByRole("radio", { name: "The last work" });
  const blank = form.getByRole("radio", { name: "Blank page" });
  await expect(last).toBeChecked();
  await blank.check();
  await expect(blank).toBeChecked();
  expect(
    await form.evaluate((element: HTMLFormElement) => new FormData(element).get("startup")),
  ).toBe("new");
  await form.getByRole("button", { name: "Reset selection" }).click();
  await expect(last).toBeChecked();
});
