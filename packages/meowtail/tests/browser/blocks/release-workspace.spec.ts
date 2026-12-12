import { expect, test, type Page } from "@playwright/test";

async function openBlock(page: Page, name: string, width = 390) {
  await page.setViewportSize({ width, height: 852 });
  await page.goto(`/canvas.html?story=block-${name}&view=1&theme=iris`);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
}

test("a reserved latest action never overlaps the transcript or changes its height", async ({
  page,
}) => {
  await openBlock(page, "chat-01");
  const viewport = page.getByRole("region", { name: "Conversation with claude" });
  const latest = page.locator('[data-slot="conversation-latest"]');
  await page.locator("summary:visible").first().click();
  await expect(latest).toBeVisible();
  const before = (await viewport.boundingBox())!;
  expect((await latest.boundingBox())!.y).toBeGreaterThanOrEqual(before.y + before.height);
  await latest.press("Enter");
  await expect(latest).toBeHidden();
  await expect(viewport).toBeFocused();
  expect((await viewport.boundingBox())!.height).toBeCloseTo(before.height);
});

test("a contiguous range joins without seams and splits without moving text", async ({ page }) => {
  await openBlock(page, "docs-02");
  const rows = page.getByRole("group", { name: "Release paragraphs" }).getByRole("button");
  const paint = () =>
    rows.evaluateAll((elements) =>
      elements.map((el) => {
        const bg = getComputedStyle(el, "::before");
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return {
          start: parseFloat(bg.borderStartStartRadius),
          end: parseFloat(bg.borderEndStartRadius),
          top: box.top + parseFloat(style.borderTopWidth) + parseFloat(bg.top),
          bottom: box.bottom - parseFloat(style.borderBottomWidth) - parseFloat(bg.bottom),
          text: el.firstElementChild!.getBoundingClientRect().left,
        };
      }),
    );
  const before = await paint();
  expect(before[1]!.start).toBeGreaterThan(0);
  expect(before[3]!.end).toBeGreaterThan(0);
  for (const index of [1, 2]) {
    expect(before[index]!.end).toBe(0);
    expect(before[index + 1]!.start).toBe(0);
    expect(before[index]!.bottom).toBeCloseTo(before[index + 1]!.top);
  }
  await rows.nth(2).press("Space");
  await expect(rows.nth(2)).toBeFocused();
  await expect(rows.nth(2)).toHaveAttribute("aria-pressed", "false");
  const after = await paint();
  expect(after[1]!.end).toBeGreaterThan(0);
  expect(after[3]!.start).toBeGreaterThan(0);
  expect(after.map((x) => x.text)).toEqual(before.map((x) => x.text));
  await rows.nth(4).click({ modifiers: ["Shift"] });
  await expect(page.getByText("3 selected")).toBeVisible();
  await page.getByRole("button", { name: "Move selection up" }).click();
  await expect(rows.nth(1)).toContainText("Pin a filter");
  await expect(rows.nth(1)).toHaveAttribute("aria-pressed", "true");
});

test("changing panes preserves source disclosures, the editor and a queued question", async ({
  page,
}) => {
  await openBlock(page, "chat-05", 960);
  const input = page.getByRole("textbox", { name: "Message" });
  const editor = page.getByRole("textbox", { name: "Draft Markdown" });
  const history = page.locator('[data-slot="chat-process"]');
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await input.fill("What about permissions?");
  await history.locator('[data-slot="tool-header"]').first().click();
  await history.locator('[data-slot="reasoning-summary"]').first().click();
  await button("Edit").click();
  await expect(editor).toBeFocused();
  const copy = (await editor.inputValue()) + "\n\nUpdated by the reviewer.";
  await editor.fill(copy);
  await page.setViewportSize({ width: 390, height: 852 });
  await expect(input).toBeHidden();
  await expect(editor).toBeFocused();
  await button("Chat").click();
  await expect(input).toHaveValue("What about permissions?");
  await input.press("Enter");
  await expect(page.getByRole("log").getByText("What about permissions?")).toBeVisible();
  await expect(page.locator("[data-reasoning-dot]").first()).toBeVisible();
  await input.fill("And CSV?");
  await expect(button("Send message")).toBeDisabled();
  await expect(page.getByText(/AT-268 has no confirmed date/)).toBeVisible();
  await expect(button("Send message")).toBeEnabled();
  await expect(page.getByText(/Start with customer-visible/)).toBeVisible();
  await expect(history.getByText(/AT-252/)).toBeVisible();
  await button("Draft").click();
  await expect(editor).toHaveValue(copy);
  await page.setViewportSize({ width: 960, height: 852 });
  await expect(input).toHaveValue("And CSV?");
  await button("Preview").click();
  await expect(page.getByText("Updated by the reviewer.")).toBeVisible();
  await button("Add rollout note").click();
  await expect(page.getByRole("heading", { name: "Shared views" })).toBeVisible();
  await button("Remove note").click();
  await button("Edit").click();
  await expect(editor).toHaveValue(copy);
});

test("the process owns disclosure alignment and the document owns its heading scale", async ({
  page,
}) => {
  await openBlock(page, "chat-05", 960);
  const column = async (slot: string) =>
    (await page.locator(`[data-slot="${slot}"]`).first().boundingBox())!.x;
  expect(await column("composer-panel")).toBeCloseTo(await column("message-list-content"));
  const tool = await column("tool-label");
  expect(await column("reasoning-label")).toBeCloseTo(tool);
  await page.locator('[data-slot="reasoning-summary"]').first().click();
  expect(await column("reasoning-text")).toBeCloseTo(tool);
  const headings = await page
    .locator('[data-slot="prose"] :is(h1, h2)')
    .evaluateAll((nodes) => nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  expect(headings[0]).toBeGreaterThan(headings[1]!);
  await page.setViewportSize({ width: 320, height: 780 });
  await expect(page.getByRole("button", { name: "Draft", exact: true })).toBeVisible();
  expect(await column("composer-panel")).toBeCloseTo(await column("message-list-content"));
  expect(await column("reasoning-label")).toBeCloseTo(await column("tool-label"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a command scrolls locally and retry replaces the failed output", async ({ page }) => {
  await openBlock(page, "chat-06", 320);
  const tool = page.locator('[data-slot="tool"]');
  const output = tool.locator('[data-slot="terminal"]:visible');
  const box = (await tool.boundingBox())!;
  expect((await output.boundingBox())!.width).toBeCloseTo(box.width, 0);
  await page.getByText("Command", { exact: true }).click();
  expect((await tool.boundingBox())!.width).toBeCloseTo(box.width, 0);
  const command = page.getByLabel("Command", { exact: true });
  await expect(command).toBeVisible();
  expect(await command.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("Release check passed.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry" })).toBeHidden();
});

test("cancelling confirmation preserves a decision draft and confirming leaves one receipt", async ({
  page,
}) => {
  await openBlock(page, "chat-07");
  await page.getByRole("button", { name: "Request changes" }).click();
  const note = page.getByRole("textbox", { name: "Review comment" });
  await note.fill("Clarify rollout dates");
  const review = page.getByRole("button", { name: "Review decision" });
  await review.click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(note).toHaveValue("Clarify rollout dates");
  await review.click();
  await page.getByRole("button", { name: "Confirm decision" }).click();
  await expect(page.getByText("Changes requested", { exact: true })).toBeVisible();
  await expect(review).toBeHidden();
});

test("checking, inspecting and editing a record stay independent", async ({ page }) => {
  await openBlock(page, "table-04", 1120);
  const inspected = page.getByRole("button", { name: "Saved views", exact: true });
  await inspected.click();
  const box = page.getByRole("checkbox", { name: /Workspace activity/ });
  await box.check();
  const edit = page.getByRole("button", { name: "Edit status for Saved views" });
  await edit.click();
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();
  await edit.click();
  await page.getByRole("button", { name: "Draft", exact: true }).click();
  await expect(edit).toHaveText("Draft");
  await expect(box).toBeChecked();
  await expect(inspected).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Filter release notes").fill("absent");
  await expect(page.getByText("No matching updates")).toBeVisible();
});

test("rewriting requires a fresh source and restores focus to that paragraph", async ({ page }) => {
  await openBlock(page, "docs-03", 720);
  const source = page.getByRole("textbox", { name: "Overview paragraph" });
  await page.getByText("Suggest a rewrite").click();
  await source.fill("You can now export this view.");
  const accept = page.getByRole("button", { name: "Accept" });
  await expect(accept).toBeDisabled();
  await page.getByText("Re-propose").click();
  await accept.click();
  await expect(source).toHaveValue("You can export this view.");
  await expect(source).toBeFocused();
});

test("each paragraph retains its own edits, proposal and stale status", async ({ page }) => {
  await openBlock(page, "docs-03", 390);
  const editor = page.getByRole("textbox");
  const accept = page.getByRole("button", { name: "Accept" });
  await page.getByText("Suggest a rewrite").click();
  await editor.fill("You can now check permissions.");
  await expect(accept).toBeDisabled();
  await page.getByRole("button", { name: "Edit Saved views" }).click();
  await expect(editor).toBeFocused();
  await expect(editor).toHaveAccessibleName("Saved views paragraph");
  await expect(accept).toBeHidden();
  await page.getByText("Suggest a rewrite").click();
  await expect(accept).toBeEnabled();
  await page.getByRole("button", { name: "Edit Overview" }).click();
  await expect(editor).toHaveValue("You can now check permissions.");
  await expect(accept).toBeDisabled();
  await page.getByRole("button", { name: "Decline" }).click();
  await page.getByRole("button", { name: "Edit Saved views" }).click();
  await accept.click();
  await expect(editor).toHaveValue(
    "You can save filters and sort order to return to the records that are important to your team.",
  );
});
