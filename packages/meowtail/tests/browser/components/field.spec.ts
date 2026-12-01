import { expect, test } from "@playwright/test";

test("a native label focuses the control while live help and error update in place", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=field");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const input = page.getByRole("textbox", { name: "Project name" });
  const toggle = page.getByRole("button", { name: "Toggle error" });
  await page.locator("label", { hasText: "Project name" }).click();
  await expect(input).toBeFocused();
  await input.fill("A draft");
  await expect(input).toHaveAccessibleDescription("Choose a name for the workspace.");
  await toggle.click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAttribute("data-invalid", "");
  await expect(input).toHaveAccessibleDescription(
    "Choose a name for the workspace. Enter a project name.",
  );
  await toggle.click();
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await expect(input).not.toHaveAttribute("data-invalid");
  await expect(input).toHaveAccessibleDescription("Choose a name for the workspace.");
  await expect(input).toHaveValue("A draft");
});

test("the FormCard block forwards Field help and validity to its native inputs", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=console-block-form");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const directory = page.getByRole("textbox", { name: "Working directory" });
  await expect(directory).toHaveAccessibleDescription(
    "An absolute path on this machine; the cell works inside it.",
  );
  await expect(directory).toHaveJSProperty("required", true);
  await expect(directory).toHaveAttribute("data-required", "");
  expect(await directory.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(
    true,
  );
  await page.locator("label", { hasText: "Working directory" }).click();
  await expect(directory).toBeFocused();
  await expect(page.getByRole("combobox", { name: "Harness" })).toHaveCount(1);
});
