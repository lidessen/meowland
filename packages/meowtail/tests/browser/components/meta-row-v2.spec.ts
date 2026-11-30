import { expect, test } from "@playwright/test";

test("metadata wraps whole facts, recalculates its first separator, and omits invalid progress", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=meta-row-v2-contract");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const row = page.locator('[data-slot="meta-row"][aria-label="Run facts"]');
  const separators = row.locator('[data-slot="meta-row-separator"]:visible');
  await expect(separators).toHaveCount(2);
  const separatorGeometry = await separators.evaluateAll((nodes) =>
    nodes.map((node) => ({
      mark: getComputedStyle(node, "::before").content,
      top: node.getBoundingClientRect().top,
      parentTop: node.parentElement!.getBoundingClientRect().top,
    })),
  );
  for (const separator of separatorGeometry) {
    expect(separator.mark).toContain("·");
    expect(Math.abs(separator.top - separator.parentTop)).toBeLessThan(2);
  }
  await page.screenshot({ path: test.info().outputPath("meta-row-narrow.png") });
  const progress = row.getByRole("progressbar", { name: "Budget" });
  await expect(progress).toHaveAttribute("aria-valuenow", "45");
  const boxes = await row.locator(":scope > *").evaluateAll((elements) =>
    elements.map((element) => ({
      left: element.getBoundingClientRect().left,
      right: element.getBoundingClientRect().right,
      parent: element.parentElement!.getBoundingClientRect().right,
    })),
  );
  for (const box of boxes) expect(box.right).toBeLessThanOrEqual(box.parent + 1);
  await page.getByRole("button", { name: "Toggle first" }).click();
  await expect(separators).toHaveCount(1);
  await page.getByRole("button", { name: "Invalidate" }).click();
  await expect(progress).toHaveCount(0);
  await expect(separators).toHaveCount(0);
  await page.getByRole("button", { name: "Restore progress" }).click();
  await expect(row.getByRole("progressbar", { name: "Budget" })).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await expect(separators).toHaveCount(1);
  await expect(
    page.locator(
      '[data-slot="meta-row"][aria-label="Progress only"] [data-slot="meta-row-separator"]:visible',
    ),
  ).toHaveCount(0);
});
