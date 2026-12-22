import { expect, test } from "@playwright/test";

for (const colorScheme of ["light", "dark"] as const) {
  test(`Studio media interactions in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/canvas.html?story=block-studio-01&embedded=1");
      const card = page.getByRole("article").filter({ hasText: "Coastal study" });
      const select = card.getByRole("button", { name: /^(Select|Selected)$/ });
      await select.click();
      await expect(select).toHaveAttribute("aria-pressed", "true");
      await select.click();
      await expect(select).toHaveAttribute("aria-pressed", "false");
      const opener = card.getByRole("button", { name: "Open Coastal study" });
      await opener.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(dialog.getByText("2 / 4")).toBeVisible();
      await expect(dialog.getByText("Wildlife portrait", { exact: true })).toBeVisible();
      await page.keyboard.press("ArrowLeft");
      await expect(dialog.getByText("1 / 4")).toBeVisible();
      expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(opener).toBeFocused();
      await opener.click();
      await dialog.getByRole("button", { name: "Use as reference" }).click();
      await expect(dialog).not.toBeVisible();
      const references = page.getByRole("region", { name: "Reference media" });
      await expect(references.getByText("Coastal study")).toBeVisible();
      await references.getByRole("button", { name: "Remove Coastal study" }).click();
      await expect(references.getByText("Coastal study")).not.toBeVisible();
      const drop = references.locator('[data-slot="reference-upload-drop"]');
      const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
      await drop.dispatchEvent("dragenter", { dataTransfer });
      await expect(drop).toHaveAttribute("data-dragging", "");
      await drop.dispatchEvent("dragleave", { dataTransfer });
      await expect(drop).not.toHaveAttribute("data-dragging", "");
      await page.locator('input[type="file"]').setInputFiles({
        name: "invalid.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("invalid"),
      });
      await expect(page.getByRole("alert")).toContainText("Choose an image, video or audio file.");
      const scrubber = page.getByRole("slider", { name: "Playback position" });
      await expect(scrubber).toBeEnabled();
      const audio = page.getByRole("group", { name: "Quiet tone" });
      const transport = audio.getByRole("button", { name: /^(Play|Pause)$/ });
      await transport.click();
      await expect(transport).toHaveText("Pause");
      await transport.click();
      await expect(transport).toHaveText("Play");
      await scrubber.focus();
      await page.keyboard.press("End");
      await expect(scrubber).not.toHaveValue("0");
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(1);
      await page.screenshot({
        path: test.info().outputPath(`studio-${width}.png`),
        fullPage: true,
      });
    }
  });
}
