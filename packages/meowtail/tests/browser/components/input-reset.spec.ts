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
