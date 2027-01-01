import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Chart } from "../../../src/content";
import { createMeowtail } from "../../../src/registry";
import { studioMediaStyles } from "../../../src/theme/components/studio-media.styles";
import { toastStyles } from "../../../src/theme/components/toast.styles";
import { metaRowStyles } from "../../../src/theme/components/meta-row.styles";
import { tableStyles } from "../../../src/theme/components/table.styles";
import { alertStyles } from "../../../src/theme/components/alert.styles";
import { skeletonStyles } from "../../../src/theme/components/skeleton.styles";
import { chartStyles } from "../../../src/theme/components/chart.styles";
import { mermaidDiagramStyles } from "../../../src/theme/components/mermaid-diagram.styles";
import { jsonStyles } from "../../../src/theme/components/json.styles";
import { messageStyles } from "../../../src/theme/chat/message.styles";
import { promptInputStyles } from "../../../src/theme/chat/prompt-input.styles";
import { composerPanelStyles } from "../../../src/theme/chat/composer-panel.styles";
import { attachmentsStyles } from "../../../src/theme/chat/attachments.styles";

test("selected asset cards and message avatars avoid comma-combined shadow tokens", () => {
  expect(studioMediaStyles.text).toContain("outline: 1px solid var(--ui-action-primary);");
  expect(studioMediaStyles.text).toContain("outline-offset: -1px;");
  expect(studioMediaStyles.text).toContain("box-shadow: var(--ui-shadow-action);");
  expect(studioMediaStyles.text).not.toMatch(/box-shadow:[^;]*,[^;]*var\(--ui-shadow-action\)/);

  expect(messageStyles.text).toContain("border: var(--ui-line-width) solid var(--ui-line-edge);");
  expect(messageStyles.text).toContain("box-shadow: var(--ui-shadow-action);");
  expect(messageStyles.text).not.toMatch(/box-shadow:[^;]*,[^;]*var\(--ui-shadow-action\)/);
});

test("toast stacks direct title and description, bolds title, and uses currentColor focus", () => {
  const css = toastStyles.text;
  expect(css).toContain("font-weight: var(--ui-type-weight-semibold);");
  expect(css).toContain("outline: 2px solid currentColor;");
  expect(css).toMatch(/grid-column:\s*1;\s*grid-row:\s*1;/);
  expect(css).toMatch(/grid-column:\s*1;\s*grid-row:\s*2;/);
  expect(css).toContain("grid-row: 1 / span 2;");
});

test("meta row progress rings use surface.fill for the unfilled track", () => {
  const css = metaRowStyles.text;
  expect(css).toContain("var(--ui-surface-fill) var(--meta-progress, 0%)");
  expect(css).not.toContain("var(--ui-line-control) var(--meta-progress, 0%)");
});

test("table sticky headings have a divider and selected hover layers state.hover", () => {
  const css = tableStyles.text;
  expect(css).toContain(
    "box-shadow: inset 0 calc(-1 * var(--ui-line-width)) 0 var(--ui-line-divider);",
  );
  expect(css).toContain("background-color: var(--ui-accent-selected);");
  expect(css).toContain(
    "background-image: linear-gradient(var(--ui-state-hover), var(--ui-state-hover));",
  );
  expect(css).not.toContain("color-mix(in srgb, var(--ui-accent-selected)");
});

test("alert and skeleton use theme tokens for dot/circle radii, bar height, and icon color", () => {
  expect(alertStyles.text).toContain("color: var(--alert-accent);");
  expect(alertStyles.text).toContain("min-height: var(--ui-control-regular);");
  expect(alertStyles.text).toContain("border-radius: var(--ui-radius-full);");
  expect(alertStyles.text).not.toContain("border-radius: 50%");

  expect(skeletonStyles.text).toContain("border-radius: var(--ui-radius-full);");
  expect(skeletonStyles.text).toContain("corner-shape: round;");
  expect(skeletonStyles.text).not.toContain("border-radius: 50%");
});

test("chart, mermaid, and json derive SVG radii and punctuation color from theme tokens", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    h(Chart, {
      type: "bar",
      title: "Spend",
      categories: ["A", "B"],
      series: [
        { id: "s1", label: "One", values: [1, 2] },
        { id: "s2", label: "Two", values: [2, 3] },
      ],
    }),
  );
  expect(html).not.toContain('rx="2"');
  expect(chartStyles.text).toContain("rx: min(2px, var(--ui-radius-xs));");

  expect(mermaidDiagramStyles.text).toContain("rx: var(--ui-radius-full);");
  expect(mermaidDiagramStyles.text).toContain("rx: var(--ui-radius-xs);");
  expect(mermaidDiagramStyles.text).not.toContain("rx: 50%");
  expect(mermaidDiagramStyles.text).not.toContain("rx: 4px");

  expect(jsonStyles.text).toContain("color: var(--code-highlight-punctuation);");
});

test("chat composer and attachments use radius.full, selectChevron, real borders, and opaque remove hover", () => {
  for (const sheet of [promptInputStyles.text, composerPanelStyles.text, attachmentsStyles.text]) {
    expect(sheet).not.toContain("border-radius: 50%");
    expect(sheet).toContain("border-radius: var(--ui-radius-full);");
  }
  expect(promptInputStyles.text).not.toContain("81858C");
  expect(promptInputStyles.text).toContain("background-image: var(--ui-glyph-select-chevron);");
  expect(promptInputStyles.text).toContain(
    "border: var(--ui-line-width) solid var(--ui-line-edge);",
  );
  expect(promptInputStyles.text).not.toContain("box-shadow: 0 0 0 var(--ui-line-width)");
  expect(promptInputStyles.text).not.toMatch(
    /:hover:not\(:disabled\):not\(:focus\)\)\s*\{\s*border-color:\s*transparent;/,
  );

  expect(composerPanelStyles.text).toContain(
    "border: var(--ui-line-width) solid var(--ui-line-edge);",
  );
  expect(composerPanelStyles.text).not.toContain("box-shadow: 0 0 0 var(--ui-line-width)");
  expect(composerPanelStyles.text).toContain("border-color: var(--ui-line-control);");

  expect(attachmentsStyles.text).toMatch(
    /background:\s*var\(--ui-action-primary-hover\);\s*color:\s*var\(--ui-action-on-primary\);/,
  );
  expect(attachmentsStyles.text).not.toMatch(
    /attachments-remove"[^}]*:hover\s*\{[^}]*var\(--ui-state-hover\)/,
  );
});
