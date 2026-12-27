import { expect, test } from "@playwright/test";

test("the bar composer puts a full draft row above attach, choices and send when narrow and keeps one row when wide", async ({
  page,
}) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/canvas.html?story=assistant-complete");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    await page.getByRole("textbox", { name: "Message", exact: true }).fill("Short draft");
    const composer = page.locator('[data-slot="prompt-input"]');
    const geometry = await composer.evaluate((element) => {
      const measure = (target: Element) => {
        const bounds = target.getBoundingClientRect();
        return {
          left: bounds.left,
          right: bounds.right,
          top: bounds.top,
          bottom: bounds.bottom,
          center: bounds.y + bounds.height / 2,
        };
      };
      return {
        composer: measure(element),
        attach: measure(element.querySelector('[aria-label="Attach files"]')!),
        input: measure(element.querySelector("textarea")!),
        send: measure(element.querySelector('[aria-label="Send message"]')!),
        choices: measure(element.querySelector('[data-slot="prompt-input-trailing"]')!),
      };
    });
    expect(geometry.attach.left).toBeGreaterThanOrEqual(geometry.composer.left);
    expect(geometry.send.right).toBeLessThanOrEqual(geometry.composer.right);
    if (viewport.width === 390) {
      // A narrow container with trailing controls gives the draft the full first row; attach,
      // the model choices and send share the quiet row beneath it.
      expect(geometry.input.bottom).toBeLessThanOrEqual(geometry.attach.top);
      expect(geometry.input.bottom).toBeLessThanOrEqual(geometry.choices.top);
      expect(geometry.input.bottom).toBeLessThanOrEqual(geometry.send.top);
      expect(Math.abs(geometry.input.left - geometry.attach.left)).toBeLessThan(1);
      expect(Math.abs(geometry.input.right - geometry.send.right)).toBeLessThan(1);
      expect(Math.abs(geometry.attach.center - geometry.choices.center)).toBeLessThan(1);
      expect(Math.abs(geometry.choices.center - geometry.send.center)).toBeLessThan(1);
      expect(geometry.attach.right).toBeLessThanOrEqual(geometry.choices.left);
      expect(geometry.choices.right).toBeLessThanOrEqual(geometry.send.left);
    } else {
      // A wide one keeps attach, short draft, choices and send on one center line.
      expect(Math.abs(geometry.attach.center - geometry.input.center)).toBeLessThan(1);
      expect(Math.abs(geometry.send.center - geometry.input.center)).toBeLessThan(1);
      expect(geometry.attach.right).toBeLessThanOrEqual(geometry.input.left);
      expect(geometry.input.right).toBeLessThanOrEqual(geometry.choices.left);
      expect(geometry.choices.right).toBeLessThanOrEqual(geometry.send.left);
    }
  }
});

test("the attachment action retains keyboard activation, draft and disabled semantics", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=assistant-complete");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const input = page.getByRole("textbox", { name: "Message", exact: true });
  const attach = page.getByRole("button", { name: "Attach files", exact: true });
  const composer = page.locator('[data-slot="assistant-composer"]');
  const messages = page.locator("[data-assistant-message-id]");
  await input.fill("Keep this draft");
  const before = await messages.count();
  for (const key of ["Enter", "Space"]) {
    await attach.focus();
    const chosen = page.waitForEvent("filechooser");
    await attach.press(key);
    await (
      await chosen
    ).setFiles({
      name: `${key}-attachment.txt`,
      mimeType: "text/plain",
      buffer: Buffer.from("Local fixture attachment"),
    });
    await expect(
      composer.getByRole("link", { name: new RegExp(`${key}-attachment.txt`) }),
    ).toBeVisible();
  }
  await expect(input).toHaveValue("Keep this draft");
  await expect(messages).toHaveCount(before);
  await page.getByRole("button", { name: "Toggle disabled", exact: true }).click();
  await expect(attach).toBeDisabled();
  await page.getByRole("button", { name: "Toggle disabled", exact: true }).click();
  await expect(attach).toBeEnabled();
});

test("the bar composer keeps its trailing choices on one row beside send", async ({ page }) => {
  for (const width of [680, 1000]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/canvas.html?story=assistant-complete");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    const geometry = await page
      .locator('[data-slot="prompt-input-trailing"]')
      .evaluate((trailing) => {
        const model = trailing.querySelector('[data-slot="select-trigger"]')!;
        const history = trailing.querySelector(
          '[data-slot="button"][data-option-button-size^="icon"]',
        )!;
        const center = (element: Element) => {
          const bounds = element.getBoundingClientRect();
          return bounds.y + bounds.height / 2;
        };
        return {
          model: center(model),
          history: center(history),
        };
      });
    expect(Math.abs(geometry.model - geometry.history)).toBeLessThan(2);
  }
});
