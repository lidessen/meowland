import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/canvas.html?story=report-cost-drivers");
});

test("changing the baseline keeps weekly spend and updates the featured driver", async ({
  page,
}) => {
  const total = page.getByText("$9,516", { exact: true });
  const inspect = page.getByRole("button", { name: "Inspect usage", exact: true });
  const table = page.getByRole("table", { name: "Service cost drivers" });
  const compute = table.getByRole("row", { name: /Compute Engine/ });

  await expect(total).toBeVisible();
  await expect(compute.getByText("+$1,340", { exact: true })).toBeVisible();
  await expect(page.getByText("+$1,340", { exact: true })).toHaveCount(2);

  await page.getByRole("switch", { name: "Higher compute baseline" }).press("Space");

  await expect(total).toBeVisible();
  await expect(compute.getByText("+$20", { exact: true })).toBeVisible();
  await expect(page.getByText("+$64", { exact: true })).toHaveCount(2);
  await inspect.click();
  await expect(page.getByRole("heading", { name: "Analytics Warehouse" })).toBeVisible();
});

test("keyboard drill-down moves focus to Back and restores it to Inspect usage", async ({
  page,
}) => {
  const inspect = page.getByRole("button", { name: "Inspect usage", exact: true });
  const back = page.getByRole("button", { name: "Back to overview" });

  await inspect.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Compute Engine" })).toBeVisible();
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(inspect).toBeFocused();
});

test("switching weeks preserves single delta signs and shows missing baselines", async ({
  page,
}) => {
  const table = page.getByRole("table", { name: "Service cost drivers" });

  await expect(table.getByText("−$8", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Week" }).selectOption("oct-19");

  await expect(table.getByText("+$2,260", { exact: true })).toBeVisible();
  const audit = table.getByRole("row", { name: /Managed Audit Event Retention/ });
  await expect(audit.getByRole("cell", { name: "No baseline", exact: true })).toBeVisible();
  await expect(audit.getByRole("group").getByText("No baseline", { exact: true })).toBeVisible();
});
