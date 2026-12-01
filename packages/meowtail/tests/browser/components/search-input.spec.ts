import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "search-input.fixture.tsx")],
  target: "browser",
});

test("search supports filtering, clearing and native field states across appearances", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=search-input");
  const search = page.getByRole("searchbox", { name: "Search in the current project" });
  await search.fill("theme");
  await expect(page.locator("[data-search-title]:visible")).toHaveCount(1);
  await expect(page.getByRole("status").filter({ hasText: "1 local result" })).toBeVisible();
  for (const scheme of ["light", "dark"]) {
    await page.getByRole("combobox", { name: /^Appearance/ }).selectOption(scheme);
    await expect(search).toHaveValue("theme");
    await search.focus();
    await expect(search).toBeFocused();
  }
  await search.fill("missing");
  await expect(page.locator("[data-search-empty]")).toBeVisible();
  await search.fill("");
  await expect(page.locator("[data-search-title]:visible")).toHaveCount(3);
  await expect(page.getByRole("searchbox", { name: "Waiting for index" })).toBeDisabled();
  await expect(page.getByRole("searchbox", { name: "Scope locked" })).not.toBeEditable();
  await expect(page.getByRole("searchbox", { name: "Query format" })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByRole("searchbox", { name: "Query format" })).toHaveAccessibleDescription(
    "This sample accepts title text only; remove the filter expression.",
  );
});

test("controlled search keeps a composing draft and shares cancellation with the agent", async ({
  page,
}) => {
  const compiled = await bundle;
  expect(compiled.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await compiled.outputs[0]!.text() });
  const search = page.getByRole("searchbox", { name: "Controlled search" });
  const changes = page.getByLabel("Search changes");
  await search.focus();
  await search.evaluate((input: HTMLInputElement) => {
    input.setSelectionRange(1, 3);
    input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    input.value = "blocked";
    input.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        isComposing: true,
        inputType: "insertCompositionText",
      }),
    );
  });
  await page
    .getByRole("button", { name: "Update owner" })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(search).toHaveValue("blocked");
  await expect(changes).toBeEmpty();
  await search.evaluate((input: HTMLInputElement) => {
    input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  });
  await expect(search).toHaveValue("external");
  await expect(changes).toHaveText("virtual:blocked");
  expect(
    await search.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd]),
  ).toEqual([1, 3]);
  await search.evaluate((input: HTMLInputElement) => {
    input.value = "blocked";
    input.dispatchEvent(
      new InputEvent("input", { bubbles: true, inputType: "insertCompositionText" }),
    );
  });
  await expect(search).toHaveValue("external");
  await expect(changes).toHaveText("virtual:blocked");
  await search.fill("accepted");
  await expect(changes).toHaveText("virtual:blocked|virtual:accepted");
  await page.getByRole("button", { name: "Set by agent" }).click();
  await expect(search).toHaveValue("agentquery");
  await expect(changes).toHaveText("virtual:blocked|virtual:accepted|agent:agentquery");
});

test("an external native form and disabled fieldset govern the search value", async ({ page }) => {
  const compiled = await bundle;
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await compiled.outputs[0]!.text() });
  const search = page.getByRole("searchbox", { name: "External search" });
  const form = page.locator("#search-form");
  const data = () => form.evaluate((node: HTMLFormElement) => new FormData(node).get("scope"));
  await search.fill("working");
  expect(await data()).toBe("working");
  await form.evaluate((node) => node.replaceWith(node.cloneNode()));
  await page.getByRole("button", { name: "Reset external search" }).click();
  await expect(search).toHaveValue("initial");
  await page.getByRole("button", { name: "Read external search" }).click();
  await expect(page.getByLabel("Controller result")).toHaveText("initial");
  await page.getByRole("button", { name: "Toggle fieldset" }).click();
  await expect(search).toBeDisabled();
  expect(await data()).toBeNull();
  await page.getByRole("button", { name: "Clear external search" }).click();
  await expect(page.getByLabel("Controller result")).toHaveText("false");
  await page.getByRole("button", { name: "Toggle fieldset" }).click();
  await page.getByRole("button", { name: "Clear external search" }).click();
  await expect(page.getByLabel("Controller result")).toHaveText("true");
  await expect(search).toHaveValue("");
  expect(await search.evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true);
});
