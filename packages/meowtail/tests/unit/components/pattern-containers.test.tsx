import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  ActionRail,
  ActionRailLeading,
  ActionRailSubmit,
  ActionRailTrailing,
  Button,
  MetaRow,
} from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { Icon } from "meowtail/icons";
import { MetaRowItem, MetaRowLabel, MetaRowIcon, MetaRowProgress } from "meowtail";

function web() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime);
}

test("ActionRail keeps leading, trailing and submit in named parts", () => {
  const html = web().renderToHtml(
    <ActionRail aria-label="Composer actions" role="group">
      <ActionRailSubmit>
        <Button variant="quiet" size="icon" aria-label="Send">
          <Icon name="arrow-up" />
        </Button>
      </ActionRailSubmit>
      <ActionRailLeading>
        <Button>Add</Button>
      </ActionRailLeading>
      <ActionRailTrailing>
        <Button variant="quiet">Review</Button>
      </ActionRailTrailing>
    </ActionRail>,
  );
  expect(html).toContain('aria-label="Composer actions"');
  expect(html).toContain('role="group"');
  for (const part of [
    "action-rail",
    "action-rail-leading",
    "action-rail-trailing",
    "action-rail-submit",
  ])
    expect(html).toContain(`data-slot="${part}"`);
  expect(html.indexOf("action-rail-leading")).toBeLessThan(html.indexOf("action-rail-trailing"));
  expect(html.indexOf("action-rail-trailing")).toBeLessThan(html.indexOf("action-rail-submit"));
});

test("ActionRail keeps an omitted group as an empty column", () => {
  const html = web().renderToHtml(
    <ActionRail aria-label="Actions" role="group">
      <ActionRailSubmit>
        <Button>Send</Button>
      </ActionRailSubmit>
    </ActionRail>,
  );
  expect(html).toContain('<div data-slot="action-rail-leading"></div>');
  expect(html).toContain('<div data-slot="action-rail-trailing"></div>');
});

test("MetaRow exposes facts, progress semantics and decorative separators", () => {
  const app = web();
  const html = app.renderToHtml(
    <MetaRow align="center">
      <MetaRowItem>
        <MetaRowIcon>{<Icon name="refresh-cw" />}</MetaRowIcon>
        <MetaRowLabel>{"7 turns"}</MetaRowLabel>
      </MetaRowItem>
      <MetaRowItem>
        <MetaRowLabel>{"219 tok/s"}</MetaRowLabel>
      </MetaRowItem>
      <MetaRowProgress value={45} aria-label={"Cache progress"} tone={"accent"} />
    </MetaRow>,
  );
  expect(html).toContain('data-slot="meta-row"');
  expect(html).toContain("7 turns");
  expect(html).toContain("219 tok/s");
  expect(html).toContain('data-option-meta-row-align="center"');
  expect(html).toContain('data-option-meta-row-progress-tone="accent"');
  expect(html).toContain('role="progressbar"');
  expect(html).toContain('aria-valuenow="45"');
  expect(html).toContain('aria-label="Cache progress"');
  expect(html).not.toContain("·");
  expect((html.match(/data-slot="meta-row-separator"/g) ?? []).length).toBe(3);
});

test("MetaRow with only progress has a decorative leading separator", () => {
  const html = web().renderToHtml(
    <MetaRow>
      <MetaRowProgress value={72} aria-label={"Budget"} />
    </MetaRow>,
  );
  expect(html).toContain('role="progressbar"');
  expect(html).toContain('aria-valuenow="72"');
  expect(html).toContain('aria-hidden="true" data-slot="meta-row-separator"');
});

test("MetaRow omits non-finite progress without hiding facts", () => {
  for (const progress of [NaN, Infinity, -Infinity]) {
    const html = web().renderToHtml(
      <MetaRow>
        <MetaRowItem>
          <MetaRowLabel>{"Ready"}</MetaRowLabel>
        </MetaRowItem>
        <MetaRowProgress value={progress} />
      </MetaRow>,
    );
    expect(html).toContain("Ready");
    expect(html).not.toContain('role="progressbar"');
    expect(html).not.toContain("--meta-progress");
    expect((html.match(/data-slot="meta-row-separator"/g) ?? []).length).toBe(1);
  }
});

test("MetaRow rounds finite progress and clamps it to the accessible range", () => {
  for (const [progress, expected] of [
    [-5, 0],
    [45.6, 46],
    [101, 100],
  ]) {
    const html = web().renderToHtml(
      <MetaRow>
        <MetaRowProgress value={progress} />
      </MetaRow>,
    );
    expect(html).toContain(`aria-valuenow="${expected}"`);
    expect(html).toContain(`--meta-progress:${expected}%`);
  }
});
