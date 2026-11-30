import { expect, test, type Page } from "@playwright/test";

async function openStory(page: Page, story: string) {
  await page.goto(`/canvas.html?story=${story}`);
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
}

async function settleLayout(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

async function setDensity(page: Page, density: "comfortable" | "compact") {
  await page.locator("html").evaluate((element, value) => {
    element.dataset.optionMeowtailDensity = value;
  }, density);
}

test("the Agent Chat preview reflows inside a wide page and sends a follow-up", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1540, height: 844 });
  await openStory(page, "console-block-chat");
  const properties = page.locator('[aria-label="Properties"]');
  const draft = page.getByRole("textbox", { name: "Message claude" });
  await expect(properties).toBeVisible();
  await draft.fill("Keep the draft while resizing.");
  await properties.evaluate((element) => {
    const pane = element.closest('[data-slot="layout-item"]');
    const root = pane?.parentElement;
    if (!root) throw new Error("Missing Agent Chat layout");
    root.style.inlineSize = "390px";
    root.style.maxInlineSize = "390px";
    root.dataset.compositionTestContainer = "";
  });
  await expect(page.locator("[data-composition-test-container]")).toHaveCSS("width", "390px");
  await expect(properties).toBeHidden();
  await expect(draft).toHaveValue("Keep the draft while resizing.");
  await expect(draft).toBeFocused();
  await page.setViewportSize({ width: 430, height: 844 });
  await expect(properties).toBeHidden();
  await expect(draft).toHaveValue("Keep the draft while resizing.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Keep the draft while resizing.", { exact: true })).toBeVisible();
  await expect(draft).toHaveValue("");
});

test("task and inbox previews fit 390px and Run Detail keeps its log in the layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 820 });
  for (const story of ["console-block-tasks", "console-block-inbox", "console-block-run"]) {
    await openStory(page, story);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, story).toBeLessThanOrEqual(1);
  }
  await expect(page.getByRole("progressbar", { name: "Steps done" })).toBeVisible();
  await expect(
    page.locator('[data-slot="terminal-block"] [data-slot="output-block-body"]'),
  ).toBeVisible();
});

for (const density of ["comfortable", "compact"] as const) {
  test(`Assistant uses its available width and keeps its draft and reading position (${density})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 844 });
    await openStory(page, "assistant-complete");
    await setDensity(page, density);

    const assistant = page.locator('[data-slot="assistant-view"]');
    const viewport = assistant.locator('[data-slot="assistant-view-viewport"]');
    const draft = assistant.getByRole("textbox", { name: "Message", exact: true });
    const activity = assistant.getByRole("button", { name: "Activity", exact: true });
    await assistant.evaluate((element: HTMLElement) => {
      element.style.inlineSize = "390px";
      element.style.maxInlineSize = "390px";
    });
    await settleLayout(page);
    await expect(assistant).toHaveCSS("width", "390px");
    await expect(draft).toBeVisible();
    await expect(activity).toBeVisible();
    await draft.fill("Keep this draft during resize");
    await viewport.evaluate((element) => {
      element.scrollTop = 220;
    });
    await expect.poll(() => viewport.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await draft.focus();

    const measure = () =>
      assistant.evaluate((element) => {
        const requirePart = (slot: string) => {
          const part = element.querySelector(`[data-slot="${slot}"]`);
          if (!part) throw new Error(`Missing Assistant part: ${slot}`);
          return part;
        };
        const header = requirePart("chat-header");
        const identity = requirePart("chat-header-identity");
        const controls = requirePart("chat-header-controls");
        const viewport = requirePart("assistant-view-viewport") as HTMLElement;
        const composer = requirePart("assistant-view-composer");
        const viewportRect = viewport.getBoundingClientRect();
        const row = [...viewport.querySelectorAll<HTMLElement>("[data-assistant-message-id]")].find(
          (item) => item.getBoundingClientRect().bottom > viewportRect.top,
        );
        const controlsRect = controls.getBoundingClientRect();
        return {
          width: element.getBoundingClientRect().width,
          overflow: element.scrollWidth - element.clientWidth,
          headerHeight: header.getBoundingClientRect().height,
          controlsOnSecondRow: controlsRect.top >= identity.getBoundingClientRect().bottom,
          viewportOverflow: getComputedStyle(viewport).overflowY,
          viewportHeight: viewport.clientHeight,
          viewportContentHeight: viewport.scrollHeight,
          viewportBottom: viewportRect.bottom,
          composerTop: composer.getBoundingClientRect().top,
          firstVisibleId: row?.dataset.assistantMessageId,
          firstVisibleOffset: row ? row.getBoundingClientRect().top - viewportRect.top : undefined,
        };
      });

    const wideScreen = await measure();
    await page.setViewportSize({ width: 430, height: 844 });
    await settleLayout(page);
    await expect
      .poll(async () => {
        const current = await measure();
        if (current.firstVisibleId !== wideScreen.firstVisibleId) return Number.POSITIVE_INFINITY;
        return Math.abs((wideScreen.firstVisibleOffset ?? 0) - (current.firstVisibleOffset ?? 0));
      })
      .toBeLessThan(2);
    const narrowScreen = await measure();

    expect(wideScreen.width).toBe(390);
    expect(narrowScreen.width).toBe(390);
    expect(wideScreen.controlsOnSecondRow).toBe(false);
    expect(wideScreen.controlsOnSecondRow).toBe(narrowScreen.controlsOnSecondRow);
    expect(Math.abs(wideScreen.headerHeight - narrowScreen.headerHeight)).toBeLessThan(1);
    for (const geometry of [wideScreen, narrowScreen]) {
      expect(geometry.overflow).toBeLessThanOrEqual(1);
      expect(["auto", "scroll"]).toContain(geometry.viewportOverflow);
      expect(geometry.viewportHeight).toBeGreaterThan(0);
      expect(geometry.viewportContentHeight).toBeGreaterThan(geometry.viewportHeight);
      expect(geometry.viewportBottom).toBeLessThanOrEqual(geometry.composerTop + 1);
    }
    expect(wideScreen.firstVisibleId).toBeDefined();
    expect(narrowScreen.firstVisibleId).toBe(wideScreen.firstVisibleId);
    expect(
      Math.abs((wideScreen.firstVisibleOffset ?? 0) - (narrowScreen.firstVisibleOffset ?? 0)),
    ).toBeLessThan(2);
    await expect(draft).toHaveValue("Keep this draft during resize");
    await expect(draft).toBeFocused();
    await expect(activity).toBeVisible();
  });

  test(`TaskWorkbench reflows at its available width inside a wide page (${density})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 430, height: 844 });
    await openStory(page, "console-block-tasks");
    await setDensity(page, density);

    const input = page.locator('input[aria-label="Search tasks"]');
    const title = page.getByRole("heading", { name: "Redesign the settings page layout" });
    const marked = await input.evaluate((search) => {
      const heading = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].find(
        (element) => element.textContent?.trim() === "Redesign the settings page layout",
      );
      if (!heading) return false;
      let container = search.parentElement;
      while (container && !container.contains(heading)) container = container.parentElement;
      if (!container) return false;
      container.dataset.compositionTestContainer = "";
      return true;
    });
    expect(marked).toBe(true);
    await page.addStyleTag({
      content:
        "[data-composition-test-container] { inline-size: 390px !important; max-inline-size: 390px !important; }",
    });
    const workbench = page.locator("[data-composition-test-container]");
    const followUp = workbench.getByPlaceholder("Send a follow-up to the agent…");
    await settleLayout(page);
    await expect(workbench).toHaveCSS("width", "390px");
    await expect(title).toBeVisible();
    await expect(followUp).toBeVisible();
    await followUp.fill("Keep this follow-up during resize");
    await followUp.focus();

    const measure = () =>
      workbench.evaluate((element) => {
        const input = element.querySelector('input[aria-label="Search tasks"]');
        const heading = [...element.querySelectorAll("h1, h2, h3, h4, h5, h6")].find(
          (item) => item.textContent?.trim() === "Redesign the settings page layout",
        );
        if (!input || !heading) throw new Error("Missing task workbench content");
        const rect = element.getBoundingClientRect();
        const title = heading.getBoundingClientRect();
        return {
          width: rect.width,
          overflow: element.scrollWidth - element.clientWidth,
          searchVisible: input.getClientRects().length > 0,
          titleWidth: title.width,
          titleInside: title.left >= rect.left - 1 && title.right <= rect.right + 1,
        };
      });

    const narrowScreen = await measure();
    await page.setViewportSize({ width: 1280, height: 844 });
    await settleLayout(page);
    const wideScreen = await measure();

    expect(narrowScreen.width).toBe(390);
    expect(wideScreen.width).toBe(390);
    expect(wideScreen.searchVisible).toBe(narrowScreen.searchVisible);
    for (const geometry of [narrowScreen, wideScreen]) {
      expect(geometry.overflow).toBeLessThanOrEqual(1);
      expect(geometry.titleWidth).toBeGreaterThan(0);
      expect(geometry.titleInside).toBe(true);
    }
    await expect(followUp).toHaveValue("Keep this follow-up during resize");
    await expect(followUp).toBeFocused();
  });
}

test("TaskWorkbench lets a reader open a record and return to the list", async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 844 });
  await openStory(page, "console-block-tasks");

  const back = page.getByRole("button", { name: "Tasks", exact: true });
  const search = page.getByRole("searchbox", { name: "Search tasks", exact: true });
  const first = page.getByRole("button", { name: /Redesign the settings page layout/ });
  const second = page.getByRole("button", { name: /Split the sidebar into a reusable component/ });
  const firstTitle = page.getByRole("heading", { name: "Redesign the settings page layout" });
  const secondTitle = page.getByRole("heading", {
    name: "Split the sidebar into a reusable component",
  });
  const followUp = page.getByPlaceholder("Send a follow-up to the agent…");
  await expect(firstTitle).toBeVisible();
  await followUp.fill("Keep this follow-up while browsing");
  await back.click();
  await expect(first).toBeVisible();
  await expect(search).toBeFocused();

  await first.click();
  await expect(firstTitle).toBeVisible();
  await expect(back).toBeFocused();
  await expect(followUp).toHaveValue("Keep this follow-up while browsing");

  await back.click();
  await expect(first).toBeFocused();
  await second.click();
  await expect(secondTitle).toBeVisible();
  await expect(firstTitle).not.toBeVisible();
});

test("TaskWorkbench keeps a focused list visible when its container narrows", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 844 });
  await openStory(page, "console-block-tasks");

  const search = page.getByRole("searchbox", { name: "Search tasks", exact: true });
  const first = page.getByRole("button", { name: /Redesign the settings page layout/ });
  const title = page.getByRole("heading", { name: "Redesign the settings page layout" });
  const marked = await search.evaluate((input) => {
    const heading = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].find(
      (element) => element.textContent?.trim() === "Redesign the settings page layout",
    );
    if (!heading) return false;
    let container = input.parentElement;
    while (container && !container.contains(heading)) container = container.parentElement;
    if (!container) return false;
    container.dataset.compositionTestContainer = "";
    return true;
  });
  expect(marked).toBe(true);
  await page.addStyleTag({
    content:
      "[data-composition-test-container] { inline-size: var(--test-workbench-width) !important; max-inline-size: var(--test-workbench-width) !important; }",
  });
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--test-workbench-width", "900px"),
  );
  await expect(search).toBeVisible();
  await expect(title).toBeVisible();
  await search.fill("keep this search");
  await expect(search).toBeFocused();

  await page.evaluate(() =>
    document.documentElement.style.setProperty("--test-workbench-width", "390px"),
  );
  await expect(search).toBeVisible();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("keep this search");
  await expect(title).not.toBeVisible();
  await first.click();
  await expect(title).toBeVisible();
  const back = page.getByRole("button", { name: "Tasks", exact: true });
  await expect(back).toBeFocused();
  await back.click();
  await expect(first).toBeFocused();
  await expect(search).toHaveValue("keep this search");

  await page.evaluate(() =>
    document.documentElement.style.setProperty("--test-workbench-width", "900px"),
  );
  await expect(title).toBeVisible();
  await expect(search).toHaveValue("keep this search");
  await settleLayout(page);
  expect(errors).toEqual([]);
});
