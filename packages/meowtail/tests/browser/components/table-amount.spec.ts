import { expect, test, type Locator } from "@playwright/test";

async function lineCount(locator: Locator, needle?: string): Promise<number> {
  return locator.evaluate((element, text) => {
    const range = document.createRange();
    if (text === undefined) {
      range.selectNodeContents(element);
    } else {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const content = node.textContent ?? "";
        const start = content.indexOf(text);
        if (start < 0) continue;
        range.setStart(node, start);
        range.setEnd(node, start + text.length);
        break;
      }
    }
    return new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top))).size;
  }, needle);
}

async function withinCell(locator: Locator, text: string): Promise<boolean> {
  return locator.evaluate((element, needle) => {
    const cell = element.getBoundingClientRect();
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const content = node.textContent ?? "";
      const start = content.indexOf(needle);
      if (start < 0) continue;
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + needle.length);
      const figure = range.getBoundingClientRect();
      return figure.left >= cell.left && figure.right <= cell.right;
    }
    return false;
  }, text);
}

test("amount columns keep figures whole, wrap text and scroll inside the table", async ({
  page,
}) => {
  await page.setViewportSize({ width: 720, height: 900 });
  await page.goto("/canvas.html?story=table-amount&embedded=1");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");

  const fit = page.getByRole("table", { name: "Amount fit" });
  const compute = fit.locator("tbody tr").filter({ hasText: "Compute Engine" });
  const amount = compute.locator('td[data-align="end"]');
  expect(await lineCount(amount, "8,928.00")).toBe(1);
  expect(await withinCell(amount, "8,928.00")).toBe(true);
  expect(await amount.evaluate((cell) => cell.getBoundingClientRect().width)).toBeGreaterThan(82);
  const note = compute.locator("td").last();
  expect(await lineCount(note)).toBeGreaterThan(1);
  await expect(note).toHaveCSS("white-space", "normal");
  await expect(amount).toHaveCSS("white-space", "normal");
  await expect(amount).toHaveCSS("overflow-wrap", "normal");

  const storage = fit.locator("tbody tr").filter({ hasText: "Object Storage" });
  const unitAmount = storage.locator('td[data-align="end"]');
  expect(await lineCount(unitAmount, "8,928.00")).toBe(1);
  expect(await withinCell(unitAmount, "8,928.00")).toBe(true);
  await expect(unitAmount).toContainText("GB");

  const overflow = page.getByRole("table", { name: "Amount overflow" });
  const scroller = overflow.locator("xpath=parent::*");
  expect(await scroller.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
    true,
  );
  const ledger = overflow.locator("tbody tr").filter({ hasText: "Settlement" });
  const ledgerAmount = ledger.locator('td[data-align="end"]');
  expect(await lineCount(ledgerAmount, "123,456,789,012,345,678.90")).toBe(1);
  expect(await withinCell(ledgerAmount, "123,456,789,012,345,678.90")).toBe(true);
  const ledgerNote = ledger.locator("td").last();
  expect(await lineCount(ledgerNote)).toBeGreaterThan(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(720);
});
