import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarMenuButton,
  SidebarMenuLabel,
  SidebarProvider,
  SidebarTrigger,
  createSidebarProviderController,
  type SidebarOpenChangeReason,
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

/** A ResizeObserver the test drives by hand, keyed by the observed element. */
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

function Shell(props: Partial<SidebarProviderProps> & { collapsible?: "offcanvas" | "none" }) {
  const { collapsible, ...rest } = props;
  return (
    <SidebarProvider {...rest}>
      <Sidebar aria-label="Workspace" collapsible={collapsible}>
        <SidebarHeader>Header</SidebarHeader>
        <SidebarMenuButton>
          <SidebarMenuLabel>Inbox</SidebarMenuLabel>
        </SidebarMenuButton>
      </Sidebar>
      <SidebarInset>
        <SidebarTrigger />
      </SidebarInset>
    </SidebarProvider>
  );
}

test("a sidebar in a provider is an identified aside the trigger controls", () => {
  const text = html(<Shell />);
  const id = /<aside[^>]* id="([^"]+)"/.exec(text)?.[1];
  expect(id).toBeDefined();
  expect(text).toContain('data-collapsible="offcanvas"');
  expect(text).not.toContain("data-collapsed");
  expect(text).not.toMatch(/<aside[^>]* hidden/);
  expect(text).toContain(`aria-controls="${id}"`);
  expect(text).toContain('aria-expanded="true"');
  expect(text).toContain('aria-label="Toggle sidebar"');
  expect(text).toContain("<main");
  // The drawer is rendered once, empty, until the layout is compact.
  expect(text.match(/<dialog/g)).toHaveLength(1);
  expect(text).toContain('<dialog aria-label="Workspace"');
});

test("a closed provider hides the aside and a non-collapsible sidebar ignores it", () => {
  const closed = html(<Shell defaultOpen={false} />);
  expect(closed).toMatch(/<aside[^>]* hidden/);
  expect(closed).toContain('data-collapsed=""');
  expect(closed).toContain('aria-expanded="false"');
  const fixed = html(<Shell defaultOpen={false} collapsible="none" />);
  expect(fixed).not.toMatch(/<aside[^>]* hidden/);
  expect(fixed).toContain('data-collapsible="none"');
});

test("a sidebar without a provider renders as before", () => {
  const text = html(<Sidebar aria-label="Alone">Body</Sidebar>);
  expect(text).not.toContain("data-collapsible");
  expect(text).not.toContain("hidden");
  expect(text).not.toMatch(/<aside[^>]* id=/);
});

test("compactLayout none renders no drawer and the labels name the trigger", () => {
  const text = html(<Shell compactLayout="none" labels={{ trigger: "Show or hide the menu" }} />);
  expect(text).not.toContain("<dialog");
  expect(text).toContain('aria-label="Show or hide the menu"');
});

test("shell parts outside a provider throw", () => {
  expect(() => html(<SidebarTrigger />)).toThrow("SidebarTrigger must be rendered inside");
  expect(() => html(<SidebarInset />)).toThrow("SidebarInset must be rendered inside");
});

test("an inset's render receives the shell state", () => {
  const text = html(
    <SidebarProvider>
      <SidebarInset
        render={(bindings, state) => (
          <section {...bindings} data-compact={String(state.compact.value)}>
            {bindings.children}
          </section>
        )}
      >
        Content
      </SidebarInset>
    </SidebarProvider>,
  );
  expect(text).toMatch(
    /<section(?=[^>]*data-slot="sidebar-inset")(?=[^>]*data-compact="false")[^>]*>/,
  );
});

test("open changes report details, can be canceled and follow a controlled owner", async () => {
  const reports: string[] = [];
  const controller = createSidebarProviderController();
  let refuse = false;
  const view = mount(
    <Shell
      controller={controller}
      onOpenChange={(open, details) => {
        reports.push(`${open}:${details.reason}:${details.source}`);
        if (refuse) details.cancel();
      }}
    />,
  );
  expect(controller.isOpen()).toBe(true);
  expect(controller.isCompact()).toBe(false);
  expect(controller.close()).toBe(true);
  expect(controller.isOpen()).toBe(false);
  expect(controller.close()).toBe(false);
  refuse = true;
  expect(controller.open()).toBe(false);
  expect(controller.isOpen()).toBe(false);
  refuse = false;
  const trigger = view.host.querySelector("main button") as HTMLButtonElement;
  trigger.click();
  await flush();
  expect(controller.isOpen()).toBe(true);
  expect(reports).toEqual([
    "false:imperative:programmatic",
    "true:imperative:programmatic",
    "true:trigger-press:virtual",
  ]);
  view.unmount();
  // An unmounted controller answers with its defaults.
  expect(controller.toggle()).toBe(false);
  expect(controller.isOpen()).toBe(false);
});

test("a controlled provider with no handler cannot change and follows its signal", async () => {
  const open = signal(true);
  const controller = createSidebarProviderController();
  const view = mount(<Shell open={open} controller={controller} />);
  expect(controller.close()).toBe(false);
  expect(controller.isOpen()).toBe(true);
  open.value = false;
  await flush();
  expect(controller.isOpen()).toBe(false);
  expect(view.host.querySelector("aside")?.hasAttribute("hidden")).toBe(true);
  view.unmount();
});

test("one controller binds one mounted provider", () => {
  const controller = createSidebarProviderController();
  const view = mount(<Shell controller={controller} />);
  expect(() => mount(<Shell controller={controller} />)).toThrow(
    "A SidebarProvider controller can control one mounted SidebarProvider",
  );
  view.unmount();
});

test("the compact state follows the provider's own width and moves the one aside", async () => {
  const controller = createSidebarProviderController();
  const reports: SidebarOpenChangeReason[] = [];
  const view = mount(
    <Shell controller={controller} onOpenChange={(_, details) => reports.push(details.reason)} />,
  );
  const aside = view.host.querySelector("aside")!;
  const inline = aside.parentElement;
  expect(inline?.getAttribute("data-slot")).toBe("sidebar-provider");

  FakeResizeObserver.resize(768);
  await flush();
  expect(controller.isCompact()).toBe(false);
  expect(aside.parentElement).toBe(inline);

  FakeResizeObserver.resize(767);
  await flush();
  expect(controller.isCompact()).toBe(true);
  // The same node now lives in the drawer's dialog, with a marker where it was.
  expect(view.host.querySelector("aside")).toBe(aside);
  expect(aside.parentElement?.localName).toBe("dialog");
  expect(view.host.querySelectorAll("aside")).toHaveLength(1);
  expect(aside.hasAttribute("hidden")).toBe(false);

  FakeResizeObserver.resize(1000);
  await flush();
  expect(controller.isCompact()).toBe(false);
  expect(aside.parentElement).toBe(inline);
  // The layout change is not a reported open change.
  expect(reports).toEqual([]);
  view.unmount();
});

test("compact reports drawer changes and a layout change closes the drawer silently", async () => {
  const controller = createSidebarProviderController();
  const reports: string[] = [];
  const view = mount(
    <Shell
      controller={controller}
      onOpenChange={(open, details) => reports.push(`${open}:${details.reason}`)}
    />,
  );
  FakeResizeObserver.resize(400);
  await flush();
  expect(controller.open()).toBe(true);
  await flush();
  expect(controller.isDrawerOpen()).toBe(true);
  expect(controller.isOpen()).toBe(true);
  expect(controller.open()).toBe(false);
  // A menu button closes the drawer with its own reason.
  (view.host.querySelector("aside button") as HTMLButtonElement).click();
  await flush();
  expect(controller.isDrawerOpen()).toBe(false);
  expect(reports).toEqual(["true:imperative", "false:item-press"]);
  controller.open();
  await flush();
  FakeResizeObserver.resize(1200);
  await flush();
  expect(controller.isDrawerOpen()).toBe(false);
  expect(reports).toEqual(["true:imperative", "false:item-press", "true:imperative"]);
  view.unmount();
});

test("with compactLayout none a compact provider has no drawer to open", async () => {
  const controller = createSidebarProviderController();
  const view = mount(<Shell compactLayout="none" controller={controller} />);
  FakeResizeObserver.resize(300);
  await flush();
  expect(controller.isCompact()).toBe(true);
  expect(controller.open()).toBe(false);
  expect(controller.isDrawerOpen()).toBe(false);
  expect(view.host.querySelector("dialog")).toBeNull();
  // The aside stays where it is; the theme hides it.
  expect(view.host.querySelector("aside")?.parentElement?.getAttribute("data-slot")).toBe(
    "sidebar-provider",
  );
  view.unmount();
});

test("a second sidebar in one provider throws", () => {
  expect(() =>
    mount(
      <SidebarProvider>
        <Sidebar aria-label="One">One</Sidebar>
        <Sidebar aria-label="Two">Two</Sidebar>
      </SidebarProvider>,
    ),
  ).toThrow("A SidebarProvider holds one Sidebar");
});
