import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Table, type TableColumn } from "../../../src";
import { createMeowtail } from "../../../src/registry";
import { defineMeowtailTheme } from "../../../src/theme";

test("table minimum width uses defaults and explicit column widths", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const renderer = createWebRenderer(runtime);
  const columns = ["one", "two", "three", "four"].map((id) => ({ id, header: id }));
  const render = (items: TableColumn[]) =>
    renderer.renderToHtml(<Table aria-label="Records" columns={items} rows={[]} />);

  expect(render(columns)).toContain("--table-min-width:480px");
  expect(
    render([
      { ...columns[0]!, width: 60 },
      { ...columns[1]!, minWidth: 90 },
      { ...columns[2]!, width: 150, minWidth: 80 },
      columns[3]!,
    ]),
  ).toContain("--table-min-width:420px");
});

test("theme supplies stack and nested page frame fallback rules", () => {
  const css = defineMeowtailTheme().cssText;
  expect(/:where\([^{}]*\[data-slot="stack"\][^{}]*\) > \* \{\s*flex-shrink: 0;/.test(css)).toBe(
    true,
  );
  expect(
    /:where\([^{}]*\[data-slot="page-frame"\][^{}]*\) :where\(\[data-slot="page-frame"\][^{}]*\) \{\s*height: auto;\s*overflow: visible;\s*padding: 0;/.test(
      css,
    ),
  ).toBe(true);
  expect(
    /:where\([^{}]*\[data-slot="page-frame"\][^{}]*\) :where\(\[data-slot="page-frame"\][^{}]*\) > :where\(\[data-slot="page-frame-body"\][^{}]*\) \{\s*flex: 0 0 auto;\s*overflow: visible;/.test(
      css,
    ),
  ).toBe(true);
});
