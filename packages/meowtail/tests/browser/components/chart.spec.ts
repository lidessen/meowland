import { expect, test } from "@playwright/test";

test("chart reads each category from the keyboard and carries every value in a table", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=chart");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const figure = page.getByRole("figure", { name: "Tasks completed by team" });
  const plot = figure.getByRole("group", { name: "Tasks completed by team" });
  await expect(plot).toHaveAccessibleDescription(/arrow keys/);
  // The drawing itself is hidden from assistive technology; the wrapper is the focus target.
  await expect(figure.locator("svg[aria-hidden='true']").first()).toBeAttached();
  await expect(figure.getByRole("list", { name: "Legend" }).getByRole("listitem")).toHaveCount(3);
  await expect(figure.locator('[data-slot="chart-bar"]')).toHaveCount(12);

  await plot.focus();
  await page.keyboard.press("ArrowRight");
  const live = figure.getByRole("status");
  await expect(live).toHaveText("Design. January: 42, February: 48, March: 51");
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await expect(live).toHaveText("Support. January: 38, February: 44, March: No value");
  await expect(figure.locator('[data-slot="chart-tooltip"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(figure.locator('[data-slot="chart-tooltip"]')).toBeHidden();

  await figure.getByText("Show data").click();
  const table = figure.getByRole("table", { name: "Tasks completed by team" });
  await expect(table.getByRole("row")).toHaveCount(5);
  await expect(table.getByRole("row", { name: /Support/ })).toContainText("No value");
});

test("line charts keep their marks through host updates and fit the container", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=chart");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const figure = page.getByRole("figure", { name: "Response time" });
  const line = figure.locator('[data-slot="chart-line"]').first();
  await line.evaluate((element) => {
    (element as unknown as { marked: boolean }).marked = true;
  });
  const before = await line.getAttribute("d");
  await page.getByRole("button", { name: "New week" }).click();
  await expect(line).not.toHaveAttribute("d", before!);
  // Same element: the update moved the mark instead of replacing the drawing.
  expect(
    await line.evaluate((element) => (element as unknown as { marked?: boolean }).marked),
  ).toBe(true);
  const svg = figure.locator('[data-slot="chart-svg"]');
  const box = (await svg.boundingBox())!;
  const plot = (await figure.getByRole("group", { name: "Response time" }).boundingBox())!;
  expect(Math.abs(box.width - plot.width)).toBeLessThanOrEqual(1);
  // One series needs no legend; two do.
  await expect(figure.getByRole("list", { name: "Legend" })).toBeVisible();
  await expect(
    page
      .getByRole("figure", { name: "Monthly active readers" })
      .getByRole("list", { name: "Legend" }),
  ).toBeHidden();
});

test("single-series bar chart shows all value labels, accents the target bar, and ignores cursor clearing", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=chart");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  // Multi-series Comparison receives both new props and must show no side effects.
  const comparison = page.getByRole("figure", { name: "Tasks completed by team" });
  await expect(comparison.locator('[data-slot="chart-highlight"]')).toBeHidden();
  await expect(comparison.locator('[data-slot="chart-value-label"]')).toHaveCount(0);
  await expect(comparison.locator("[data-target]")).toHaveCount(0);

  const figure = page.getByRole("figure", { name: "Daily spend" });
  const plot = figure.getByRole("group", { name: "Daily spend" });
  const highlight = figure.locator('[data-slot="chart-highlight"]');
  await expect(highlight).toBeVisible();
  await expect(highlight).toHaveText("Thu · Spend: $2,150");
  await expect(plot).toHaveAccessibleDescription(/Thu · Spend: \$2,150/);

  const labels = figure.locator('[data-slot="chart-value-label"]');
  await expect(labels).toHaveCount(7);
  expect(await labels.allTextContents()).toEqual([
    "$1,240",
    "$980",
    "$1,520",
    "$2,150",
    "$1,890",
    "$1,120",
    "$1,460",
  ]);

  const targetBar = figure.locator('[data-slot="chart-bar"][data-target]');
  await expect(targetBar).toHaveCount(1);
  const styles = await page.evaluate(() => {
    const fig = Array.from(document.querySelectorAll("figure")).find((el) =>
      el.querySelector("figcaption")?.textContent?.includes("Daily spend"),
    )!;
    const probe = document.createElement("span");
    probe.style.color = "var(--ui-accent-base)";
    fig.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    const t = getComputedStyle(fig.querySelector('[data-slot="chart-bar"][data-target]')!);
    const o = getComputedStyle(fig.querySelector('[data-slot="chart-bar"]:not([data-target])')!);
    return {
      accent,
      targetFill: t.fill,
      targetOpacity: Number(t.opacity),
      otherOpacity: Number(o.opacity),
    };
  });
  expect(styles.targetFill).toBe(styles.accent);
  expect(styles.targetOpacity).toBe(1);
  expect(styles.otherOpacity).toBeLessThan(1);

  // Cursor movement, Escape, and blur never clear the persistent target.
  await plot.focus();
  await page.keyboard.press("ArrowRight");
  await expect(figure.getByRole("status")).toHaveText("Mon. Spend: $1,240");
  await expect(highlight).toHaveText("Thu · Spend: $2,150");
  await expect(targetBar).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(figure.locator('[data-slot="chart-tooltip"]')).toBeHidden();
  await expect(highlight).toHaveText("Thu · Spend: $2,150");
  await expect(targetBar).toHaveCount(1);
  await plot.blur();
  await expect(highlight).toHaveText("Thu · Spend: $2,150");
  await expect(targetBar).toHaveCount(1);

  await figure.getByText("Show data").click();
  await expect(figure.getByRole("table", { name: "Daily spend" }).getByRole("row")).toHaveCount(8);
});

test("single-series line chart updates target and data deterministically while preserving SVG nodes", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=chart");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const figure = page.getByRole("figure", { name: "Daily revenue" });
  const highlight = figure.locator('[data-slot="chart-highlight"]');
  const line = figure.locator('[data-slot="chart-line"]');
  const marker = figure.locator('[data-slot="chart-marker"]').first();
  const targetMarker = figure.locator('[data-slot="chart-marker"][data-target]');

  await expect(highlight).toHaveText("Dec 17 · Daily revenue: $1,840");
  await expect(figure.locator('[data-slot="chart-value-label"]')).toHaveText(["$1,840"]);
  const markerStyle = await page.evaluate(() => {
    const fig = Array.from(document.querySelectorAll("figure")).find((el) =>
      el.querySelector("figcaption")?.textContent?.includes("Daily revenue"),
    )!;
    const probe = document.createElement("span");
    probe.style.color = "var(--ui-accent-base)";
    fig.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    const targetFill = getComputedStyle(
      fig.querySelector('[data-slot="chart-marker"][data-target]')!,
    ).fill;
    return { accent, targetFill };
  });
  expect(markerStyle.targetFill).toBe(markerStyle.accent);

  await line.evaluate((el) => ((el as unknown as { marked: boolean }).marked = true));
  await marker.evaluate((el) => ((el as unknown as { marked: boolean }).marked = true));
  await targetMarker.evaluate((el) => ((el as unknown as { marked: boolean }).marked = true));

  await page.getByRole("button", { name: "Update revenue" }).click();
  await expect(highlight).toHaveText("Dec 17 · Daily revenue: $2,040");
  await expect(figure.locator('[data-slot="chart-value-label"]')).toHaveText(["$2,040"]);

  await page.getByRole("button", { name: "Target Dec 19" }).click();
  await expect(highlight).toHaveText("Dec 19 · Daily revenue: $1,610");
  await expect(figure.locator('[data-slot="chart-value-label"]')).toHaveText(["$1,610"]);

  expect(await line.evaluate((el) => (el as unknown as { marked?: boolean }).marked)).toBe(true);
  expect(await marker.evaluate((el) => (el as unknown as { marked?: boolean }).marked)).toBe(true);
  expect(await targetMarker.evaluate((el) => (el as unknown as { marked?: boolean }).marked)).toBe(
    true,
  );

  await page.getByRole("button", { name: "Clear target" }).click();
  await expect(highlight).toBeHidden();
  await expect(figure.locator('[data-slot="chart-value-label"]')).toHaveCount(0);
  await expect(figure.locator("[data-target]")).toHaveCount(0);
});

for (const scheme of ["light", "dark"] as const) {
  test(`360px ${scheme} keeps skipped target summary readable without overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/canvas.html?story=chart");
    await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const figure = page.getByRole("figure", { name: "Daily revenue" });
    const plot = figure.getByRole("group", { name: "Daily revenue" });
    const highlight = figure.locator('[data-slot="chart-highlight"]');
    await highlight.scrollIntoViewIfNeeded();
    await expect(highlight).toBeVisible();
    await expect(highlight).toHaveText("Dec 17 · Daily revenue: $1,840");

    // Verify the x-axis label for Dec 17 is thinned out at 360px.
    const dec17Visibility = await figure
      .locator('[data-slot="chart-category"]')
      .filter({ hasText: "Dec 17" })
      .getAttribute("visibility");
    expect(dec17Visibility).toBe("hidden");

    // Opening another cursor tooltip keeps the summary above the plot and readable.
    await plot.focus();
    await page.keyboard.press("ArrowRight");
    const tooltip = figure.locator('[data-slot="chart-tooltip"]');
    await expect(tooltip).toBeVisible();
    await expect(highlight).toBeVisible();
    const boxes = {
      highlight: (await highlight.boundingBox())!,
      plot: (await plot.boundingBox())!,
      tooltip: (await tooltip.boundingBox())!,
    };
    expect(boxes.highlight.y + boxes.highlight.height).toBeLessThanOrEqual(boxes.plot.y + 1);
    expect(boxes.tooltip.y).toBeGreaterThanOrEqual(boxes.plot.y + boxes.plot.height - 1);

    // On a 360px viewport (~328px content width), Daily spend collapses all-labels to the target.
    const spend = page.getByRole("figure", { name: "Daily spend" });
    const spendHighlight = spend.locator('[data-slot="chart-highlight"]');
    await spendHighlight.scrollIntoViewIfNeeded();
    await expect(spendHighlight).toBeVisible();
    await expect(spendHighlight).toHaveText("Thu · Spend: $2,150");
    await expect(spend.locator('[data-slot="chart-value-label"]')).toHaveText(["$2,150"]);
    await expect(spend.locator('[data-slot="chart-value-label"][data-target]')).toHaveCount(1);
  });
}
