import { expect, test, type Page } from "@playwright/test";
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

async function recordFormEvents(page: Page, testId: string) {
  await page.getByTestId(testId).evaluate((form: HTMLFormElement) => {
    const record: { events: string[]; submits: number } = { events: [], submits: 0 };
    (form as HTMLFormElement & { __eventLog?: typeof record }).__eventLog = record;
    for (const type of ["input", "change"] as const) {
      form.addEventListener(type, (event) => {
        const target = event.target as HTMLInputElement;
        record.events.push(
          `${type}:${target.value}:checked=${target.checked}:active=${document.activeElement === target}`,
        );
      });
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      record.submits += 1;
    });
  });
}

async function readFormEvents(page: Page, testId: string) {
  return page.getByTestId(testId).evaluate((form: HTMLFormElement) => {
    const record = (
      form as HTMLFormElement & { __eventLog?: { events: string[]; submits: number } }
    ).__eventLog!;
    return { events: [...record.events], submits: record.submits };
  });
}

test("arrow navigation fires native input and change once per accepted change and resets without submit", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=radio-group-native-events");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await recordFormEvents(page, "uncontrolled-form");
  const group = page.getByRole("radiogroup", { name: "Uncontrolled group" });
  const one = group.getByRole("radio", { name: "One" });
  const two = group.getByRole("radio", { name: "Two" });
  await one.focus();
  await page.keyboard.press("ArrowRight");
  await expect(two).toBeFocused();
  await expect(two).toBeChecked();
  expect(await readFormEvents(page, "uncontrolled-form")).toEqual({
    events: ["input:two:checked=true:active=true", "change:two:checked=true:active=true"],
    submits: 0,
  });
  await expect(page.getByTestId("uncontrolled-log")).toHaveText("two:arrow-key:keyboard:keydown");
  expect(
    await page
      .getByTestId("uncontrolled-form")
      .evaluate((form: HTMLFormElement) => new FormData(form).get("uncontrolled")),
  ).toBe("two");
  await page.getByRole("button", { name: "Reset uncontrolled" }).click();
  await expect(one).toBeChecked();
  await expect(two).not.toBeChecked();
});

test("controlled rejection, silent rejection, read-only and disabled fire no native events on arrow keys", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=radio-group-native-events");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await recordFormEvents(page, "controlled-form");
  const controlled = page.getByRole("radiogroup", { name: "Controlled group" });
  const draft = controlled.getByRole("radio", { name: "Draft" });
  const review = controlled.getByRole("radio", { name: "Review" });
  await draft.focus();
  await page.keyboard.press("ArrowRight");
  await expect(review).toBeFocused();
  await expect(review).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(review).toBeFocused();
  await expect(review).toBeChecked();
  expect(await readFormEvents(page, "controlled-form")).toEqual({
    events: ["input:review:checked=true:active=true", "change:review:checked=true:active=true"],
    submits: 0,
  });
  await expect(page.getByTestId("controlled-log")).toHaveText(
    "review:arrow-key:keyboard:keydown,blocked:arrow-key:keyboard:keydown",
  );

  await page.getByRole("button", { name: "Toggle controlled read-only" }).click();
  await review.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(review).toBeFocused();
  await expect(review).toBeChecked();
  expect(await readFormEvents(page, "controlled-form")).toEqual({
    events: ["input:review:checked=true:active=true", "change:review:checked=true:active=true"],
    submits: 0,
  });

  await recordFormEvents(page, "silent-form");
  const silent = page.getByRole("radiogroup", { name: "Silent reject group" });
  const alpha = silent.getByRole("radio", { name: "Alpha" });
  const beta = silent.getByRole("radio", { name: "Beta" });
  await alpha.focus();
  await page.keyboard.press("ArrowRight");
  await expect(alpha).toBeFocused();
  await expect(alpha).toBeChecked();
  await expect(beta).not.toBeChecked();
  expect(await readFormEvents(page, "silent-form")).toEqual({ events: [], submits: 0 });
  await expect(page.getByTestId("silent-log")).toHaveText("beta:arrow-key:keyboard:keydown");

  await recordFormEvents(page, "disabled-form");
  const disabled = page.getByRole("radiogroup", { name: "Disabled group" });
  const first = disabled.getByRole("radio", { name: "First" });
  await expect(first).toBeDisabled();
  await first.dispatchEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true });
  await expect(first).toBeChecked();
  expect(await readFormEvents(page, "disabled-form")).toEqual({ events: [], submits: 0 });
});

test("segmented control shares native keyboard event semantics and form reset", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=radio-group-native-events");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  await recordFormEvents(page, "segmented-controlled-form");
  const group = page.getByRole("radiogroup", { name: "Controlled view" });
  const list = group.getByRole("radio", { name: "List" });
  const grid = group.getByRole("radio", { name: "Grid" });
  await list.focus();
  await page.keyboard.press("ArrowRight");
  await expect(grid).toBeFocused();
  await expect(grid).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(grid).toBeFocused();
  await expect(grid).toBeChecked();
  expect(await readFormEvents(page, "segmented-controlled-form")).toEqual({
    events: ["input:grid:checked=true:active=true", "change:grid:checked=true:active=true"],
    submits: 0,
  });
  await expect(page.getByTestId("segmented-log")).toHaveText(
    "grid:arrow-key:keyboard:keydown,blocked:arrow-key:keyboard:keydown",
  );
  await page.getByRole("button", { name: "Toggle segmented read-only" }).click();
  await grid.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(grid).toBeFocused();
  await expect(grid).toBeChecked();
  expect(await readFormEvents(page, "segmented-controlled-form")).toEqual({
    events: ["input:grid:checked=true:active=true", "change:grid:checked=true:active=true"],
    submits: 0,
  });

  await recordFormEvents(page, "segmented-uncontrolled-form");
  const range = page.getByRole("radiogroup", { name: "Range" });
  const day = range.getByRole("radio", { name: "Day" });
  const week = range.getByRole("radio", { name: "Week" });
  await day.focus();
  await page.keyboard.press("ArrowRight");
  await expect(week).toBeFocused();
  await expect(week).toBeChecked();
  expect(await readFormEvents(page, "segmented-uncontrolled-form")).toEqual({
    events: ["input:week:checked=true:active=true", "change:week:checked=true:active=true"],
    submits: 0,
  });
  await page.getByRole("button", { name: "Reset range" }).click();
  await expect(day).toBeChecked();
  await expect(week).not.toBeChecked();
});

test("custom non-label radio item forwards label and description clicks once with focus", async ({
  page,
}) => {
  await page.goto("/canvas.html?story=radio-group-controls");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
  const form = page.locator("form").first();
  await form.evaluate((element: HTMLFormElement) => {
    const record: { events: string[] } = { events: [] };
    (element as HTMLFormElement & { __eventLog?: typeof record }).__eventLog = record;
    for (const type of ["input", "change"] as const) {
      element.addEventListener(type, (event) => {
        const target = event.target as HTMLInputElement;
        record.events.push(
          `${type}:${target.value}:checked=${target.checked}:active=${document.activeElement === target}`,
        );
      });
    }
  });
  const readLog = () =>
    form.evaluate(
      (element: HTMLFormElement) =>
        (element as HTMLFormElement & { __eventLog?: { events: string[] } }).__eventLog!.events,
    );
  const clearLog = () =>
    form.evaluate((element: HTMLFormElement) => {
      (element as HTMLFormElement & { __eventLog?: { events: string[] } }).__eventLog!.events = [];
    });

  const group = page.getByRole("radiogroup", { name: "Delivery target" });
  const draft = group.getByRole("radio", { name: "Draft" });
  const review = group.getByRole("radio", { name: "Review" });

  // Clicking the label text inside the custom div wrapper selects and focuses once.
  await group.getByText("Review", { exact: true }).click();
  await expect(review).toBeChecked();
  await expect(review).toBeFocused();
  await expect(page.getByTestId("change")).toHaveText("review:item-press:mouse");
  expect(await readLog()).toEqual([
    "input:review:checked=true:active=true",
    "change:review:checked=true:active=true",
  ]);

  // Clicking an already-checked custom item keeps focus without extra change events.
  await clearLog();
  await group.getByText("Review", { exact: true }).click();
  await expect(review).toBeChecked();
  await expect(review).toBeFocused();
  expect(await readLog()).toEqual([]);

  // Clicking the description text inside the custom div wrapper selects and focuses once.
  await group.getByText("Draft", { exact: true }).click();
  await expect(draft).toBeChecked();
  await clearLog();
  await group.getByText("Send for review", { exact: true }).click();
  await expect(review).toBeChecked();
  await expect(review).toBeFocused();
  await expect(page.getByTestId("change")).toHaveText("review:item-press:mouse");
  expect(await readLog()).toEqual([
    "input:review:checked=true:active=true",
    "change:review:checked=true:active=true",
  ]);

  // Independent interactive descendants inside the custom wrapper do not change selection.
  await group.getByText("Draft", { exact: true }).click();
  await expect(draft).toBeChecked();
  await clearLog();
  await group.getByText("Send for review", { exact: true }).evaluate((description) => {
    const link = document.createElement("a");
    link.href = "#docs";
    link.textContent = "Docs";
    link.addEventListener("click", (event) => event.preventDefault());
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Details";
    description.append(" ", link, " ", button);
  });
  await group.getByRole("link", { name: "Docs" }).click();
  await group.getByRole("button", { name: "Details" }).click();
  await expect(draft).toBeChecked();
  await expect(review).not.toBeChecked();
  expect(await readLog()).toEqual([]);

  // Read-only custom wrapper retains focus without changing selection or firing events.
  await page.getByRole("button", { name: "Toggle read-only delivery" }).click();
  await clearLog();
  await group.getByText("Review", { exact: true }).click();
  await expect(draft).toBeChecked();
  await expect(review).not.toBeChecked();
  await expect(review).toBeFocused();
  expect(await readLog()).toEqual([]);

  // Enclosing disabled fieldset prevents the custom wrapper from focusing or activating.
  await page.getByRole("button", { name: "Toggle read-only delivery" }).click();
  await draft.focus();
  await form.evaluate((element: HTMLFormElement) => {
    const wrapper = document.createElement("fieldset");
    wrapper.disabled = true;
    const target = element.querySelector('[role="radiogroup"]')!;
    target.before(wrapper);
    wrapper.append(target);
  });
  await clearLog();
  await expect(review).toBeDisabled();
  await group.getByText("Review", { exact: true }).click({ force: true });
  await expect(draft).toBeChecked();
  await expect(review).not.toBeChecked();
  await expect(review).not.toBeFocused();
  expect(await readLog()).toEqual([]);
});
