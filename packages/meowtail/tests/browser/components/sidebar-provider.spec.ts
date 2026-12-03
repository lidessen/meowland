import { expect, test, type Page } from "@playwright/test";
import { h } from "meowjsx";
import { createRuntime } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import {
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "../../../src/components";
import { createMeowtail } from "../../../src/registry";
import { defineMeowtailTheme } from "../../../src/theme";

const theme = defineMeowtailTheme();
const story = (id: string) => `/canvas.html?story=${id}&embedded=1`;

async function open(page: Page, id: string, width: number) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(story(id));
  await expect(page.locator("#story-state")).toHaveAttribute("data-status", "ready");
}
// By attribute, not role: a collapsed sidebar is hidden from the accessibility tree.
const aside = (page: Page) => page.locator('aside[aria-label="Workspace"]');
const drawer = (page: Page) => page.locator('dialog[data-slot="drawer-content"]');
const log = (page: Page) => page.locator("#log");

test("a wide shell collapses and reports the change with its reason", async ({ page }) => {
  await open(page, "sidebar-provider-v2", 1280);
  const trigger = page.getByRole("button", { name: "Toggle sidebar" });
  await expect(aside(page)).toBeVisible();
  await expect(drawer(page)).toBeHidden();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const id = await aside(page).getAttribute("id");
  expect(id).toBeTruthy();
  await expect(trigger).toHaveAttribute("aria-controls", id!);
  await expect(aside(page)).toHaveAttribute("data-collapsible", "offcanvas");

  await trigger.click();
  await expect(aside(page)).toBeHidden();
  await expect(aside(page)).toHaveAttribute("data-collapsed", "");
  await expect(aside(page)).toHaveAttribute("hidden", "");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(log(page)).toHaveText("false:trigger-press:mouse;");

  await page.locator("#controller-open").click();
  await expect(aside(page)).toBeVisible();
  await expect(log(page)).toHaveText("false:trigger-press:mouse;true:imperative:programmatic;");
  await page.locator("#controller-toggle").click();
  await expect(aside(page)).toBeHidden();
  await page.locator("#controller-close").click();
  // Closing a closed sidebar changes nothing and reports nothing.
  await expect(log(page)).toHaveText(
    "false:trigger-press:mouse;true:imperative:programmatic;false:imperative:programmatic;",
  );
});

test("a refused change leaves the sidebar as it was", async ({ page }) => {
  await open(page, "sidebar-provider-v2", 1280);
  await page.locator("#refuse").click();
  await page.getByRole("button", { name: "Toggle sidebar" }).click();
  await expect(aside(page)).toBeVisible();
  await expect(log(page)).toHaveText("false:trigger-press:mouse;");
});

test("the provider's own width decides compact at the theme breakpoint", async ({ page }) => {
  await open(page, "sidebar-provider-v2", 1280);
  const provider = page.locator('[data-slot="sidebar-provider"]');
  const trigger = page.getByRole("button", { name: "Toggle sidebar" });
  for (const [width, compact] of [
    [768, false],
    [767, true],
    [1000, false],
    [400, true],
  ] as const) {
    await provider.evaluate((element, value) => {
      element.parentElement!.style.width = `${value}px`;
    }, width);
    if (compact) {
      await expect(aside(page)).toBeHidden();
      await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    } else {
      await expect(aside(page)).toBeVisible();
      await expect(trigger).not.toHaveAttribute("aria-haspopup", /.*/);
      // Moved back out of the drawer.
      expect(await aside(page).evaluate((element) => element.closest("dialog") === null)).toBe(
        true,
      );
    }
  }
});

for (const width of [390, 768, 1280]) {
  test(`at ${width} the compact drawer traps focus, closes on Escape and returns focus`, async ({
    page,
  }) => {
    await open(page, "sidebar-provider-compact", width);
    const inline = page.locator('[data-slot="sidebar-provider"] > aside');
    await expect(inline).toBeHidden();
    const trigger = page.getByRole("button", { name: "Toggle sidebar" });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(drawer(page)).toBeVisible();
    expect(await drawer(page).evaluate((element) => element.matches(":modal"))).toBe(true);
    await expect(drawer(page)).toHaveAccessibleName("Workspace");
    // The one sidebar element is inside the drawer; there is no second copy.
    await expect(aside(page)).toHaveCount(1);
    expect(await aside(page).evaluate((element) => element.parentElement?.localName)).toBe(
      "dialog",
    );
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    for (let step = 0; step < 6; step++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest("dialog"))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(drawer(page)).toBeHidden();
    await expect(trigger).toBeFocused();
    // The aside stays in the (closed) drawer, not in the layout.
    await expect(inline).toHaveCount(0);
  });
}

test("a destination closes the drawer with item-press and an outside press closes it too", async ({
  page,
}) => {
  await open(page, "sidebar-provider-v2", 390);
  const trigger = page.getByRole("button", { name: "Toggle sidebar" });
  await trigger.click();
  await expect(drawer(page)).toBeVisible();
  await expect(log(page)).toHaveText("true:trigger-press:mouse;");
  await page.getByRole("button", { name: "Inbox" }).click();
  await expect(drawer(page)).toBeHidden();
  await expect(log(page)).toHaveText("true:trigger-press:mouse;false:item-press:mouse;");
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(drawer(page)).toBeVisible();
  // The backdrop covers everything the drawer does not.
  await page.mouse.click(380, 700);
  await expect(drawer(page)).toBeHidden();
  await expect(log(page)).toContainText("false:outside-press:mouse;");
});

test("the drawer reports a controller request and honors a refusal", async ({ page }) => {
  await open(page, "sidebar-provider-v2", 390);
  await page.locator("#controller-open").click();
  await expect(drawer(page)).toBeVisible();
  await expect(log(page)).toHaveText("true:imperative:programmatic;");
  await page.keyboard.press("Escape");
  await expect(drawer(page)).toBeHidden();
  await expect(log(page)).toHaveText("true:imperative:programmatic;false:escape-key:keyboard;");
  await page.locator("#refuse").click();
  await page.locator("#controller-open").click();
  await expect(drawer(page)).toBeHidden();
});

test("growing from compact to wide closes the drawer silently and keeps focus", async ({
  page,
}) => {
  await open(page, "sidebar-provider-v2", 1280);
  const provider = page.locator('[data-slot="sidebar-provider"]');
  await provider.evaluate((element) => {
    element.parentElement!.style.width = "400px";
  });
  await page.getByRole("button", { name: "Toggle sidebar" }).click();
  await expect(drawer(page)).toBeVisible();
  const filter = page.getByRole("textbox", { name: "Filter destinations" });
  await filter.focus();
  await filter.fill("draft");
  await expect(log(page)).toHaveText("true:trigger-press:mouse;");
  await provider.evaluate((element) => {
    element.parentElement!.style.width = "1000px";
  });
  await expect(drawer(page)).toBeHidden();
  await expect(aside(page)).toBeVisible();
  // Nothing reported, the same input kept its draft and still has focus.
  await expect(log(page)).toHaveText("true:trigger-press:mouse;");
  await expect(filter).toHaveValue("draft");
  await expect(filter).toBeFocused();
});

test("shrinking while focus is in the inline sidebar moves focus to the trigger", async ({
  page,
}) => {
  await open(page, "sidebar-provider-v2", 1280);
  const filter = page.getByRole("textbox", { name: "Filter destinations" });
  await filter.focus();
  await page.locator('[data-slot="sidebar-provider"]').evaluate((element) => {
    element.parentElement!.style.width = "400px";
  });
  await expect(aside(page)).toBeHidden();
  await expect(page.getByRole("button", { name: "Toggle sidebar" })).toBeFocused();
});

test("the shortcut toggles with the keyboard origin and yields to a layer above", async ({
  page,
}) => {
  await open(page, "sidebar-provider-v2", 1280);
  await page.locator("#outside").focus();
  await page.keyboard.press("ControlOrMeta+b");
  await expect(aside(page)).toBeHidden();
  await expect(log(page)).toHaveText("false:trigger-press:keyboard;");
  await page.getByRole("button", { name: "Open dialog" }).click();
  await expect(page.getByRole("dialog", { name: "Layer" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+b");
  await expect(log(page)).toHaveText("false:trigger-press:keyboard;");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Layer" })).toBeHidden();
  await page.keyboard.press("ControlOrMeta+b");
  await expect(aside(page)).toBeVisible();
});

test("with several providers one shortcut press reaches one trigger", async ({ page }) => {
  await open(page, "sidebar-provider-pair", 1280);
  await page.keyboard.press("ControlOrMeta+b");
  await expect(log(page)).toHaveText(/^(first|second):false;$/);
});

test("a host-owned narrow layout hides the sidebar, renders no drawer and exposes the state", async ({
  page,
}) => {
  await open(page, "sidebar-provider-host-layout", 1280);
  const tabs = page.getByRole("navigation", { name: "Tabs" });
  // The story frame is 380px wide: the provider is compact whatever the viewport.
  await expect(tabs).toBeVisible();
  await expect(aside(page)).toBeHidden();
  await expect(page.locator("dialog")).toHaveCount(0);
  const order = await tabs.evaluate((element) => {
    const main = element.closest("main")!;
    const frame = main.querySelector('[data-slot="page-frame"]')!;
    return frame.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING;
  });
  expect(order).toBeTruthy();
  await page.locator('[data-slot="sidebar-provider"]').evaluate((element) => {
    element.parentElement!.style.width = "1000px";
  });
  await expect(aside(page)).toBeVisible();
  await expect(tabs).toBeHidden();
});

test("a shell with a sidebar mounts no duplicate ids", async ({ page }) => {
  await open(page, "block-sidebar-02", 390);
  await expect(page.locator("[data-block-frame]")).toBeVisible();
  const duplicates = await page.evaluate(() => {
    const seen = new Map<string, number>();
    for (const element of document.querySelectorAll("[id]"))
      seen.set(element.id, (seen.get(element.id) ?? 0) + 1);
    return [...seen].filter(([, count]) => count > 1).map(([id]) => id);
  });
  expect(duplicates).toEqual([]);
  await expect(page.locator("#sidebar-02-user")).toHaveCount(1);
});

test("static markup at 390 has no inline sidebar before any script runs", async ({ browser }) => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const markup = createWebRenderer(runtime).renderToHtml(
    h(
      "div",
      { style: "height:300px" },
      h(
        SidebarProvider,
        {},
        h(Sidebar, { "aria-label": "Static" }, h(SidebarHeader, {}, "Header")),
        h(SidebarInset, {}, h(SidebarTrigger, {}), "Content"),
      ),
    ),
  );
  for (const [width, visible] of [
    [390, false],
    [1280, true],
  ] as const) {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width, height: 600 },
    });
    const page = await context.newPage();
    await page.setContent(
      `<!doctype html><style>${theme.cssText}</style><div ${Object.entries(themeAttributes(theme))
        .map(([name, value]) => `${name}="${value}"`)
        .join(" ")}>${markup}</div>`,
    );
    const inline = page.locator('[data-slot="sidebar-provider"] > aside');
    await expect(inline).toHaveCount(1);
    if (visible) await expect(inline).toBeVisible();
    else await expect(inline).toBeHidden();
    await expect(page.getByText("Content")).toBeVisible();
    await context.close();
  }
});
