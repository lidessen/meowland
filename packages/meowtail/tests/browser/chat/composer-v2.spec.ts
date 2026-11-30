import { expect, test } from "@playwright/test";

test("vetoed and ignored controlled edits restore value and caret", async ({ page }) => {
  await page.goto("/canvas.html?story=chat-composer-v2");
  const field = page.getByRole("textbox", { name: "Veto draft" });
  await field.fill("abcd");
  await field.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(2, 2));
  await page.locator("#toggle-veto").evaluate((node: HTMLElement) => node.click());
  await field.pressSequentially("X");
  await expect(field).toHaveValue("abcd");
  expect(await field.evaluate((element: HTMLTextAreaElement) => element.selectionStart)).toBe(2);
  await expect(page.getByLabel("Change receipt")).toHaveText("input-edit:keyboard");
  await expect(page.getByLabel("Input count")).toHaveText("2");
  await page.locator("#toggle-veto").evaluate((node: HTMLElement) => node.click());
  await page.locator("#toggle-ignore").evaluate((node: HTMLElement) => node.click());
  await field.pressSequentially("Y");
  await expect(field).toHaveValue("abcd");
  expect(await field.evaluate((element: HTMLTextAreaElement) => element.selectionStart)).toBe(2);
});

test("a refused suggestion keeps text and selection and never calls onAccept", async ({ page }) => {
  await page.goto("/canvas.html?story=chat-composer-v2");
  const field = page.getByRole("textbox", { name: "Veto draft" });
  await field.pressSequentially("@");
  const list = page.getByRole("listbox", { name: "People" });
  await expect(list).toBeVisible();
  await page.locator("#toggle-veto").evaluate((node: HTMLElement) => node.click());
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("@");
  expect(await field.evaluate((element: HTMLTextAreaElement) => element.selectionStart)).toBe(1);
  await expect(list).toBeVisible();
  await expect(page.getByLabel("Accept count")).toHaveText("0");
  await expect(page.getByLabel("Change receipt")).toHaveText("suggestion-accept:keyboard");
  await page.locator("#toggle-veto").evaluate((node: HTMLElement) => node.click());
  await page.locator("#toggle-ignore").evaluate((node: HTMLElement) => node.click());
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("@");
  await expect(page.getByLabel("Accept count")).toHaveText("0");
  await page.locator("#toggle-ignore").evaluate((node: HTMLElement) => node.click());
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("@alex ");
  await expect(page.getByLabel("Accept count")).toHaveText("1");
});

test("reset restores local initial and controlled current values without change callbacks", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=chat-composer-v2");
  const local = page.getByRole("textbox", { name: "Local reset" });
  await local.fill("Edited");
  await page.getByRole("button", { name: "Reset local" }).click();
  await expect(local).toHaveValue("Initial");
  await expect(page.getByLabel("Change receipt")).toHaveText("local-change");
  await expect(page.getByLabel("Local change count")).toHaveText("1");
  const controlled = page.getByRole("textbox", { name: "Controlled reset" });
  await controlled.fill("Host edit");
  await page.getByRole("button", { name: "Reset controlled" }).click();
  await expect(controlled).toHaveValue("Host edit");
  await expect(page.getByLabel("Change receipt")).toHaveText("controlled-change");
  await expect(page.getByLabel("Controlled change count")).toHaveText("1");
  const canceled = page.getByRole("textbox", { name: "Canceled reset" });
  await canceled.fill("Keep this");
  await page.getByRole("button", { name: "Reset canceled" }).click();
  await expect(canceled).toHaveValue("Keep this");
});

test("composition input remains editable and composing Enter does not submit", async ({ page }) => {
  await page.goto("/canvas.html?story=chat-composer-v2");
  const field = page.getByRole("textbox", { name: "Veto draft" });
  await field.focus();
  await field.evaluate((element: HTMLTextAreaElement) => {
    element.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }));
    element.dispatchEvent(
      new InputEvent("beforeinput", {
        bubbles: true,
        cancelable: true,
        inputType: "insertCompositionText",
        data: "a",
        isComposing: true,
      }),
    );
    element.value = "a";
    element.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        inputType: "insertCompositionText",
        data: "a",
        isComposing: true,
      }),
    );
    element.dispatchEvent(
      new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        key: "Enter",
        isComposing: true,
      }),
    );
    element.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "a" }));
  });
  await expect(field).toHaveValue("a");
  await expect(page.getByLabel("Submit count")).toHaveText("0");
});

test("Assistant receives accepted suggestion text before submission", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.goto("/canvas.html?story=assistant-suggestion-v2");
  const field = page.getByRole("textbox", { name: "Message" });
  await field.pressSequentially("@");
  await expect(page.getByRole("listbox", { name: "People" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("@alex ");
  await expect(page.getByLabel("Assistant draft")).toHaveText("@alex ");
  await expect(page.getByLabel("Assistant accepted")).toHaveText("1");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Assistant submitted")).toHaveText("@alex ");
  await expect(field).toHaveValue("");
});

test("the TaskComposer block uses one value path for mention and starter actions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/canvas.html?story=console-block-composer");
  const field = page.getByRole("textbox", { name: "Task description" });
  await field.fill("");
  await page.getByRole("button", { name: "Reference tasks" }).click();
  await expect(field).toHaveValue("@");
  await expect(field).toBeFocused();
  await expect(page.getByRole("listbox", { name: "Tasks" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("@t-103 ");
  await field.fill("");
  await page.getByRole("button", { name: /Fix a failing test/ }).click();
  await expect(field).toHaveValue("Find why the failing test fails and fix it. ");
});

test.describe("touch suggestions", () => {
  test.use({ hasTouch: true });
  test("acceptance reports touch and retains text focus", async ({ page }) => {
    await page.goto("/canvas.html?story=chat-composer-v2");
    const field = page.getByRole("textbox", { name: "Veto draft" });
    await field.tap();
    await field.pressSequentially("@");
    await page.getByRole("listbox", { name: "People" }).getByRole("option", { name: "Alex" }).tap();
    await expect(field).toHaveValue("@alex ");
    await expect(page.getByLabel("Change receipt")).toHaveText("suggestion-accept:touch");
    await expect(page.getByLabel("Accept count")).toHaveText("1");
  });
});
