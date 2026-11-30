import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "assistant-scroll-source.fixture.tsx")],
  target: "browser",
});

test("Assistant retains a reading anchor across prepend and returns focus to latest", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent(`<style>
    [data-slot="assistant-view-messages"] { position:relative; display:flex; flex-direction:column; height:260px }
    [data-slot="assistant-view-viewport"] { flex:1 1 0; min-height:0; overflow:auto }
    [data-assistant-message-id] { min-height:60px }
  </style><div id="host"></div>`);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  expect(errors).toEqual([]);
  const root = page.locator('[data-slot="assistant-view-messages"]');
  const viewport = page.locator('[data-slot="assistant-view-viewport"]');
  await expect(root).toHaveAttribute("data-meowcss-part", "scroll-area");
  await expect(viewport).toHaveAttribute("data-meowcss-part", "scroll-area-viewport");
  await expect(root).toHaveAttribute("data-at-y-end", "");
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
  await viewport.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(root).not.toHaveAttribute("data-sticking", "");
  const row = page.locator('[data-assistant-message-id="0"]');
  const before = (await row.boundingBox())!.y;
  await page.getByRole("button", { name: "Load older messages" }).click();
  await expect(page.locator('[data-assistant-message-id="older"]')).toHaveCount(1);
  await expect.poll(async () => (await row.boundingBox())!.y).toBeCloseTo(before, 0);
  await page.evaluate(() => (window as unknown as { appendMessage(): void }).appendMessage());
  await expect.poll(async () => (await row.boundingBox())!.y).toBeCloseTo(before, 0);
  await page.getByRole("button", { name: "Back to latest" }).click();
  await expect(root).toHaveAttribute("data-at-y-end", "");
  await expect(viewport).toBeFocused();
  expect(errors).toEqual([]);
});
