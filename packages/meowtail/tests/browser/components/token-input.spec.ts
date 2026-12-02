import { expect, test } from "@playwright/test";
import { resolve } from "node:path";
import { h } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { TokenInput } from "../../../src/components/token-input";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "token-input.fixture.tsx")],
  target: "browser",
});

test("static TokenInput submits only selected values through the associated form", async ({
  page,
}) => {
  await page.setContent(
    renderToHtml(
      h(
        "div",
        {},
        h("form", { id: "external" }),
        h(TokenInput, { form: "external", name: "token", readOnly: true, value: ["one", "two"] }),
        h(TokenInput, { form: "external", name: "disabled", disabled: true, value: ["skip"] }),
        h(
          "fieldset",
          { disabled: true },
          h(TokenInput, { form: "external", name: "in-fieldset", value: ["skip"] }),
        ),
        h(TokenInput, {
          form: "external",
          name: "pending",
          required: true,
          "aria-label": "Required tokens",
        }),
      ),
    ),
  );
  const draft = page.getByRole("textbox", { name: "Required tokens" });
  await draft.fill("unresolved draft");
  const submitted = await page.locator("form").evaluate((form: HTMLFormElement) => ({
    data: [...new FormData(form).entries()],
    valid: form.checkValidity(),
  }));
  expect(submitted).toEqual({
    data: [
      ["token", "one"],
      ["token", "two"],
    ],
    valid: false,
  });
});

test("TokenInput batches paste and preserves draft, focus and form ownership", async ({ page }) => {
  const compiled = await bundle;
  expect(compiled.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await compiled.outputs[0]!.text() });
  const controlled = page.getByRole("textbox", { name: "Controlled tokens" });
  const local = page.getByRole("textbox", { name: "Local tokens" });
  const form = page.locator("form");
  const data = (name: string) =>
    form.evaluate((element: HTMLFormElement, key) => new FormData(element).getAll(key), name);
  const apply = page.getByRole("button", { name: "Apply proposal" });
  const details = page.getByLabel("Change details");
  const paste = async (text: string) => {
    await controlled.evaluate((element, content) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text", content);
      element.dispatchEvent(new ClipboardEvent("paste", { clipboardData, cancelable: true }));
    }, text);
  };

  await controlled.focus();
  await paste("green,unresolved,yellow,draft");
  await expect(details).toHaveText("draft-paste:virtual:red,blue,green,yellow");
  await expect(controlled).toHaveValue("unresolved,draft");
  expect(await data("controlled")).toEqual(["red", "blue"]);
  await apply.click();
  expect(await data("controlled")).toEqual(["red", "blue", "green", "yellow"]);

  await controlled.fill("");
  await paste("new,veto,rest");
  await expect(controlled).toHaveValue("new,veto,rest");
  await controlled.press("Enter");
  await expect(controlled).toHaveValue("new,veto,rest");
  expect(await data("controlled")).toEqual(["red", "blue", "green", "yellow"]);

  await controlled.fill("composed text");
  await controlled.dispatchEvent("compositionstart");
  await controlled.press("Enter");
  await expect(controlled).toHaveValue("composed text");
  await expect(details).toHaveText("enter-key:keyboard:red,blue,green,yellow,new,veto,rest");
  await controlled.dispatchEvent("compositionend");

  await controlled.fill("");
  await controlled.press("ArrowRight");
  const yellow = page.getByRole("button", { name: "Remove yellow" });
  await expect(yellow).toBeFocused();
  await yellow.press("ArrowRight");
  const green = page.getByRole("button", { name: "Remove green" });
  await expect(green).toBeFocused();
  await green.press("Delete");
  await apply.focus();
  await apply.press("Enter");
  await expect(apply).toBeFocused();
  await expect(green).toHaveCount(0);

  await page.getByRole("button", { name: "Add through bridge" }).click();
  await expect(details).toHaveText("imperative:agent:red,blue,yellow,grace-id");
  await apply.click();
  expect(await data("controlled")).toEqual(["red", "blue", "yellow", "grace-id"]);

  const clear = page.getByRole("button", { name: "Clear local" });
  await page.getByRole("button", { name: "Toggle read-only" }).click();
  await expect(local).toHaveAttribute("data-readonly", "");
  await clear.click();
  await expect(page.getByLabel("Controller result")).toHaveText("false");
  expect(await data("local")).toEqual(["seed"]);
  await page.getByRole("button", { name: "Toggle read-only" }).click();
  await page.getByRole("button", { name: "Toggle fieldset" }).click();
  await expect(local).toBeDisabled();
  await clear.click();
  await expect(page.getByLabel("Controller result")).toHaveText("false");
  expect(await data("local")).toEqual([]);
  await page.getByRole("button", { name: "Toggle fieldset" }).click();
  await clear.click();
  await expect(page.getByLabel("Controller result")).toHaveText("true");
  await expect(local).toHaveAttribute("data-required", "");
  expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
  await local.fill("draft");
  expect(await form.evaluate((element: HTMLFormElement) => element.checkValidity())).toBe(false);
  await page.getByRole("button", { name: "Reset form" }).click();
  await expect(local).toHaveValue("");
  await expect.poll(() => data("local")).toEqual(["seed"]);
  expect(await data("controlled")).toEqual(["red", "blue", "yellow", "grace-id"]);
});

test("TokenInput reconciles Shadow DOM reset and later draft edits through native form data", async ({
  page,
}) => {
  const compiled = await bundle;
  expect(compiled.success).toBe(true);
  await page.setContent('<div id="host" data-shadow></div>');
  await page.addScriptTag({ content: await compiled.outputs[0]!.text() });
  const draft = page.getByRole("textbox", { name: "Local tokens" });
  const form = page.locator("#token-form");
  const values = () =>
    form.evaluate((element: HTMLFormElement) => new FormData(element).getAll("local"));

  await draft.fill("temporary");
  await draft.press("Enter");
  await expect.poll(values).toEqual(["seed", "temporary"]);
  await form.evaluate((element: HTMLFormElement) => {
    const root = element.getRootNode() as ShadowRoot;
    const input = root.querySelector<HTMLInputElement>('input[aria-label="Local tokens"]')!;
    element.addEventListener(
      "reset",
      () => {
        input.value = "Fresh draft";
        input.dispatchEvent(new InputEvent("input", { inputType: "insertText", bubbles: true }));
      },
      { once: true },
    );
    element.reset();
  });
  await expect.poll(values).toEqual(["seed"]);
  await expect(draft).toHaveValue("Fresh draft");

  await draft.focus();
  await draft.evaluate((element: HTMLInputElement) => element.setSelectionRange(6, 6));
  await draft.pressSequentially("new ");
  await expect(draft).toHaveValue("Fresh new draft");
  await expect(draft).toHaveJSProperty("selectionStart", 10);
  await draft.press("Enter");
  await expect.poll(values).toEqual(["seed", "Fresh new draft"]);

  await form.evaluate((element: HTMLFormElement) => {
    const root = element.getRootNode() as ShadowRoot;
    const input = root.querySelector<HTMLInputElement>('input[aria-label="Local tokens"]')!;
    input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    element.addEventListener(
      "reset",
      () => {
        input.value = "Expired composition";
        input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true }));
      },
      { once: true },
    );
    element.reset();
  });
  await expect(draft).toHaveValue("");
  await expect.poll(values).toEqual(["seed"]);
});

test("token field adds, steps back into tokens and repairs focus after the host removes one", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=token-field");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const draft = page.getByRole("textbox", { name: "To" });
  const tokens = page.getByRole("list", { name: "Added items" }).first();

  await draft.fill("grace");
  await page.keyboard.press("Enter");
  await expect(tokens.getByRole("button", { name: "Remove Grace Hopper" })).toBeVisible();
  await expect(draft).toHaveValue("");
  await expect(draft).toBeFocused();

  // A comma ends a token as it is typed; a rejected duplicate stays in the draft.
  await draft.pressSequentially("alan,");
  await expect(tokens.getByRole("listitem")).toHaveCount(3);
  await draft.fill("ada");
  await page.keyboard.press("Enter");
  await expect(draft).toHaveValue("ada");
  await expect(page.getByText("ada is already added.")).toBeVisible();

  // An unknown entry becomes an invalid token whose name says so.
  await draft.fill("nobody");
  await page.keyboard.press("Enter");
  const invalid = tokens.getByRole("button", { name: "Remove nobody" });
  await expect(invalid).toHaveAccessibleDescription("Needs attention");

  // The first Backspace on an empty draft only moves to the last token; the next removes it.
  await page.keyboard.press("Backspace");
  await expect(invalid).toBeFocused();
  await page.keyboard.press("Backspace");
  await expect(tokens.getByRole("listitem")).toHaveCount(3);
  await expect(tokens.getByRole("button", { name: "Remove Alan Turing" })).toBeFocused();

  // Arrow keys move between tokens and back to the draft; one tab stop for all tokens.
  await page.keyboard.press("ArrowLeft");
  await expect(tokens.getByRole("button", { name: "Remove Grace Hopper" })).toBeFocused();
  await expect(tokens.locator('button[tabindex="0"]')).toHaveCount(1);
  await page.keyboard.press("End");
  await expect(draft).toBeFocused();

  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Submitted ada, grace, alan.")).toBeVisible();
});

test("a required token field blocks submission until a token exists", async ({ page }) => {
  await page.goto("/canvas.html?story=token-field");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const tokens = page.locator('[data-slot="token-input"]').first();
  await tokens.getByRole("button", { name: "Remove Ada Lovelace" }).click();
  await expect(tokens.getByRole("listitem")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "To" })).toBeFocused();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText(/^Submitted/)).toHaveCount(0);
  expect(
    await page
      .getByRole("textbox", { name: "To" })
      .evaluate((input: HTMLInputElement) => input.validationMessage),
  ).toBe("Add at least one item.");
});
