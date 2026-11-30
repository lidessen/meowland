import { expect, test } from "@playwright/test";

for (const mode of ["cancel", "confirm", "risk"] as const) {
  test(`${mode} returns the signal value at activation`, async ({ page }) => {
    await page.goto("/canvas.html?story=alert-result-signal");
    await page.getByRole("button", { name: mode === "risk" ? "Open risk" : "Open alert" }).click();
    const dialog = page.getByRole("alertdialog", { name: mode === "risk" ? "Risk" : "Alert" });
    await dialog.getByRole("button", { name: "Update result" }).click();
    await dialog
      .getByRole("button", {
        name:
          mode === "risk" ? "Confirm risk" : mode === "cancel" ? "Cancel result" : "Confirm result",
      })
      .click();
    await expect(page.getByLabel("Result")).toHaveText("updated");
  });
}
