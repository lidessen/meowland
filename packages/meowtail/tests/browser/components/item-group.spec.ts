import { expect, test } from "@playwright/test";

test("group treatment changes the highlight without moving the record or its text", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/canvas.html?story=list-group&embedded=1&theme=iris");
  const group = page.getByRole("group", { name: "Environments" });
  const row = group.getByRole("button", { name: "Production" });
  const title = row.getByText("Production");
  const geometry = () =>
    row.evaluate((el) => {
      const style = getComputedStyle(el);
      const highlight = getComputedStyle(el, "::before");
      return {
        color: style.backgroundColor,
        radius: parseFloat(style.borderRadius),
        fill: highlight.backgroundColor,
        divider: style.borderTopColor,
      };
    });
  await expect(row).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => document.fonts.ready);
  const inset = await geometry();
  const content = await title.boundingBox();
  const target = await row.boundingBox();
  expect(inset.fill).not.toBe(inset.color);
  await page.getByRole("radio", { name: "Continuous" }).check();
  await expect(row).toHaveAttribute("aria-pressed", "true");
  const continuous = await geometry();
  expect(continuous.color).toBe(inset.fill);
  expect(continuous.radius).toBe(0);
  expect(continuous.divider).not.toBe(inset.divider);
  expect(await title.boundingBox()).toEqual(content);
  expect(await row.boundingBox()).toEqual(target);
  await group.getByRole("button", { name: "Development" }).click();
  await page.keyboard.press("Tab");
  await expect(row).toBeFocused();
  const ring = await row.evaluate((el) => {
    const s = getComputedStyle(el);
    return { width: parseFloat(s.outlineWidth), offset: parseFloat(s.outlineOffset) };
  });
  expect(ring.width).toBeGreaterThan(0);
  expect(ring.width + ring.offset).toBeLessThanOrEqual(0);
  await page.getByRole("radio", { name: "Inset" }).check();
  await expect(group.getByRole("button", { name: "Development" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
