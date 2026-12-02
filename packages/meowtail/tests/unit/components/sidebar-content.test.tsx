import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail";
import {
  NavigationData as SidebarContent,
  type BlockNavigationItem,
} from "../../../registry/blocks/navigation-data";

const dom = new Window() as unknown as Record<string, unknown>;
for (const key of [
  "document",
  "HTMLElement",
  "HTMLAnchorElement",
  "HTMLButtonElement",
  "Element",
  "Node",
  "MouseEvent",
  "ResizeObserver",
  "MutationObserver",
]) {
  Object.defineProperty(globalThis, key, {
    value: dom[key],
    configurable: true,
    writable: true,
  });
}

function renderer() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime);
}

function mount(node: unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = renderer().render(node as never, host);
  return {
    host,
    unmount() {
      mounted.unmount();
      host.remove();
    },
  };
}

const navGroups = (items: readonly BlockNavigationItem[], label = "Components") => [
  { label, items },
];

test("SidebarContent renders a labelled nav landmark with groups and item slots", () => {
  const html = renderer().renderToHtml(
    <SidebarContent
      label="Documentation"
      className="host-nav"
      groups={[
        {
          id: "overview",
          label: "Overview",
          items: [
            {
              id: "home",
              label: "Home",
              href: "#home",
              icon: <span data-icon="home" />,
              badge: "New",
              meta: "12",
              description: "Start here.",
            },
            { id: "palette", label: "Open command palette" },
          ],
        },
        {
          label: "Guides",
          items: [{ id: "authoring", label: "Authoring pages", href: "#authoring" }],
        },
      ]}
    />,
  );
  expect(html).toContain('class="host-nav"');
  expect(html).toContain('aria-label="Documentation"');
  expect(html).toContain('data-slot="sidebar-content"');
  for (const part of [
    "root",
    "group",
    "group-label",
    "menu",
    "menu-button",
    "menu-icon",
    "menu-label",
    "menu-badge",
    "menu-meta",
    "menu-description",
  ])
    expect(html).toContain(
      `data-slot="${part === "root" ? "sidebar-content" : `sidebar-content-${part}`}"`,
    );
  expect(html).toContain('<section id="overview" data-slot="sidebar-content-group">');
  expect(html).toContain('<h2 data-slot="sidebar-content-group-label">Overview</h2>');
  expect([...html.matchAll(/data-slot="sidebar-content-group-label"/g)]).toHaveLength(2);
  expect([...html.matchAll(/data-slot="sidebar-content-menu-button"/g)]).toHaveLength(3);
  expect(html).toMatch(/<a(?=[^>]*href="#home")/);
  expect(html).toContain('type="button"');
  expect(html.indexOf('data-slot="sidebar-content-group-label"')).toBeLessThan(
    html.indexOf('data-slot="sidebar-content-menu"'),
  );
  expect(html.indexOf('data-slot="sidebar-content-menu"')).toBeLessThan(
    html.indexOf('data-slot="sidebar-content-menu-button"'),
  );
  expect(html).toContain("Start here.");
});

test("activeId marks exactly one item as the current page", () => {
  const items: readonly BlockNavigationItem[] = [
    { id: "page", label: "Page", href: "#page" },
    { id: "section", label: "Section", href: "#section" },
    { id: "palette", label: "Open command palette" },
  ];
  const link = renderer().renderToHtml(
    <SidebarContent label="Components" activeId="section" groups={navGroups(items)} />,
  );
  expect([...link.matchAll(/aria-current="page"/g)]).toHaveLength(1);
  expect(link).toMatch(/<a(?=[^>]*href="#section")(?=[^>]*aria-current="page")/);

  const button = renderer().renderToHtml(
    <SidebarContent label="Actions" activeId="palette" groups={navGroups(items, "Actions")} />,
  );
  expect([...button.matchAll(/aria-current="page"/g)]).toHaveLength(1);
  expect(button).toMatch(/<button(?=[^>]*type="button")(?=[^>]*aria-current="page")/);
});

test("activeId accepts a Signal and keeps aria-current live without rebuilding the rows", async () => {
  const active = signal("page");
  const view = mount(
    <SidebarContent
      label="Components"
      activeId={active}
      groups={navGroups([
        { id: "page", label: "Page", href: "#page" },
        { id: "section", label: "Section", href: "#section" },
      ])}
    />,
  );
  const currentHref = () => view.host.querySelector('a[aria-current="page"]')?.getAttribute("href");
  expect(currentHref()).toBe("#page");
  const pageLink = view.host.querySelector('a[href="#page"]');

  active.value = "section";
  await Promise.resolve();

  expect(currentHref()).toBe("#section");
  // The row mount is stable; only the bound attribute changed.
  expect(view.host.querySelector('a[href="#page"]')).toBe(pageLink);
  expect(view.host.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  view.unmount();
});

test("items without href are buttons that call onSelect; anchors leave routing to the host", () => {
  const selected: BlockNavigationItem[] = [];
  const view = mount(
    <SidebarContent
      label="Actions"
      onSelect={(item) => selected.push(item)}
      groups={navGroups(
        [
          { id: "palette", label: "Open command palette" },
          { id: "docs", label: "Read the docs", href: "#docs" },
        ],
        "Actions",
      )}
    />,
  );
  const button = view.host.querySelector<HTMLButtonElement>(
    'button[data-slot="sidebar-content-menu-button"]',
  )!;
  button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect(selected.map((item) => item.id)).toEqual(["palette"]);

  const anchor = view.host.querySelector<HTMLAnchorElement>(
    'a[data-slot="sidebar-content-menu-button"]',
  )!;
  const click = new MouseEvent("click", { bubbles: true, cancelable: true });
  anchor.dispatchEvent(click);
  expect(click.defaultPrevented).toBe(false);
  expect(selected.map((item) => item.id)).toEqual(["palette"]);
  view.unmount();
});

test("disabled items keep their place, leave the tab order and ignore activation", () => {
  const selected: BlockNavigationItem[] = [];
  const view = mount(
    <SidebarContent
      label="Workspaces"
      onSelect={(item) => selected.push(item)}
      groups={navGroups(
        [
          { id: "blocked-link", label: "Blocked link", href: "#blocked", disabled: true },
          { id: "blocked-action", label: "Blocked action", disabled: true },
          { id: "open", label: "Open workspace" },
        ],
        "Workspaces",
      )}
    />,
  );
  const blockedLink = view.host.querySelector<HTMLAnchorElement>(
    'a[data-slot="sidebar-content-menu-button"][aria-disabled="true"]',
  )!;
  expect(blockedLink.getAttribute("tabindex")).toBe("-1");
  expect(blockedLink.textContent).toContain("Blocked link");
  const blockedClick = new MouseEvent("click", { bubbles: true, cancelable: true });
  blockedLink.dispatchEvent(blockedClick);
  expect(blockedClick.defaultPrevented).toBe(true);
  expect(selected).toHaveLength(0);

  const blockedButton = view.host.querySelector<HTMLButtonElement>(
    'button[data-slot="sidebar-content-menu-button"][disabled]',
  )!;
  expect(blockedButton.disabled).toBe(true);
  blockedButton.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect(selected).toHaveLength(0);

  const openButton = view.host.querySelector<HTMLButtonElement>(
    'button[data-slot="sidebar-content-menu-button"]:not([disabled])',
  )!;
  openButton.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  expect(selected.map((item) => item.id)).toEqual(["open"]);
  expect(view.host.querySelectorAll('[tabindex="-1"]')).toHaveLength(1);
  view.unmount();
});

test("long labels, descriptions and child labels stay inside the item", () => {
  const longLabel = `A long navigation label ${"with-an-unbroken-identifier-".repeat(3)}end`;
  const longDescription =
    "A supporting description that is also long enough to wrap inside a narrow sidebar.";
  const html = renderer().renderToHtml(
    <SidebarContent
      label="Long labels"
      groups={navGroups([
        { id: "long", label: longLabel, href: "#long", description: longDescription },
        { id: "rich", label: <strong>Rich label</strong>, href: "#rich" },
      ])}
    />,
  );
  expect(html).toContain(longLabel);
  expect(html).toContain(longDescription);
  expect(html).toContain("<strong>Rich label</strong>");
});

test("an empty sidebar content still exposes its landmark", () => {
  const html = renderer().renderToHtml(<SidebarContent label="Empty navigation" groups={[]} />);
  expect(html).toContain('aria-label="Empty navigation"');
  expect(html).not.toContain('data-slot="sidebar-content-menu-button"');
});

test("SidebarContent layout is a live style option on the root", async () => {
  const layout = signal<"list" | "rail" | "bar">("list");
  const { host, unmount } = mount(
    h(SidebarContent, {
      label: "Main",
      layout,
      groups: [{ items: [{ id: "a", label: "Alpha", href: "/a", icon: "A" }] }],
    }),
  );
  const root = host.querySelector('[data-slot="sidebar-content"]')!;
  expect(root.getAttribute("data-option-sidebar-content-layout")).toBe("list");
  layout.value = "bar";
  await Promise.resolve();
  expect(root.getAttribute("data-option-sidebar-content-layout")).toBe("bar");
  // A compact layout keeps the label as the item's accessible name.
  const labelledBy = host.querySelector("a")!.getAttribute("aria-labelledby");
  expect(labelledBy).not.toBeNull();
  expect(host.querySelector(`#${labelledBy}`)?.textContent).toBe("Alpha");
  unmount();
});
