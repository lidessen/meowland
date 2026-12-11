import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/canvas.html?story=todo");
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
});

test("validates, adds, edits, and cancels tasks using the keyboard", async ({ page }) => {
  const addTitle = page.getByRole("textbox", { name: "New task title" });
  const status = page.getByRole("status");
  await expect(page.getByText("No tasks yet")).toBeVisible();
  await addTitle.fill("   ");
  await addTitle.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("Enter a task title.");
  await expect(addTitle).toBeFocused();

  await addTitle.fill("Review notes");
  await addTitle.press("Enter");
  await expect(status).toHaveText("Added “Review notes”.");
  await expect(addTitle).toBeFocused();
  await expect(addTitle).toHaveValue("");
  await expect(page.getByText("No tasks yet")).toBeHidden();

  const original = page.getByRole("button", { name: "Edit Review notes" });
  const rowCheckbox = await page.getByRole("checkbox", { name: "Review notes" }).elementHandle();
  await original.press("Enter");
  const editTitle = page.getByRole("textbox", { name: "Task title", exact: true });
  await expect(editTitle).toBeFocused();
  await editTitle.fill("   ");
  await page.getByRole("button", { name: "Save task" }).press("Enter");
  await expect(page.getByRole("alert")).toHaveText("Enter a task title.");
  await expect(editTitle).toBeFocused();
  await editTitle.fill("Review meeting notes");
  await page.getByRole("textbox", { name: "Task notes" }).fill("Send comments by Friday.");
  await page.getByRole("button", { name: "Save task" }).press("Enter");
  const edited = page.getByRole("button", { name: "Edit Review meeting notes" });
  await expect(edited).toBeFocused();
  await expect(status).toHaveText("Saved “Review meeting notes”.");
  await expect(page.getByText("Send comments by Friday.")).toBeVisible();
  expect(await rowCheckbox?.evaluate((element) => element.isConnected)).toBe(true);

  await edited.press("Enter");
  await expect(editTitle).toHaveValue("Review meeting notes");
  const notes = page.getByRole("textbox", { name: "Task notes" });
  await expect(notes).toHaveValue("Send comments by Friday.");
  await editTitle.fill("Discard this");
  await page.getByRole("button", { name: "Cancel", exact: true }).press("Enter");
  await expect(edited).toBeFocused();
  await expect(page.getByRole("checkbox", { name: "Review meeting notes" })).toBeVisible();
});

test("filters tasks and transfers focus when a row leaves the list", async ({ page }) => {
  const addTitle = page.getByRole("textbox", { name: "New task title" });
  for (const title of ["First task", "Second task"]) {
    await addTitle.fill(title);
    await addTitle.press("Enter");
    await expect(page.getByRole("checkbox", { name: title })).toBeVisible();
  }

  const filter = page.getByRole("combobox", { name: "Show tasks" });
  await addTitle.press("Tab");
  await page.keyboard.press("Tab");
  await expect(filter).toBeFocused();
  await filter.press("c");
  await expect(filter).toHaveValue("completed");
  await expect(filter).toBeFocused();
  await expect(page.getByText("No tasks match this filter")).toBeVisible();
  await expect(page.getByText("No tasks yet")).toBeHidden();

  await filter.selectOption("pending");
  await expect(filter).toHaveValue("pending");
  await page.getByRole("checkbox", { name: "First task" }).press("Space");
  await expect(page.getByRole("checkbox", { name: "First task" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit Second task" })).toBeFocused();

  await filter.selectOption("completed");
  const first = page.getByRole("checkbox", { name: "First task" });
  await expect(first).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Second task" })).toHaveCount(0);
  await first.press("Space");
  await expect(page.getByText("No tasks match this filter")).toBeVisible();
  await expect(filter).toBeFocused();

  await filter.selectOption("all");
  await expect(first).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Second task" })).toBeVisible();
});

test("asks before deletion and restores focus to the opener, next row, or filter", async ({
  page,
}) => {
  const addTitle = page.getByRole("textbox", { name: "New task title" });
  for (const title of ["First task", "Second task"]) {
    await addTitle.fill(title);
    await addTitle.press("Enter");
    await expect(page.getByRole("checkbox", { name: title })).toBeVisible();
  }
  const trigger = page.getByRole("button", { name: "Delete First task" });
  const dialog = page.getByRole("alertdialog", { name: "Delete task?" });
  const cancel = dialog.getByRole("button", { name: "Cancel" });
  const confirm = dialog.getByRole("button", { name: "Delete task" });
  await trigger.press("Enter");
  await expect(dialog).toHaveAccessibleDescription("“First task” will be removed from the list.");
  await expect(cancel).toBeFocused();
  await cancel.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.press("Enter");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await confirm.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(trigger).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit Second task" })).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("Deleted “First task”.");

  await page.getByRole("button", { name: "Delete Second task" }).press("Enter");
  await confirm.press("Enter");
  await expect(page.getByText("No tasks yet")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Show tasks" })).toBeFocused();
});
