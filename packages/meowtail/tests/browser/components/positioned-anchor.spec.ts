import { expect, test } from "@playwright/test";

for (const control of ["select", "combobox", "autocomplete", "tooltip"] as const) {
  test(`${control} positions at an alternate anchor without changing focus ownership`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 680 });
    await page.goto("/canvas.html?story=positioned-anchor");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
    const trigger = page.locator(`#anchor-${control}`);
    await trigger.focus();
    if (control === "select") await trigger.press("Enter");
    else if (control !== "tooltip") await trigger.fill("av");
    const surface = page.locator(`[data-slot="${control}-content"]`);
    await expect(surface).toBeVisible();
    await expect(surface).toHaveAttribute("data-side", "bottom");
    await expect.poll(() => surface.boundingBox()).toMatchObject({ x: 310, y: 294 });
    await expect
      .poll(() => surface.evaluate((element) => element.style.getPropertyValue("--anchor-width")))
      .toBe(control === "autocomplete" ? "0px" : "92px");

    if (control === "autocomplete") {
      await expect(surface.getByRole("option", { name: "Available" })).toBeVisible();
      await expect
        .poll(() =>
          surface.evaluate((element) => element.style.getPropertyValue("--anchor-fit-width")),
        )
        .toBe("140px");
    }

    if (control === "select" || control === "tooltip") {
      const anchor = page.locator("#alternate-anchor");
      await anchor.evaluate((element: HTMLElement) => {
        element.style.left = "480px";
        element.style.top = "650px";
        element.style.width = "96px";
      });
      await expect(surface).toHaveAttribute("data-side", "top");
      await expect.poll(async () => (await surface.boundingBox())?.x).toBe(480);
    }
    await page.keyboard.press("Escape");
    await expect(surface).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}
