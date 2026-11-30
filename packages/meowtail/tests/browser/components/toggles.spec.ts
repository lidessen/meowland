import { expect, test } from "@playwright/test";

test("native checkbox and switch preserve labels, keyboard, form values and reset ownership", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=toggles");
  const remember = page.getByRole("checkbox", { name: "Save this choice", exact: true });
  const confirm = page.getByRole("checkbox", { name: "Required before submitting", exact: true });
  const tools = page.getByRole("switch", { name: "Show tool process", exact: true });
  const notifications = page.getByRole("switch", {
    name: "Notifications (controlled)",
    exact: true,
  });
  const fixed = page.getByRole("switch", { name: "Always on (rejects changes)", exact: true });
  await expect(remember).toBeChecked();
  await page.getByText("Save this choice", { exact: true }).click();
  await expect(remember).not.toBeChecked();
  await tools.focus();
  await page.keyboard.press("Space");
  await expect(tools).not.toBeChecked();
  await notifications.click();
  await expect(notifications).not.toBeChecked();
  // click, rather than setChecked: a controlled caller can reject the proposal.
  await fixed.click();
  await expect(fixed).toBeChecked();
  expect(await confirm.evaluate((input) => (input as HTMLInputElement).validity.valueMissing)).toBe(
    true,
  );
  await confirm.check();
  const values = await confirm.evaluate((input) => [
    ...new FormData((input as HTMLInputElement).form!).keys(),
  ]);
  expect(values).toEqual(["confirm"]);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(remember).toBeChecked();
  await expect(tools).toBeChecked();
  await expect(confirm).not.toBeChecked();
  await expect(notifications).not.toBeChecked();
  await expect(fixed).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Currently unavailable", exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole("switch", { name: "Unavailable", exact: true })).toBeDisabled();
});

test("controlled reset follows a reassigned native form owner", async ({ page }) => {
  await page.goto("/canvas.html?story=toggles");
  const fixed = page.getByRole("switch", { name: "Always on (rejects changes)", exact: true });
  await fixed.evaluate((element) => {
    const form = document.createElement("form");
    form.id = "alternate-toggle-form";
    document.body.append(form);
    element.setAttribute("form", form.id);
    form.reset();
  });
  await expect(fixed).toBeChecked();
});

test("mixed, readonly and fieldset disabled states retain native behavior", async ({ page }) => {
  await page.goto("/canvas.html?story=toggles");
  const mixed = page.getByRole("checkbox", { name: "Some children selected" });
  const readonly = page.getByRole("checkbox", { name: "Read only choice" });
  const disabled = page.getByRole("checkbox", { name: "Fieldset disabled choice" });
  const form = mixed.locator("xpath=ancestor::form");
  await expect
    .poll(() =>
      mixed.evaluate((input: HTMLInputElement) => ({
        checked: input.checked,
        mixed: input.indeterminate,
      })),
    )
    .toEqual({ checked: false, mixed: true });
  expect(await form.evaluate((node: HTMLFormElement) => new FormData(node).has("mixed"))).toBe(
    false,
  );
  expect(await mixed.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(true);
  await mixed.focus();
  await page.keyboard.press("Space");
  await expect(mixed).toBeChecked();
  expect(await mixed.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(
    false,
  );
  await expect(page.locator("#toggle-source")).toHaveText("keyboard");
  expect(await form.evaluate((node: HTMLFormElement) => new FormData(node).get("mixed"))).toBe(
    "on",
  );
  await page.getByText("Read only choice", { exact: true }).click();
  await expect(readonly).toBeChecked();
  await readonly.focus();
  await page.keyboard.press("Space");
  await expect(readonly).toBeChecked();
  await expect(disabled).toBeDisabled();
  await page
    .locator("#try-disabled-toggle")
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(page.locator("#toggle-source")).toHaveText("false");
  await expect(disabled).not.toBeChecked();
  const fieldChoice = page.getByRole("checkbox", { name: "Field choice" });
  await page.getByText("Field choice", { exact: true }).click();
  await expect(fieldChoice).toBeChecked();
  await expect(fieldChoice).toHaveAttribute("id", "field-toggle-input");
  expect(
    await form.evaluate((node: HTMLFormElement) => new FormData(node).has("fieldset-choice")),
  ).toBe(false);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect
    .poll(() =>
      mixed.evaluate((input: HTMLInputElement) => ({
        checked: input.checked,
        mixed: input.indeterminate,
      })),
    )
    .toEqual({ checked: false, mixed: true });
});
