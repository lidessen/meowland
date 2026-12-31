import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Sidebar, SidebarFooter, SidebarHeader, SidebarSearch } from "../../../src";
import { createMeowtail } from "../../../src/registry";

function render(view: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(view as never);
}

test("sidebar regions keep their order around the body wherever they are composed", () => {
  const html = render(
    <Sidebar aria-label="Workspace">
      <SidebarFooter>Footer</SidebarFooter>
      <p>Navigation</p>
      <SidebarSearch>Search</SidebarSearch>
      <SidebarHeader>Header</SidebarHeader>
      <p>More navigation</p>
    </Sidebar>,
  );
  const order = ["Header", "Search", "Navigation", "More navigation", "Footer"].map((text) =>
    html.indexOf(text),
  );
  expect(order.every((position) => position >= 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(html).toContain('<div data-slot="sidebar-header">Header</div>');
  expect(html).toContain('<div data-slot="sidebar-search">Search</div>');
  expect(html).toContain('<div data-slot="sidebar-footer">Footer</div>');
  expect(html).toContain(
    '<div data-slot="sidebar-body"><p>Navigation</p><p>More navigation</p></div>',
  );
});

test("a sidebar renders only the regions it is given and hosts may change their element", () => {
  const html = render(
    <Sidebar aria-label="Workspace">
      <SidebarHeader render={(props) => <header {...props}>Title</header>} />
      <p>Body</p>
    </Sidebar>,
  );
  expect(html).toContain('<header data-slot="sidebar-header">Title</header>');
  expect(html).not.toContain("sidebar-search");
  expect(html).not.toContain("sidebar-footer");
});

test("sidebar parts outside a sidebar throw", () => {
  expect(() => render(<SidebarHeader>Header</SidebarHeader>)).toThrow(
    "SidebarHeader must be a direct child of Sidebar",
  );
});
