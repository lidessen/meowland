import { expect, test } from "@playwright/test";
import { resolve } from "node:path";
import { h } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { Textarea } from "../../../src/components/textarea";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "textarea.fixture.tsx")],
  target: "browser",
});

test("static textarea submits its escaped multiline default before scripts", async ({ page }) => {
  const html = renderToHtml(
    h("form", { children: h(Textarea, { name: "notes", defaultValue: "\nFirst & second" }) }),
  );
  await page.setContent(html);
  const field = page.locator("textarea");
  await expect(field).toHaveValue("\nFirst & second");
  expect(
    await page.locator("form").evaluate((form: HTMLFormElement) => new FormData(form).get("notes")),
  ).toBe("\nFirst & second");
});

test("textarea preserves Field association, composition, selection and external form reset", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  const notes = page.getByRole("textbox", { name: "Notes" });
  const controlled = page.getByRole("textbox", { name: "Controlled" });
  await expect(notes).toHaveAttribute("rows", "4");
  await expect(notes).toHaveValue("\nDraft");
  await page.getByText("Notes", { exact: true }).click();
  await expect(notes).toBeFocused();
  await notes.fill("alpha\nbeta");
  await notes.evaluate((node: HTMLTextAreaElement) => {
    node.setSelectionRange(2, 2);
    node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }));
    node.setRangeText("z", 2, 2, "end");
    node.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        data: "z",
        inputType: "insertCompositionText",
        isComposing: true,
      }),
    );
    node.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "z" }));
  });
  await expect(notes).toHaveValue("alzpha\nbeta");
  expect(await notes.evaluate((node: HTMLTextAreaElement) => node.selectionStart)).toBe(3);
  const form = page.locator("#external");
  expect(await form.evaluate((node: HTMLFormElement) => new FormData(node).get("notes"))).toBe(
    "alzpha\nbeta",
  );
  await controlled.fill("Proposed");
  await expect(controlled).toHaveValue("Initial");
  await page.getByRole("button", { name: "Accept controlled" }).click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(notes).toHaveValue("\nDraft");
  await expect(controlled).toHaveValue("Accepted");
  await page.getByRole("button", { name: "Try locked edit" }).click();
  await expect(page.locator("output")).toHaveText("false");
  await expect(page.getByRole("textbox", { name: "Locked" })).toHaveValue("Locked draft");
  await notes.fill("Keep");
  await page.getByRole("button", { name: "Cancel resets" }).click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(notes).toHaveValue("Keep");
});
