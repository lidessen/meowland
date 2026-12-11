import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`TableOfContents navigates by fragment and keeps host state live at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/canvas.html?story=table-of-contents&theme=standard&embedded");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

    const nav = page.getByRole("navigation", { name: "On this page" });
    const overview = nav.getByRole("link", { name: "Overview" });
    const milestones = nav.getByRole("link", { name: /^Milestones and decisions/ });
    const references = nav.getByRole("link", { name: "References" });
    await expect(nav.getByRole("link")).toHaveText([
      "Overview",
      "Milestones and decisions to review before the next planning session",
      "References",
    ]);
    await expect(nav.getByRole("list")).toHaveCount(2);
    await expect(nav.locator(":scope > ol > li:first-child > ol > li > a")).toHaveText(
      /^Milestones and decisions/,
    );
    await expect(overview).toHaveAttribute("aria-current", "location");
    expect(await nav.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(
      await nav.evaluate((node) => node.clientWidth),
    );
    const outlineBox = (await nav.boundingBox())!;
    const articleBox = (await page.getByRole("article").boundingBox())!;
    const longLinkBox = (await milestones.boundingBox())!;
    const shortLinkBox = (await overview.boundingBox())!;
    if (width === 390) {
      expect(articleBox.y).toBeGreaterThanOrEqual(outlineBox.y + outlineBox.height);
      expect(longLinkBox.height).toBeGreaterThan(shortLinkBox.height);
    } else {
      expect(articleBox.x).toBeGreaterThanOrEqual(outlineBox.x + outlineBox.width);
    }

    await milestones.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#toc-milestones$/);
    await expect(page.locator(":target")).toHaveText(/^Milestones and decisions/);
    await references.click();
    await expect(page).toHaveURL(/#toc-references%2520$/);
    await expect(page.locator(":target")).toHaveText("References");
    await expect(overview).toHaveAttribute("aria-current", "location");

    const toggle = page.getByRole("button", { name: "Toggle References as current" });
    await toggle.click();
    await expect(nav.locator('[aria-current="location"]')).toHaveText("References");
    await toggle.click();
    await expect(nav.locator("[aria-current]")).toHaveCount(0);

    await page.getByRole("button", { name: "Shorten the milestones link" }).click();
    await expect(milestones).toHaveText("Milestones and decisions");
  });
}
