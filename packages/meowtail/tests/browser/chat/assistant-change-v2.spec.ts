import { expect, test } from "@playwright/test";

test("draft callback cancellation reaches the underlying suggestion request", async ({ page }) => {
  await page.goto("/canvas.html?story=assistant-change-v2");
  const field = page.getByRole("textbox", { name: "Message", exact: true });
  await field.pressSequentially("@");
  await expect(page.getByRole("listbox", { name: "People" })).toBeVisible();
  await page.locator("#veto-draft").evaluate((node: HTMLElement) => node.click());
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("@");
  await expect(page.getByLabel("Assistant receipt")).toHaveText("draft:suggestion-accept:keyboard");
  await expect(page.getByLabel("Assistant accept count")).toHaveText("0");
  await page.locator("#veto-draft").evaluate((node: HTMLElement) => node.click());
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("@alex ");
  await expect(page.getByLabel("Assistant accept count")).toHaveText("1");
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("");
  await expect(page.getByLabel("Assistant receipt")).toHaveText(
    "draft:submit-accepted:programmatic",
  );
});

test("model and reasoning choices forward cancelable Select details before local commit", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-change-v2");
  const model = page.getByRole("button", { name: "Model", exact: true });
  await expect(model).toContainText("Fast");
  await model.click();
  await page.getByRole("option", { name: "Accurate" }).click();
  await expect(model).toContainText("Fast");
  await expect(page.getByLabel("Assistant receipt")).toHaveText("model:item-press:mouse");
  await page.locator("#veto-choices").evaluate((node: HTMLElement) => node.click());
  await page.getByRole("option", { name: "Accurate" }).click();
  await expect(model).toContainText("Accurate");
  await page.locator("#veto-choices").evaluate((node: HTMLElement) => node.click());
  const reasoning = page.getByRole("button", { name: "Reasoning", exact: true });
  await expect(reasoning).toContainText("Quick");
  await reasoning.click();
  await page.getByRole("option", { name: "Deep" }).click();
  await expect(reasoning).toContainText("Quick");
  await expect(page.getByLabel("Assistant receipt")).toHaveText("reasoning:item-press:mouse");
});

test("attachment addition and keyboard removal use the same cancelable draft path", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-change-v2");
  const composer = page.locator('[data-slot="assistant-composer"]');
  await composer
    .locator('input[type="file"]')
    .setInputFiles({ name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("note") });
  await expect(composer.getByRole("link", { name: /note.txt/ })).toBeVisible();
  await expect(page.getByLabel("Assistant receipt")).toHaveText(
    "draft:attachment-add:programmatic",
  );
  const remove = composer.getByRole("button", { name: "Remove note.txt" });
  await page.getByRole("button", { name: "Toggle draft veto" }).click();
  await remove.focus();
  await page.keyboard.press("Enter");
  await expect(remove).toBeVisible();
  await expect(page.getByLabel("Assistant receipt")).toHaveText("draft:attachment-remove:keyboard");
  await page.getByRole("button", { name: "Toggle draft veto" }).click();
  await remove.click();
  await expect(remove).toHaveCount(0);
  await expect(page.getByLabel("Assistant receipt")).toHaveText("draft:attachment-remove:mouse");
});

test("rejected local attachments release their URLs; accepted URLs release on unmount", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-change-v2");
  await page.evaluate(() => {
    const create = URL.createObjectURL.bind(URL),
      revoke = URL.revokeObjectURL.bind(URL);
    const state = { created: [] as string[], revoked: [] as string[] };
    (window as typeof window & { objectUrls: typeof state }).objectUrls = state;
    URL.createObjectURL = (blob) => {
      const url = create(blob);
      state.created.push(url);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      state.revoked.push(url);
      revoke(url);
    };
  });
  const composer = page.locator('[data-slot="assistant-composer"]');
  await page.getByRole("button", { name: "Toggle draft veto" }).click();
  await composer
    .locator('input[type="file"]')
    .setInputFiles({ name: "rejected.txt", mimeType: "text/plain", buffer: Buffer.from("no") });
  await expect(composer.getByRole("link", { name: /rejected.txt/ })).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).objectUrls.revoked.length)).toBe(1);
  await page.getByRole("button", { name: "Toggle draft veto" }).click();
  await composer
    .locator('input[type="file"]')
    .setInputFiles({ name: "accepted.txt", mimeType: "text/plain", buffer: Buffer.from("yes") });
  await expect(composer.getByRole("link", { name: /accepted.txt/ })).toBeVisible();
  expect(await page.evaluate(() => (window as any).objectUrls.revoked.length)).toBe(1);
  await page.locator("#unmount-assistant").click();
  await expect(composer).toHaveCount(0);
  const state = await page.evaluate(() => (window as any).objectUrls);
  expect(state.revoked).toEqual(state.created);
});

test("JSON Assistant actions receive serializable draft and model change envelopes", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-json-change-v2");
  const field = page.getByRole("textbox", { name: "Message", exact: true });
  await field.pressSequentially("hi");
  await expect(field).toHaveValue("hi");
  await expect(page.getByLabel("JSON receipt")).toHaveText("draft:input-edit:keyboard");
  const model = page.getByRole("button", { name: "Model", exact: true });
  await model.click();
  await page.getByRole("option", { name: "Accurate" }).click();
  await expect(model).toContainText("Accurate");
  await expect(page.getByLabel("JSON receipt")).toHaveText("model:item-press:mouse");
});

test.describe("touch choice source", () => {
  test.use({ hasTouch: true });
  test("a model selection reports touch to the host", async ({ page }) => {
    await page.goto("/canvas.html?story=assistant-change-v2");
    await page.getByRole("button", { name: "Model", exact: true }).tap();
    await page.getByRole("option", { name: "Accurate" }).tap();
    await expect(page.getByLabel("Assistant receipt")).toHaveText("model:item-press:touch");
  });
  test("attachment removal reports touch to the host", async ({ page }) => {
    await page.goto("/canvas.html?story=assistant-change-v2");
    const composer = page.locator('[data-slot="assistant-composer"]');
    await composer
      .locator('input[type="file"]')
      .setInputFiles({ name: "touch.txt", mimeType: "text/plain", buffer: Buffer.from("touch") });
    await composer.getByRole("button", { name: "Remove touch.txt" }).tap();
    await expect(page.getByLabel("Assistant receipt")).toHaveText("draft:attachment-remove:touch");
  });
});

test("an asynchronous host attachment preserves edits made while it is pending", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-async-attachment-v2");
  const composer = page.locator('[data-slot="assistant-composer"]');
  await composer
    .locator('input[type="file"]')
    .setInputFiles({ name: "later.txt", mimeType: "text/plain", buffer: Buffer.from("content") });
  const field = page.getByRole("textbox", { name: "Message", exact: true });
  await field.fill("Newer edit");
  await page.locator("#finish-attachment").click();
  await expect(composer.getByRole("link", { name: /later.txt/ })).toBeVisible();
  await expect(field).toHaveValue("Newer edit");
  await expect(page.getByLabel("Async attachment receipt")).toHaveText(
    "attachment-add:programmatic",
  );
});

test("a controlled host ignoring an edit does not prevent consuming the unchanged submitted draft", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-ignored-edit-v2");
  const field = page.getByRole("textbox", { name: "Message", exact: true });
  await field.fill("Submitted");
  await page.keyboard.press("Enter");
  await page.locator("#ignore-edit").click();
  await field.pressSequentially("x");
  await expect(field).toHaveValue("Submitted");
  await page.locator("#finish-submit").click();
  await expect(field).toHaveValue("");
});
