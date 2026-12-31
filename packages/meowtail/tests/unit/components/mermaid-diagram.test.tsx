import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import { createMeowtail } from "meowtail/registry";
import { MermaidDiagram, MermaidDiagramActions, MermaidDiagramTitle } from "meowtail/content";

test("server output shows the source as text and draws nothing", () => {
  const html = renderToHtmlWithRuntime(
    createRuntime({ plugins: [createMeowtail()] }),
    h(
      MermaidDiagram,
      { source: "flowchart LR\n  A[Draft] --> B[Publish]" },
      h(MermaidDiagramTitle, null, "Release flow"),
      h(MermaidDiagramActions, null),
    ),
  );
  expect(html).toContain('data-slot="mermaid-diagram-title">Release flow</span>');
  expect(html).toContain('data-slot="mermaid-diagram"');
  expect(html).toContain('data-source=""');
  expect(html).toMatch(/data-slot="mermaid-diagram-source"[^>]*>flowchart LR/);
  expect(html).toContain("A[Draft] --&gt; B[Publish]");
  expect(html).toMatch(
    /<p[^>]*hidden[^>]*data-slot="mermaid-diagram-error"|data-slot="mermaid-diagram-error"[^>]*hidden/,
  );
  expect(html).not.toContain('<svg class="pele');
  expect(html).toContain("Copy source");
});
