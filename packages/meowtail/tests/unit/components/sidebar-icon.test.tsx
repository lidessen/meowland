import { afterEach, expect, spyOn, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuDescription,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarProvider,
  SidebarTrigger,
  createSidebarProviderController,
  type SidebarProviderProps,
} from "../../../src/components";
import { createMeowtail } from "../../../src/registry";

function runtime() {
  const instance = createRuntime();
  instance.use(createMeowtail());
  return instance;
}
function html(node: unknown) {
  return createWebRenderer(runtime()).renderToHtml(node as never);
}

class FakeResizeObserver {
  static observers = new Set<FakeResizeObserver>();
  constructor(private readonly callback: (entries: unknown[]) => void) {
    FakeResizeObserver.observers.add(this);
  }
  observe() {}
  unobserve() {}
  disconnect() {
    FakeResizeObserver.observers.delete(this);
  }
  static resize(width: number) {
    for (const observer of FakeResizeObserver.observers)
      observer.callback([{ contentRect: { width } }]);
  }
}
function mount(node: unknown) {
  const window = new Window();
  // happy-dom has no Popover API; the tooltip opens through it.
  for (const name of ["showPopover", "hidePopover"] as const)
    Object.defineProperty(window.HTMLElement.prototype, name, {
      value() {},
      configurable: true,
    });
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = FakeResizeObserver;
  const dom = window as unknown as Record<string, unknown>;
  for (const key of [
    "document",
    "HTMLElement",
    "HTMLButtonElement",
    "HTMLInputElement",
    "Element",
    "Node",
    "MutationObserver",
    "ResizeObserver",
  ]) {
    Object.defineProperty(globalThis, key, { value: dom[key], configurable: true, writable: true });
  }
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime()).render(node as never, host);
  return {
    host,
    unmount() {
      mounted.unmount();
      host.remove();
      FakeResizeObserver.observers.clear();
    },
  };
}
const flush = () => new Promise<void>((done) => setTimeout(done, 0));

function Shell(
  props: Partial<SidebarProviderProps> & {
    collapsible?: "offcanvas" | "icon" | "none";
    icon?: boolean;
    children?: Child;
  },
) {
  const { collapsible = "icon", icon = true, children, ...rest } = props;
  return (
    <SidebarProvider {...rest}>
      <Sidebar aria-label="Workspace" collapsible={collapsible}>
        <SidebarHeader>Header</SidebarHeader>
        <SidebarContent aria-label="Destinations">
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>
                  {icon ? <SidebarMenuIcon>I</SidebarMenuIcon> : null}
                  <SidebarMenuLabel>Inbox</SidebarMenuLabel>
                  <SidebarMenuDescription>Unread first</SidebarMenuDescription>
                  <SidebarMenuBadge>3</SidebarMenuBadge>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {children}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <SidebarTrigger />
      </SidebarInset>
    </SidebarProvider>
  );
}

let warnings: ReturnType<typeof spyOn> | undefined;
afterEach(() => warnings?.mockRestore());

test("a collapsed icon sidebar stays in the layout and says so", () => {
  const open = html(<Shell />);
  expect(open).toContain('data-collapsible="icon"');
  expect(open).not.toContain("data-collapsed");
  const closed = html(<Shell defaultOpen={false} />);
  expect(closed).toContain('data-collapsible="icon"');
  expect(closed).toContain('data-collapsed=""');
  expect(closed).not.toMatch(/<aside[^>]* hidden/);
  expect(closed).toContain('aria-expanded="false"');
  // The label, description and badge stay in the markup; the theme hides them.
  expect(closed).toContain("Inbox");
  expect(closed).toContain("Unread first");
});

test("an icon sidebar's menu button keeps its name and the tooltip is not its description", () => {
  const text = html(<Shell defaultOpen={false} />);
  const button = /<button[^>]*data-slot="sidebar-content-menu-button"[^>]*>/.exec(text)?.[0] ?? "";
  const labelId = / id="([^"]+)"[^>]* data-slot="sidebar-content-menu-label"/.exec(text)?.[1];
  const descriptionId = / id="([^"]+)"[^>]* data-slot="sidebar-content-menu-description"/.exec(
    text,
  )?.[1];
  expect(labelId).toBeDefined();
  expect(button).toContain(`aria-labelledby="${labelId}"`);
  expect(button).toContain(`aria-describedby="${descriptionId}"`);
  expect(text.match(/role="tooltip"/g)).toHaveLength(1);
  const tooltipId =
    /role="tooltip"/.test(text) && /<[^>]*id="([^"]+)"[^>]*role="tooltip"/.exec(text)?.[1];
  expect(tooltipId).toBeTruthy();
  expect(button).not.toContain(tooltipId as string);
});

test("only an icon sidebar's items carry a tooltip", () => {
  expect(html(<Shell collapsible="offcanvas" />)).not.toContain('role="tooltip"');
  expect(html(<Shell collapsible="none" />)).not.toContain('role="tooltip"');
});

test("the tooltip shows the item's label, and only while the sidebar is collapsed", async () => {
  const controller = createSidebarProviderController();
  const view = mount(<Shell controller={controller} />);
  const button = view.host.querySelector("li button") as HTMLButtonElement;
  const tooltip = view.host.querySelector('[role="tooltip"]') as HTMLElement;
  button.focus();
  await flush();
  expect(tooltip.textContent).toBe("Inbox");
  // Expanded, the label is already visible, so the tooltip stays closed.
  expect(tooltip.hasAttribute("data-open")).toBe(false);
  controller.close();
  await flush();
  button.blur();
  button.focus();
  await new Promise((done) => setTimeout(done, 450));
  expect(tooltip.hasAttribute("data-open")).toBe(true);
  controller.open();
  await flush();
  expect(tooltip.hasAttribute("data-open")).toBe(false);
  view.unmount();
});

test("a menu button with no icon warns in an icon sidebar and nowhere else", async () => {
  warnings = spyOn(console, "warn").mockImplementation(() => {});
  mount(<Shell icon={false} collapsible="offcanvas" />).unmount();
  mount(<Shell icon />).unmount();
  await flush();
  expect(warnings).not.toHaveBeenCalled();
  mount(<Shell icon={false} />).unmount();
  await flush();
  expect(warnings).toHaveBeenCalledTimes(1);
  expect(String(warnings.mock.calls[0]?.[0])).toContain("SidebarMenuIcon");
});

test("the compact drawer presents the icon sidebar fully expanded", async () => {
  const controller = createSidebarProviderController();
  const view = mount(<Shell defaultOpen={false} controller={controller} />);
  const aside = view.host.querySelector("aside")!;
  expect(aside.hasAttribute("data-collapsed")).toBe(true);
  FakeResizeObserver.resize(400);
  await flush();
  expect(aside.parentElement?.localName).toBe("dialog");
  expect(aside.hasAttribute("data-collapsed")).toBe(false);
  expect(controller.isOpen()).toBe(false);
  expect(controller.toggle()).toBe(true);
  FakeResizeObserver.resize(1000);
  await flush();
  expect(aside.hasAttribute("data-collapsed")).toBe(true);
  view.unmount();
});

test("the trigger and the controller expand and collapse the rail", async () => {
  const controller = createSidebarProviderController();
  const view = mount(<Shell controller={controller} />);
  const aside = view.host.querySelector("aside")!;
  const trigger = view.host.querySelector("main button") as HTMLButtonElement;
  trigger.click();
  await flush();
  expect(aside.hasAttribute("data-collapsed")).toBe(true);
  expect(aside.hasAttribute("hidden")).toBe(false);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(controller.toggle()).toBe(true);
  await flush();
  expect(aside.hasAttribute("data-collapsed")).toBe(false);
  view.unmount();
});

test("items in an icon sidebar are routes or actions and keep the current location semantic", () => {
  const text = html(
    <Shell defaultOpen={false}>
      <SidebarMenuButton current render={(props) => <a {...props} href="/records" />}>
        <SidebarMenuIcon>i</SidebarMenuIcon>
        <SidebarMenuLabel>Memory and knowledge</SidebarMenuLabel>
      </SidebarMenuButton>
      <SidebarMenuButton>
        <SidebarMenuIcon>i</SidebarMenuIcon>
        <SidebarMenuLabel>Settings</SidebarMenuLabel>
      </SidebarMenuButton>
    </Shell>,
  );
  const link = /<a [^>]*href="\/records"[^>]*>/.exec(text)?.[0] ?? "";
  expect(link).toContain('aria-current="page"');
  expect(link).toContain('data-current=""');
  expect(link).not.toContain("type=");
  const action = /<button [^>]*aria-labelledby[^>]*>/g;
  const buttons = [...text.matchAll(action)].map((match) => match[0]);
  expect(buttons.some((button) => button.includes("aria-current"))).toBe(false);
  expect(buttons.some((button) => button.includes('type="button"'))).toBe(true);
});

test("a collapsed icon sidebar keeps every destination and group in the document", () => {
  const text = html(
    <Shell defaultOpen={false}>
      <SidebarMenuButton render={(props) => <a {...props} href="/extensions" />}>
        <SidebarMenuIcon>i</SidebarMenuIcon>
        <SidebarMenuLabel>Extensions</SidebarMenuLabel>
      </SidebarMenuButton>
      <SidebarMenuButton render={(props) => <a {...props} href="/extensions?view=channels" />}>
        <SidebarMenuIcon>i</SidebarMenuIcon>
        <SidebarMenuLabel>Communication</SidebarMenuLabel>
      </SidebarMenuButton>
    </Shell>,
  );
  expect(text).toContain('href="/extensions"');
  expect(text).toContain('href="/extensions?view=channels"');
  expect(text).toContain("Communication");
  expect(text).toContain("Destinations");
});

test("live current state keeps the native item and its focus in a collapsed sidebar", async () => {
  const current = signal(false);
  const view = mount(
    <Shell defaultOpen={false}>
      <SidebarMenuButton current={current}>
        <SidebarMenuIcon>I</SidebarMenuIcon>
        <SidebarMenuLabel>Project</SidebarMenuLabel>
      </SidebarMenuButton>
    </Shell>,
  );
  const find = () =>
    [...view.host.querySelectorAll("button")].find((button) =>
      button.textContent?.includes("Project"),
    ) as HTMLButtonElement;
  const item = find();
  expect(item.type).toBe("button");
  item.focus();
  current.value = true;
  await flush();
  expect(item.getAttribute("aria-current")).toBe("page");
  expect(item.hasAttribute("data-current")).toBe(true);
  expect(item.hasAttribute("aria-selected")).toBe(false);
  expect(find()).toBe(item);
  expect(document.activeElement).toBe(item);
  current.value = false;
  await flush();
  expect(item.hasAttribute("aria-current")).toBe(false);
  expect(item.hasAttribute("data-current")).toBe(false);
  view.unmount();
});
