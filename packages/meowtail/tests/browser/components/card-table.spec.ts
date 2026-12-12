import { expect, test } from "@playwright/test";

test("the card owns the table edges while the first and last values follow its reading inset", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=block-dashboard-01&view=1&theme=standard");
  const table = page.getByRole("table", { name: "Recent orders" });
  const edges = () =>
    table.evaluate((node) => {
      const card = node.closest('[data-slot="card"]')!;
      const frame = card.getBoundingClientRect();
      const title = card.querySelector('[data-slot="card-title"]')!.getBoundingClientRect();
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
  await notes.press("Space");
  await page.getByRole("radio", { name: "Contained" }).check();
  await expect(scroll).not.toHaveCSS("border-inline-start-width", "0px");
  await page.getByRole("radio", { name: "Flush" }).check();
  await expect(scroll).toHaveCSS("border-inline-start-width", "0px");
  await notes.focus();
  await page.setViewportSize({ width: 375, height: 700 });
  await expect(notes).toBeFocused();
  await expect(notes).toBeChecked();
  await expect(heading).toHaveAttribute("aria-sort", "ascending");
  await expect(table.getByRole("checkbox", { name: "Select secrets.env" })).toBeDisabled();
  expect(await scroll.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});

test("the shared frame stops at a wrapper, embedded card or cell", async ({ page }) => {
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
    if (name === "Nested surface" || name === "Inspections") expect(border).toBe(0);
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
