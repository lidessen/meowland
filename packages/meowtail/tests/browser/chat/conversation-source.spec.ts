import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "conversation-source.fixture.tsx")],
  target: "browser",
});

test("conversation keeps its slots, near-end threshold, reading position, and focus", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent(`<style>
    [data-slot="chat-conversation"] { display:flex; position:relative; flex-direction:column; min-height:0 }
    [data-slot="chat-conversation-viewport"] { flex:1 1 auto; min-height:0; overflow:auto }
  </style><div id="host"></div>`);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  expect(errors).toEqual([]);
  const viewport = page.locator('[data-slot="chat-conversation-viewport"]');
  const root = page.locator('[data-slot="chat-conversation"]');
  const latest = page.getByRole("button", { name: "Back to latest message" });
  await expect(viewport).toHaveAttribute("data-meowcss-part", "scroll-area-viewport");
  await expect(root).toHaveAttribute("data-meowcss-part", "scroll-area");
  await expect(root).toHaveAttribute("data-at-y-end", "");
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
  await viewport.evaluate((element) => {
    element.scrollTop = element.scrollHeight - element.clientHeight - 20;
  });
  await expect(root).toHaveAttribute("data-sticking", "");
  await expect(latest).toBeHidden();
  await viewport.evaluate((element) => {
    element.scrollTop = 100;
  });
  await expect(root).not.toHaveAttribute("data-sticking", "");
  await expect(latest).toBeVisible();
  const top = await viewport.evaluate((element) => element.scrollTop);
  await page.locator("#messages").evaluate((element) => {
    element.style.height = "1000px";
  });
  await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBe(top);
  await latest.click();
  await expect(viewport).toBeFocused();
  await expect(root).toHaveAttribute("data-at-y-end", "");
  await expect(latest).toBeHidden();
});
