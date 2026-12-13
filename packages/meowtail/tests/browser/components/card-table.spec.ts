import { expect, test } from "@playwright/test";

test("the card owns the table edges while the first and last values follow its reading inset", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=block-dashboard-02&view=1&theme=standard");
  const table = page.getByRole("table", { name: "Plugin instances" });
  const edges = () =>
    table.evaluate((node) => {
      const card = node.closest('[data-slot="card"]')!;
      const frame = card.getBoundingClientRect();
      const title = card.querySelector('[data-slot="card-header"]')!.getBoundingClientRect();
      const box = node.parentElement!.getBoundingClientRect();
      const cells = node.querySelector("tbody tr")!.children;
      const first = cells[0]!;
      const last = cells[cells.length - 1]!;
      return {
        start: box.left - frame.left - card.clientLeft,
        end: frame.right - box.right - card.clientLeft,
        text:
          first.getBoundingClientRect().left +
          parseFloat(getComputedStyle(first).paddingInlineStart) -
          title.left,
        total:
          last.getBoundingClientRect().right -
          parseFloat(getComputedStyle(last).paddingInlineEnd) -
          title.right,
      };
    });
  await expect(table).toBeVisible();
  expect(await edges()).toEqual({ start: 0, end: 0, text: 0, total: 0 });
  await page.setViewportSize({ width: 375, height: 800 });
  const narrow = await edges();
  expect(narrow.text).toBe(0);
  expect(narrow.total).toBeGreaterThan(0);
  await table.evaluate((node) => {
    node.parentElement!.scrollLeft = node.scrollWidth;
  });
  expect((await edges()).total).toBeCloseTo(0, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("the order summary keeps card gutters and stacks in place when the table stops fitting", async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 820 });
  await page.goto("/canvas.html?story=block-dashboard-01&view=1&theme=standard");
  const table = page.getByRole("table", { name: "Recent orders" });
  const card = page.locator('[data-slot="card"]').filter({ hasText: "Recent orders" });
  await card.scrollIntoViewIfNeeded();
  const title = (await card.getByRole("heading", { name: "Recent orders" }).boundingBox())!;
  const surface = (await card.locator('[data-slot="table-scroller"]').boundingBox())!;
  expect(surface.x).toBeCloseTo(title.x);
  expect(surface.width).toBeCloseTo(title.width);
  expect(surface.x).toBeGreaterThan((await card.boundingBox())!.x);
  const customer = table.getByRole("columnheader", { name: "Customer" });
  const width = (await customer.boundingBox())!.width;
  const grip = (await customer.getByRole("separator").boundingBox())!;
  await page.mouse.move(grip.x + 4, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip.x + 28, grip.y + 8);
  await page.mouse.up();
  expect((await customer.boundingBox())!.width).toBeCloseTo(width + 24, 0);
  await page.setViewportSize({ width: 375, height: 800 });
  // The same table reflows into stacked rows; the wide layout returns afterwards.
  await expect(card.locator('[data-slot="table"][data-narrow="true"]')).toHaveCount(1);
  await expect(table).toBeVisible();
  await expect(table.locator("tbody tr")).toHaveCount(5);
  const row = table.locator("tbody tr").filter({ hasText: "Tomas Lindqvist" });
  for (const value of ["#5127", "Shipping", "$62.50"])
    await expect(row.getByText(value)).toBeVisible();
  expect(
    await row
      .locator("td")
      .nth(1)
      .evaluate((el) => getComputedStyle(el, "::before").content),
  ).toBe('"Customer"');
  const scroller = card.locator('[data-slot="table-scroller"]');
  expect(await scroller.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
    (await scroller.boundingBox())!.width,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.setViewportSize({ width: 960, height: 820 });
  await expect(card.locator('[data-slot="table"][data-narrow="true"]')).toHaveCount(0);
  expect((await customer.boundingBox())!.width).toBeCloseTo(width + 24, 0);
});

test("changing the table frame keeps selection, sort and keyboard targets", async ({ page }) => {
  await page.goto("/canvas.html?story=table-card&embedded=1&theme=iris");
  const table = page.getByRole("table", { name: "Files for handoff" });
  const scroll = page.locator('[data-slot="table-scroller"]');
  const notes = table.getByRole("checkbox", { name: "Select notes.txt" });
  const heading = table.getByRole("columnheader", { name: "Name" });
  const title = page.getByRole("heading", { name: "Workspace files" });
  await expect(scroll).toHaveCSS("border-inline-start-width", "0px");
  await expect(scroll).toHaveCSS("box-shadow", "none");
  await expect(heading).toHaveCSS("position", "sticky");
  const start = (await title.boundingBox())!.x;
  expect((await scroll.boundingBox())!.x).toBeCloseTo(start);
  expect((await notes.boundingBox())!.x).toBeGreaterThan(start);
  const first = table.getByRole("columnheader").first();
  expect(
    await first.evaluate((el) => parseFloat(getComputedStyle(el).borderEndStartRadius)),
  ).toBeGreaterThan(0);
  await notes.press("Space");
  const selected = table.locator('tbody tr[data-selected="true"]');
  await expect(selected).toHaveCount(2);
  const top = (await selected.first().boundingBox())!;
  expect((await selected.last().boundingBox())!.y).toBeGreaterThan(top.y + top.height);
  await page.getByRole("radio", { name: "Flush" }).check();
  await expect(first).toHaveCSS("border-end-start-radius", "0px");
  expect(
    (await page.getByText("Choose files to include in the handoff.").boundingBox())!.x,
  ).toBeCloseTo(start);
  expect((await notes.boundingBox())!.x).toBeCloseTo(start);
  expect(
    (await table.getByRole("checkbox", { name: "Select all rows" }).boundingBox())!.x,
  ).toBeCloseTo(start);
  expect(
    (await table.getByRole("columnheader").first().boundingBox())!.width,
  ).toBeGreaterThanOrEqual(44);
  await heading.getByRole("button").press("Enter");
  await page.getByRole("radio", { name: "Contained" }).check();
  await expect(scroll).not.toHaveCSS("border-inline-start-width", "0px");
  await page.getByRole("radio", { name: "Inset" }).check();
  await expect(scroll).toHaveCSS("border-inline-start-width", "0px");
  await notes.focus();
  await page.setViewportSize({ width: 375, height: 700 });
  await expect(notes).toBeFocused();
  await expect(notes).toBeChecked();
  await expect(heading).toHaveAttribute("aria-sort", "ascending");
  await expect(table.getByRole("checkbox", { name: "Select secrets.env" })).toBeDisabled();
  expect(await scroll.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});

test("the shared frame crosses Stack but stops at an embedded card or cell", async ({ page }) => {
  await page.goto("/canvas.html?story=card-table-boundaries&embedded=1");
  const table = (name: string) => page.getByRole("table", { name, exact: true });
  for (const name of [
    "Default",
    "Wrapped",
    "Automatic embedding",
    "Explicit embedding",
    "Inside a cell",
    "Nested surface",
    "Inspections",
  ]) {
    const border = await table(name).evaluate((el) =>
      parseFloat(getComputedStyle(el.parentElement!).borderInlineStartWidth),
    );
    if (name === "Wrapped" || name === "Nested surface" || name === "Inspections")
      expect(border).toBe(0);
    else expect(border).toBeGreaterThan(0);
  }
  const cell = table("Inside a cell").getByRole("cell");
  await expect(cell).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(cell).toHaveCSS("border-top-width", "0px");
  await expect(page.locator('[data-slot="code-block"]')).not.toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  for (const text of ["None", "Service offline"]) {
    const fallback = page.getByText(text, { exact: true }).last();
    expect(
      await fallback.evaluate((el) => {
        const card = el.closest('[data-slot="card"]')!;
        return (
          card.querySelector('[data-slot="card-content"]')!.getBoundingClientRect().left -
          card.querySelector('[data-slot="card-title"]')!.getBoundingClientRect().left
        );
      }),
    ).toBeCloseTo(0);
  }
});
