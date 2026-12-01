import { expect, test } from "@playwright/test";
import { h } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { RadioGroup, RadioGroupItem } from "../../../src/components/radio-group";

test("static read-only radios submit the selected value by native HTML rules", async ({ page }) => {
  const group = (name: string, value: string | null) =>
    h(
      RadioGroup,
      { name, value, readOnly: true, required: true, "aria-label": name },
      h(RadioGroupItem, { value: "draft" }, "Draft"),
      h(RadioGroupItem, { value: "review" }, "Review"),
    );
  await page.setContent(
    renderToHtml(
      h(
        "form",
        {},
        group("delivery", "draft"),
        group("unset", null),
        h("fieldset", { disabled: true }, group("excluded", "review")),
      ),
    ),
  );
  const state = await page.locator("form").evaluate((form: HTMLFormElement) => ({
    entries: [...new FormData(form).entries()],
    valid: form.checkValidity(),
  }));
  expect(state).toEqual({ entries: [["delivery", "draft"]], valid: true });
});

test("radio group preserves native naming, keyboard origin and cancellation", async ({ page }) => {
  await page.goto("/canvas.html?story=radio-group-controls");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const group = page.getByRole("radiogroup", { name: "Delivery target" });
  const draft = group.getByRole("radio", { name: "Draft" });
  const review = group.getByRole("radio", { name: "Review" });
  const blocked = group.getByRole("radio", { name: "Blocked" });
  await expect(draft).toBeChecked();
  await expect(review).toHaveAccessibleDescription("Send for review");
  await draft.focus();
  await page.keyboard.press("ArrowRight");
  await expect(review).toBeChecked();
  await expect(page.getByTestId("change")).toHaveText("review:arrow-key:keyboard");
  await page.keyboard.press("ArrowRight");
  await expect(review).toBeChecked();
  await expect(review).toBeFocused();
  await expect(page.getByTestId("change")).toHaveText("blocked:arrow-key:keyboard");
  await draft.focus();
  await page.keyboard.press("Space");
  await expect(draft).toBeChecked();
  await expect(page.getByTestId("change")).toHaveText("draft:item-press:keyboard");
  await blocked.click();
  await expect(draft).toBeChecked();
  await expect(page.getByTestId("change")).toHaveText("blocked:item-press:mouse");
  await expect(group.getByRole("radio", { name: "Disabled" })).toBeDisabled();
});

test("read-only radio choices retain focus, submit, and suspend required validation", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=radio-group-controls");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const group = page.getByRole("radiogroup", { name: "Delivery target" });
  const draft = group.getByRole("radio", { name: "Draft" });
  const review = group.getByRole("radio", { name: "Review" });
  const lock = page.getByRole("button", { name: "Toggle read-only delivery" });
  const formState = () =>
    page.locator("form").evaluate((form: HTMLFormElement) => ({
      value: new FormData(form).get("delivery"),
      valid: form.checkValidity(),
    }));

  await lock.click();
  await expect(group).toHaveAttribute("data-readonly", "");
  await expect(group).toHaveAttribute("aria-readonly", "true");
  await review.click();
  await group.getByText("Blocked", { exact: true }).click();
  await review.focus();
  for (const key of ["Space", "ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"]) {
    await page.keyboard.press(key);
    await expect(review).toBeFocused();
    await expect(draft).toBeChecked();
  }
  await expect(page.getByTestId("change")).toHaveText("No change");
  expect(await formState()).toEqual({ value: "draft", valid: true });

  await page.getByRole("button", { name: "Clear delivery from host" }).click();
  await expect(draft).not.toBeChecked();
  expect(await formState()).toEqual({ value: null, valid: true });
  await lock.click();
  await expect(group).not.toHaveAttribute("aria-readonly");
  expect(await formState()).toEqual({ value: null, valid: false });
  await review.check();
  await expect(review).toBeChecked();
  expect(await formState()).toEqual({ value: "review", valid: true });
});

test("uncontrolled radio group participates in form data and reset", async ({ page }) => {
  await page.goto("/canvas.html?story=choice-group");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const form = page.locator("form").last();
  const last = form.getByRole("radio", { name: "The last work" });
  const blank = form.getByRole("radio", { name: "Blank page" });
  await expect(last).toBeChecked();
  await blank.check();
  await expect(blank).toBeChecked();
  expect(
    await form.evaluate((element: HTMLFormElement) => new FormData(element).get("startup")),
  ).toBe("new");
  await form.getByRole("button", { name: "Reset selection" }).click();
  await expect(last).toBeChecked();
});
