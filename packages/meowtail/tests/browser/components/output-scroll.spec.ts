import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "output-scroll.fixture.tsx")],
  target: "browser",
});

test("terminal follows streamed output until the reader scrolls away and copies all lines", async ({
  page,
}) => {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  expect(errors).toEqual([]);
  const terminal = page.locator("#stream-terminal");
  const body = terminal.locator('[data-slot="output-block-body"]');
  const root = terminal.locator('[data-slot="output-block"]');
  const header = terminal.locator('[data-slot="output-block-header"]');
  await expect(header).toHaveAttribute("data-meowcss-part", "scroll-area-viewport");
  await expect
    .poll(() => header.evaluate((element) => element.scrollHeight - element.clientHeight))
    .toBeGreaterThan(0);
  await header.focus();
  await page.keyboard.press("End");
  await expect.poll(() => header.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await header.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(body).toHaveAttribute("data-meowcss-part", "scroll-area-viewport");
  await expect(root).toHaveAttribute("data-meowcss-part", "scroll-area");
  await expect(root).toHaveAttribute("data-at-y-end", "");
  await expect(body.getByText("Line 30", { exact: true })).toBeVisible();
  await expect(body.getByText("Line 1", { exact: true })).toHaveCount(1);
  const end = () =>
    body.evaluate(
      (element) => Math.abs(element.scrollHeight - element.clientHeight - element.scrollTop) < 2,
    );
  await expect.poll(end).toBe(true);
  await page.locator("#append").click();
  await expect(body.getByText("Line 31", { exact: true })).toBeVisible();
  await expect.poll(end).toBe(true);
  await body.locator("details").evaluate((element) => {
    (element as HTMLDetailsElement).open = true;
  });
  await expect(body.getByText("Line 15", { exact: true })).toBeVisible();
  await expect.poll(end).toBe(true);
  await body.evaluate((element) => {
    element.scrollTop = 60;
  });
  await expect(root).not.toHaveAttribute("data-sticking", "");
  const reading = await body.evaluate((element) => element.scrollTop);
  await page.locator("#append").click();
  await expect(body.getByText("Line 32", { exact: true })).toHaveCount(1);
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBe(reading);
  await body.focus();
  await page.keyboard.press("End");
  await expect.poll(end).toBe(true);
  await expect(root).toHaveAttribute("data-sticking", "");
  await page.locator("#append").click();
  await expect(body.getByText("Line 33", { exact: true })).toHaveCount(1);
  await expect.poll(end).toBe(true);
  await terminal.getByRole("button", { name: "Copy", exact: true }).click();
  expect(
    await page.evaluate(() => (window as unknown as { copiedOutput: string }).copiedOutput),
  ).toContain("Line 33");
  expect(
    (await page.evaluate(() => (window as unknown as { copiedOutput: string }).copiedOutput)).split(
      "\n",
    ),
  ).toHaveLength(33);
  await body.focus();
  await expect(body).toBeFocused();
  const empty = page.locator("#empty-terminal");
  await expect(empty).toHaveAttribute("data-terminal-body", "false");
  await page.locator("#start-output").click();
  await expect(empty).toHaveAttribute("data-terminal-body", "true");
  await expect(empty.getByText("First result")).toBeVisible();
});

test("code and read, diff, and search retain their labelled native scrolling surfaces", async ({
  page,
}) => {
  const result = await bundle;
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
  const code = page.locator('[data-slot="code-block-content"]');
  await expect(code).toHaveJSProperty("tagName", "PRE");
  await expect(code.locator(':scope > code[data-slot="code-block-code"]')).toHaveCount(1);
  await expect(code).toHaveAttribute("data-meowcss-part", "scroll-area-viewport");
  await code.focus();
  await expect(code).toBeFocused();
  await expect
    .poll(() => code.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Soft wrap" }).click();
  await expect
    .poll(() => code.evaluate((element) => element.scrollWidth - element.clientWidth))
    .toBe(0);
  for (const name of ["read-block", "diff-block", "search-results"]) {
    const viewport = page.locator(`[data-slot="${name}"] [data-slot="output-block-body"]`);
    await expect(viewport).toHaveAttribute("data-meowcss-part", "scroll-area-viewport");
    await expect(viewport).toHaveAttribute("aria-label", "Output content");
  }
});
