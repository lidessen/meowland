import { expect, test } from "@playwright/test";
import { resolve } from "node:path";
import { h } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { NativeSelect, NativeSelectOption } from "../../../src/components/native-select";

const bundle = Bun.build({
  entrypoints: [resolve(import.meta.dir, "native-select.fixture.tsx")],
  target: "browser",
});

test("static NativeSelect submits the authored selections before scripts", async ({ page }) => {
  const option = (value: string) => h(NativeSelectOption, { value }, value || "Empty value");
  await page.setContent(
    renderToHtml(
      h(
        "form",
        { id: "static-choices" },
        h(
          NativeSelect,
          { name: "controlled", value: "review" },
          h("optgroup", { label: "Available" }, option("draft"), option("review")),
        ),
        h(NativeSelect, { name: "missing", value: null, required: true }, option("draft")),
        h(
          NativeSelect,
          { name: "empty", defaultValue: "", required: true },
          option("draft"),
          option(""),
        ),
        h(
          NativeSelect,
          { name: "multiple", multiple: true, defaultValue: ["third", "first"] },
          option("first"),
          option("second"),
          option("third"),
        ),
      ),
    ),
  );
  const data = await page.locator("form").evaluate((form: HTMLFormElement) => {
    const fields = new FormData(form);
    return {
      entries: [...fields.entries()],
      missing: form.querySelector<HTMLSelectElement>('[name="missing"]')!.validity.valueMissing,
      empty: form.querySelector<HTMLSelectElement>('[name="empty"]')!.validity.valueMissing,
    };
  });
  expect(data).toEqual({
    entries: [
      ["controlled", "review"],
      ["empty", ""],
      ["multiple", "first"],
      ["multiple", "third"],
    ],
    missing: true,
    empty: false,
  });
});

test("mounted NativeSelect restores controlled choices and handles veto, agent writes and reset", async ({
  page,
}) => {
  const compiled = await bundle;
  expect(compiled.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await compiled.outputs[0]!.text() });
  const controlled = page.getByRole("combobox", { name: "Controlled choice" });
  const multiple = page.getByRole("listbox", { name: "Multiple choices" });
  const form = page.locator("#choices");
  const data = () => form.evaluate((node: HTMLFormElement) => [...new FormData(node).entries()]);
  await expect(controlled).toHaveAttribute("data-required", "");
  await expect(controlled.locator("option:checked")).toHaveAttribute("disabled", "");
  expect(await data()).toEqual([["multiple", "second"]]);
  await page.getByRole("button", { name: "Load options" }).click();
  await expect(controlled).toHaveValue("review");
  await page.getByRole("button", { name: "Replace options" }).click();
  await expect(controlled).toHaveValue("review");
  await page.getByRole("button", { name: "Remove options" }).click();
  await expect(controlled.locator("option:checked")).toHaveAttribute("disabled", "");
  await page.getByRole("button", { name: "Load options" }).click();
  await expect(controlled).toHaveValue("review");
  await controlled.selectOption("refused");
  await expect(controlled).toHaveValue("review");
  await page.getByRole("button", { name: "Try disabled choice" }).click();
  await expect(page.getByLabel("Controller attempt")).toHaveText("false");
  await controlled.selectOption({ label: "Empty value" });
  await expect(controlled.locator("option:checked")).toHaveText("Empty value");
  expect(await data()).toEqual([
    ["choice", ""],
    ["multiple", "second"],
  ]);
  await page.getByRole("button", { name: "Clear controlled choice" }).click();
  await expect(controlled.locator("option:checked")).toHaveAttribute("disabled", "");
  await page.getByRole("button", { name: "Set through bridge" }).click();
  await expect(controlled).toHaveValue("review");
  await expect(page.getByLabel("Change details")).toHaveText("imperative:agent");
  await page.getByRole("button", { name: "Select multiple imperatively" }).click();
  await expect(multiple).toHaveValues(["first", "third"]);
  expect(await data()).toEqual([
    ["choice", "review"],
    ["multiple", "first"],
    ["multiple", "third"],
  ]);
  await controlled.selectOption("draft");
  await page.getByRole("button", { name: "Reset choices" }).click();
  await expect(controlled).toHaveValue("draft");
  await expect(multiple).toHaveValues(["second"]);
});

test("controlled NativeSelect keeps submitting its current value after its form is replaced", async ({
  page,
}) => {
  const compiled = await bundle;
  expect(compiled.success).toBe(true);
  await page.setContent('<div id="host"></div>');
  await page.addScriptTag({ content: await compiled.outputs[0]!.text() });
  const choice = page.getByRole("combobox", { name: "Controlled choice" });
  await page.getByRole("button", { name: "Load options" }).click();
  await choice.selectOption("draft");
  const form = page.locator("#choices");
  await form.evaluate((element) => element.replaceWith(element.cloneNode(false)));
  await form.evaluate((element: HTMLFormElement) => element.reset());
  await expect(choice).toHaveValue("draft");
  expect(
    await form.evaluate((element: HTMLFormElement) => new FormData(element).get("choice")),
  ).toBe("draft");
});

test("NativeSelect states recover from an empty choice and retain multi-selection across appearances", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/canvas.html?story=select-states");
  const environment = page.getByRole("combobox", { name: "Release environment", exact: true });
  const error = page.locator("#select-invalid-error");
  await expect(environment).toHaveAttribute("aria-invalid", "true");
  await environment.selectOption("local");
  await expect(environment).toHaveAttribute("aria-invalid", "false");
  await expect(environment).not.toHaveAttribute("aria-describedby", "select-invalid-error");
  await expect(error).toBeHidden();
  await environment.selectOption("");
  await expect(environment).toHaveAttribute("aria-describedby", "select-invalid-error");
  await expect(error).toBeVisible();
  const outputs = page.getByRole("listbox", { name: "Included outcomes", exact: true });
  await outputs.selectOption(["source", "design"]);
  await expect(outputs).toHaveValues(["source", "design"]);
  await expect(page.getByRole("status")).toContainText("Source code changes, Design notes");
  await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption("dark");
  await expect(outputs).toHaveValues(["source", "design"]);
  await expect(page.getByRole("combobox", { name: "Locked target", exact: true })).toBeDisabled();
});

test("shared NativeSelect keeps initial, reactive and user selection across appearances", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=fields");
  const delivery = page.getByRole("combobox", { name: "Delivery method", exact: true });
  await expect(delivery).toHaveValue("review");
  await expect(delivery).toHaveAttribute("data-slot", "native-select");
  await expect(delivery).toHaveAttribute("required", "");
  await delivery.selectOption("draft");
  await expect(delivery).toHaveValue("draft");
  await page.getByRole("button", { name: "Use recommended settings", exact: true }).click();
  await expect(delivery).toHaveValue("review");
  await delivery.selectOption("export");
  await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption("dark");
  await expect(delivery).toHaveValue("export");
  const data = await delivery.evaluate((element) =>
    new FormData((element as HTMLSelectElement).form!).get("delivery"),
  );
  expect(data).toBe("export");
  await page.getByRole("button", { name: "Restore initial values", exact: true }).click();
  await expect(delivery).toHaveValue("review");
  await page.goto("/canvas.html?story=field-errors");
  await expect(
    page.getByRole("combobox", { name: "Runtime environment", exact: true }),
  ).toBeDisabled();
  await expect(page.getByRole("combobox", { name: "Appearance", exact: true })).toHaveValue("dark");
});
