import { expect, test } from "bun:test";
import { createRuntime, h, createThemePlugin } from "meowjsx";
import { createWebRenderer, getElementPart } from "meowjsx/web";
import { signal } from "meowjsx/signal";
import { mountComponent } from "./mount";
import { Container } from "../../../src/components/container";
import { Stack } from "../../../src/components/stack";
import { Inline } from "../../../src/components/inline";
import { Grid } from "../../../src/components/grid";
import { AspectRatio } from "../../../src/components/aspect-ratio";
import {
  Fieldset,
  FieldsetContent,
  FieldsetDescription,
  FieldsetLegend,
} from "../../../src/components/fieldset";
import { LayoutItem } from "../../../src/components/layout-item";
import { createMeowtail } from "../../../src/registry";

test("layout items own flex placement without changing content semantics", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Inline render={(part) => <footer {...part} />} wrap={false}>
      <LayoutItem
        render={(part) => <section {...part} />}
        grow
        basis="0%"
        alignSelf="baseline"
        aria-label="Content"
      >
        Long content
      </LayoutItem>
      <LayoutItem shrink={false}>
        <button>Edit</button>
      </LayoutItem>
    </Inline>,
  );
  expect(html).toContain("<footer");
  expect(html).toContain("<section");
  expect(html).toContain('aria-label="Content"');
  expect(html).toContain("flex-grow:1");
  expect(html).toContain("flex-basis:0%");
  expect(html).toContain("align-self:baseline");
  expect(html).toContain("flex-shrink:0");
  expect(html).not.toContain("alignSelf=");
  expect(html).not.toContain("grow=");
});

test("a custom layout element receives its slot, ref and children once per mount", async () => {
  const label = signal("Before");
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  let calls = 0;
  let bound: HTMLElement | undefined;
  const view = mountComponent(
    <Stack
      gap="panel"
      render={(part) => {
        calls++;
        return <section {...part} />;
      }}
      ref={(element: HTMLElement) => {
        bound = element;
      }}
    >
      {label}
    </Stack>,
    runtime,
  );
  try {
    const section = view.host.querySelector("section")!;
    expect(section).toBe(bound!);
    expect(getElementPart(section)?.component).toBe("stack");
    expect(section.getAttribute("data-option-layout-gap")).toBe("panel");
    expect(section.style.flexDirection).toBe("column");
    label.value = "After";
    await Promise.resolve();
    expect(section.textContent).toBe("After");
    expect(calls).toBe(1);
  } finally {
    view.unmount();
  }
});

test("layout spacing defaults preserve gap and expose axis overrides through metadata", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const html = web.renderToHtml(
    <Inline gap="panel" rowGap="group">
      <span>Content</span>
    </Inline>,
  );
  expect(html).toContain('data-option-layout-gap="panel"');
  expect(html).toContain('data-option-layout-row-gap="group"');
  expect(html).toContain('data-option-layout-column-gap="auto"');
  expect(html).not.toContain("rowGap=");
});

test("layout hosts retain decoration and placement while structure wins", () => {
  const web = createWebRenderer(createRuntime());
  for (const Component of [Stack, Inline, Grid, Container, AspectRatio]) {
    const html = web.renderToHtml(
      h(Component, { style: { color: "red", gridColumn: "1 / -1", minWidth: 300 } }),
    );
    expect(html).toContain("color:red");
    expect(html).toContain("grid-column:1 / -1");
    expect(html).toContain("min-width:0");
    expect(html).not.toContain("min-width:300");
    expect(web.renderToHtml(h(Component, { style: "color:red" }))).toContain("color:red;");
  }
  expect(web.renderToHtml(<Inline align="baseline">Mixed text</Inline>)).toContain(
    "align-items:baseline",
  );
});

test("aspect ratio rejects invalid geometry and preserves the requested ratio", () => {
  const web = createWebRenderer(createRuntime());
  for (const ratio of [0, -1, Infinity, NaN])
    expect(() => web.renderToHtml(<AspectRatio ratio={ratio} />)).toThrow("finite positive ratio");
  expect(
    web.renderToHtml(<AspectRatio ratio={1} style={{ aspectRatio: "2", maxWidth: "240px" }} />),
  ).toContain("aspect-ratio:1");
});

test("field group associates supplementary text and retains native disabled semantics", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Fieldset disabled aria-describedby="other-help">
      <FieldsetLegend>Managed settings</FieldsetLegend>
      <FieldsetDescription id="managed-help">Managed by your organization</FieldsetDescription>
      <FieldsetContent>
        <input name="organization" value="Studio" />
      </FieldsetContent>
    </Fieldset>,
  );
  const descriptionId = html.match(/<p[^>]*id="([^"]+)"/)?.[1];
  expect(descriptionId).toBe("managed-help");
  expect(html).toContain(`aria-describedby="other-help ${descriptionId}"`);
  expect(html).toMatch(/<fieldset[^>]* disabled data-slot="fieldset">/);
  expect(html).toContain('<legend data-slot="fieldset-legend">Managed settings</legend>');
  expect(html).not.toContain("<input disabled");
});

test("unthemed layouts keep their structure and a token-backed gap fallback", () => {
  const web = createWebRenderer(createRuntime());
  const html = web.renderToHtml(
    <Container render={(part) => <main {...part} />} width="narrow" aria-label="Workspace">
      <Stack gap="panel">
        <Inline render={(part) => <nav {...part} />} wrap={false} align="start" justify="between">
          Tools
        </Inline>
        <Grid columns={3} gap="group">
          Content
        </Grid>
      </Stack>
    </Container>,
  );
  expect(html).toContain("<main");
  expect(html).toContain('aria-label="Workspace"');
  expect(html).toContain("<nav");
  expect(html).toContain("flex-wrap:nowrap");
  expect(html).toContain("justify-content:space-between");
  expect(html).toContain("grid-template-columns:repeat(3, minmax(0, 1fr))");
  expect(html).toContain("gap:var(--ui-space-panel, 24px)");
  expect(html).toContain("gap:var(--ui-space-group, 8px)");
});

test("layout themes can change spacing independently from structure and uninstall cleanly", () => {
  const runtime = createRuntime();
  const web = createWebRenderer(runtime);
  const view = (
    <Grid minColumnWidth="compact" gap="panel">
      <span>Long content</span>
    </Grid>
  );
  const before = web.renderToHtml(view);
  const remove = runtime.use(
    createThemePlugin({
      name: "layout-test",
      resolve: ({ component }) =>
        component.component === "grid"
          ? { className: "custom-grid", style: { gap: "23px" } }
          : undefined,
    }),
  );
  const themed = web.renderToHtml(view);
  expect(themed).toContain('class="custom-grid"');
  expect(themed).toContain("gap:23px");
  expect(themed).toContain(
    "repeat(auto-fit, minmax(min(100%, var(--grid-min-column, 100%)), 1fr))",
  );
  remove();
  expect(web.renderToHtml(view)).toBe(before);
});
