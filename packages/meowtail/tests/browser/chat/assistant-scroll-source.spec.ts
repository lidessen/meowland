import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "assistant-scroll-source.fixture.tsx")],
  target: "browser",
});

const transcript = '[data-slot="assistant-view-viewport"]';

async function mountAssistant(page: Page, afterMount = "") {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent(`<style>
    [data-slot="assistant-view-messages"] { position:relative; display:flex; flex-direction:column; height:260px }
    ${transcript} { flex:1 1 0; min-height:0; overflow:auto }
    [data-assistant-message-id] { min-height:60px }
  </style><div id="host"></div>`);
  await page.addScriptTag({ content: (await result.outputs[0]!.text()) + "\n" + afterMount });
}

test("Assistant preserves a host's near-end reading position written during mount", async ({
  page,
}) => {
  await mountAssistant(
    page,
    `{
      const viewport = document.querySelector(${JSON.stringify(transcript)});
      viewport.scrollTop = viewport.scrollHeight - viewport.clientHeight - 18;
    }`,
  );
  const gap = await page.locator(transcript).evaluate(async (element) => {
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    return element.scrollHeight - element.clientHeight - element.scrollTop;
  });
  expect(gap).toBe(18);

  await page.evaluate(() => (window as unknown as { appendMessage(): void }).appendMessage());
  await expect(page.locator('[data-slot="assistant-view-messages"]')).toHaveAttribute(
    "data-at-y-end",
    "",
  );
});

test("Assistant follows to the end when a pointer press during mount leaves the viewport in place", async ({
  page,
}) => {
  await mountAssistant(
    page,
    `{
      const viewport = document.querySelector(${JSON.stringify(transcript)});
      const press = () => viewport.querySelector("[data-assistant-message-id]")
        .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      press();
      const observer = new ResizeObserver(() => {
        observer.disconnect();
        press();
      });
      observer.observe(viewport);
    }`,
  );
  const root = page.locator('[data-slot="assistant-view-messages"]');
  await expect(root).toHaveAttribute("data-at-y-end", "");
  await expect(root).toHaveAttribute("data-sticking", "");
});

test("Assistant retains a reading anchor across prepend and returns focus to latest", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  await mountAssistant(page);
  expect(errors).toEqual([]);
  const root = page.locator('[data-slot="assistant-view-messages"]');
  const viewport = page.locator(transcript);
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
