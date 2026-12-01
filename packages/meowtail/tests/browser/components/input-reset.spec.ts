import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "input-reset.fixture.tsx")],
  target: "browser",
});

test("native reset restores authored defaults and keeps the latest controlled value", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  const controlled = page.getByRole("textbox", { name: "Controlled", exact: true });
  const uncontrolled = page.getByRole("textbox", { name: "Uncontrolled", exact: true });
  await page.getByRole("button", { name: "Update", exact: true }).click();
  await expect(controlled).toHaveValue("Updated");
  await uncontrolled.fill("Edited");
  const reset = page.getByRole("button", { name: "Reset", exact: true });
  await reset.click();
  await expect(controlled).toHaveValue("Updated");
  await expect(uncontrolled).toHaveValue("Draft");
  await uncontrolled.fill("Keep this edit");
  await page.getByRole("button", { name: "Cancel future resets" }).click();
  await reset.click();
  await expect(uncontrolled).toHaveValue("Keep this edit");
  await expect(controlled).toHaveValue("Updated");
});

test("email writes, reset and native form data share the normalized text value", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  const input = page.getByRole("textbox", { name: "Recipients" });
  const output = page.getByLabel("Reported recipients");
  await expect(input).toHaveValue("first@example.com,second@example.com");
  await page.getByRole("button", { name: "Set recipients", exact: true }).click();
  await expect(input).toHaveValue("a@example.com,b@example.com");
  await expect(output).toHaveText("a@example.com,b@example.com");
  await page.getByRole("button", { name: "Set blocked recipient" }).click();
  await expect(input).toHaveValue("a@example.com,b@example.com");
  await expect(output).toHaveText("blocked@example.com");
  await page.getByRole("button", { name: "Read recipients" }).click();
  await expect(output).toHaveText("a@example.com,b@example.com | a@example.com,b@example.com");
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(input).toHaveValue("first@example.com,second@example.com");
});
