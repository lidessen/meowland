import { expect, test, type Locator, type Page } from "@playwright/test";
import { resolve } from "node:path";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "delta-bar.fixture.tsx")],
  target: "browser",
  format: "iife",
});

async function mount(page: Page) {
  const result = await bundle;
  expect(result.success).toBe(true);
  await page.setContent('<!doctype html><div id="host"></div>');
  await page.addScriptTag({ content: await result.outputs[0]!.text() });
}

async function geometry(root: Locator) {
  const track = (await root.locator('[data-slot="delta-bar-track"]').boundingBox())!;
  const fill = (await root.locator('[data-slot="delta-bar-fill"]').boundingBox())!;
  return { track, fill, center: track.x + track.width / 2 };
}

test("marks extend from the center in logical directions and have no floor", async ({ page }) => {
  await mount(page);
  for (const [id, share, toRight] of [
    ["positive", 0.125, true],
    ["negative", 0.25, false],
    ["rtl-positive", 0.125, false],
    ["rtl-negative", 0.25, true],
    ["overflow", 0.5, true],
  ] as const) {
    const { track, fill, center } = await geometry(page.locator(`#standalone-host #${id}`));
    expect(fill.width / track.width).toBeCloseTo(share, 4);
    expect(toRight ? fill.x : fill.x + fill.width).toBeCloseTo(center, 1);
  }
  const { fill, track } = await geometry(page.locator("#standalone-host #tiny"));
  expect(track.width).toBeGreaterThanOrEqual(320);
  expect(fill.width).toBeGreaterThan(0);
  expect(fill.width).toBeLessThan(0.05);
  for (const id of ["zero", "missing", "invalid"]) {
    expect((await geometry(page.locator(`#standalone-host #${id}`))).fill.width).toBe(0);
  }
});

test("long signed text wraps in regular and stacked Table cells with the full track", async ({
  page,
}) => {
  await mount(page);
  const tableHost = page.locator("#table-host");
  const delta = tableHost.getByRole("group", { name: "Revenue change" });
  const value = delta.locator('[data-slot="delta-bar-value"]');
  const track = delta.locator('[data-slot="delta-bar-track"]');
  const cell = delta.locator("xpath=ancestor::td");
  await expect(track).toHaveAttribute("aria-hidden", "true");
  await expect(delta).not.toHaveAttribute("tabindex");
  await expect(delta.locator("[aria-live]")).toHaveCount(0);
  await expect(value).toHaveText(/^\+\$1[0]{45}\.00$/);

  for (const stacked of [false, true]) {
    if (stacked)
      await page.locator("#table-host").evaluate((host) => {
        host.style.width = "220px";
      });
    await expect(cell).toHaveCSS("display", stacked ? "grid" : "table-cell");
    const dimensions = await value.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return {
        lines: range.getClientRects().length,
        width: element.clientWidth,
        scrollWidth: element.scrollWidth,
      };
    });
    expect(dimensions.lines).toBeGreaterThan(1);
    expect(dimensions.scrollWidth).toBe(dimensions.width);
    const boxes = await geometry(delta);
    expect(boxes.track.width).toBeCloseTo((await delta.boundingBox())!.width, 1);
    expect(boxes.fill.width / boxes.track.width).toBeCloseTo(0.25, 3);
    const scroller = tableHost.locator('[data-slot="table-scroller"]');
    expect(await scroller.evaluate((node) => node.scrollWidth)).toBe(
      await scroller.evaluate((node) => node.clientWidth),
    );
  }
});

test("the Delta Bar story updates a shared scale in place", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/canvas.html?story=delta-bar&embedded=1");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const value = page.getByText("+$25.00", { exact: true });
  await expect(value).toBeVisible();
  await page.getByRole("button", { name: "Change value and scale" }).click();
  await expect(page.getByText("−$40.00", { exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Revenue changes" })).toBeVisible();
});

test("stacked Table rows share a track and zero point at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await mount(page);
  await page.locator("#table-host").evaluate((host) => {
    host.style.width = "100%";
  });
  const table = page.locator("#table-host").getByRole("table", { name: "Changes", exact: true });
  const cells = table.locator('td[data-label="Change"]');
  await expect(cells).toHaveCount(6);
  await expect(cells.first()).toHaveCSS("grid-template-columns", /px .*px/);
  const rows = await Promise.all(
    (await cells.all()).map(async (cell) => {
      const { track, center } = await geometry(cell);
      const fits = await cell.evaluate((node) => node.scrollWidth === node.clientWidth);
      return { width: track.width, center, fits };
    }),
  );
  expect(rows[0]!.width).toBeGreaterThan(0);
  expect(rows).toEqual(rows.map(() => ({ ...rows[0], fits: true })));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  for (const [index, content] of [
    [3, "none"],
    [4, '""'],
  ] as const) {
    const track = table.locator(`#stacked-${index} [data-slot="delta-bar-track"]`);
    expect(await track.evaluate((node) => getComputedStyle(node, "::after").content)).toBe(content);
  }
});

test("wide Table rows align track and value inline with fixed zero points and readable text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await mount(page);
  const table = page
    .locator("#wide-table-host")
    .getByRole("table", { name: "Wide changes", exact: true });
  const ids = [
    "wide-short",
    "wide-negative",
    "wide-missing",
    "wide-zero",
    "wide-invalid",
    "wide-long",
  ] as const;

  const costCell = table.locator("tbody tr").first().locator("td").nth(1);
  const costStyle = await costCell.evaluate((node) => {
    const style = getComputedStyle(node);
    return {
      color: style.color,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
    };
  });

  const metrics = await Promise.all(
    ids.map(async (id) => {
      const root = table.locator(`#${id}`);
      const track = root.locator('[data-slot="delta-bar-track"]');
      const value = root.locator('[data-slot="delta-bar-value"]');
      const trackBox = (await track.boundingBox())!;
      const valueBox = (await value.boundingBox())!;
      const cell = root.locator("xpath=ancestor::td");
      const fits = await cell.evaluate((node) => node.scrollWidth === node.clientWidth);
      const valueStyle = await value.evaluate((node) => {
        const style = getComputedStyle(node);
        return {
          color: style.color,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          textAlign: style.textAlign,
        };
      });
      const zeroContent = await track.evaluate((node) => getComputedStyle(node, "::after").content);
      return { id, trackBox, valueBox, fits, valueStyle, zeroContent };
    }),
  );

  const baseline = metrics[0]!;
  for (const row of metrics) {
    expect(row.fits, `${row.id} fits cell`).toBe(true);
    expect(row.trackBox.width, `${row.id} track width`).toBeCloseTo(baseline.trackBox.width, 1);
    expect(row.trackBox.x + row.trackBox.width / 2, `${row.id} zero point`).toBeCloseTo(
      baseline.trackBox.x + baseline.trackBox.width / 2,
      1,
    );
    expect(row.valueBox.x, `${row.id} value follows track`).toBeGreaterThanOrEqual(
      row.trackBox.x + row.trackBox.width,
    );
    expect(row.valueStyle.fontSize, `${row.id} matches cost fontSize`).toBe(costStyle.fontSize);
    expect(row.valueStyle.fontWeight, `${row.id} matches cost fontWeight`).toBe(
      costStyle.fontWeight,
    );
    expect(row.valueStyle.textAlign, `${row.id} end-aligned`).toBe("end");
    if (row.id !== "wide-long") {
      expect(
        Math.abs(
          row.trackBox.y + row.trackBox.height / 2 - (row.valueBox.y + row.valueBox.height / 2),
        ),
        `${row.id} vertically centered`,
      ).toBeLessThanOrEqual(1);
    }
  }

  for (const id of ["wide-short", "wide-negative", "wide-zero", "wide-long"]) {
    expect(metrics.find((row) => row.id === id)!.valueStyle.color, `${id} ink`).toBe(
      costStyle.color,
    );
  }
  const missing = metrics.find((row) => row.id === "wide-missing")!;
  const zero = metrics.find((row) => row.id === "wide-zero")!;
  const invalid = metrics.find((row) => row.id === "wide-invalid")!;
  expect(missing.zeroContent).toBe("none");
  expect(zero.zeroContent).toBe('""');
  expect(invalid.zeroContent).toBe('""');
  expect(missing.valueStyle.color).not.toBe(costStyle.color);
  expect(invalid.valueStyle.color).not.toBe(costStyle.color);

  const longValue = table.locator('#wide-long [data-slot="delta-bar-value"]');
  const longLayout = await longValue.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return {
      lines: range.getClientRects().length,
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
    };
  });
  expect(longLayout.lines).toBeGreaterThan(1);
  expect(longLayout.scrollWidth).toBe(longLayout.clientWidth);
});

test("RTL wide DeltaBar mirrors track and value order without shifting the zero point", async ({
  page,
}) => {
  await mount(page);
  const rows = await Promise.all(
    (["wide-rtl-positive", "wide-rtl-missing", "wide-rtl-negative"] as const).map(async (id) => {
      const root = page.locator(`#wide-rtl-host #${id}`);
      const track = root.locator('[data-slot="delta-bar-track"]');
      const value = root.locator('[data-slot="delta-bar-value"]');
      const fill = root.locator('[data-slot="delta-bar-fill"]');
      const trackBox = (await track.boundingBox())!;
      const valueBox = (await value.boundingBox())!;
      const fillBox = (await fill.boundingBox())!;
      const zeroContent = await track.evaluate((node) => getComputedStyle(node, "::after").content);
      return { id, trackBox, valueBox, fillBox, zeroContent };
    }),
  );

  const [positive, missing, negative] = rows;
  for (const row of rows) {
    expect(row.valueBox.x + row.valueBox.width).toBeLessThanOrEqual(row.trackBox.x);
    expect(row.trackBox.width).toBeCloseTo(positive!.trackBox.width, 1);
    expect(row.trackBox.x + row.trackBox.width / 2).toBeCloseTo(
      positive!.trackBox.x + positive!.trackBox.width / 2,
      1,
    );
  }
  const center = positive!.trackBox.x + positive!.trackBox.width / 2;
  expect(positive!.fillBox.x + positive!.fillBox.width).toBeCloseTo(center, 1);
  expect(negative!.fillBox.x).toBeCloseTo(center, 1);
  expect(missing!.fillBox.width).toBe(0);
  expect(missing!.zeroContent).toBe("none");
});
