import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { PathLabel } from "../../../src/components/path-label";
import { Kbd } from "../../../src/components/kbd";
import { StatusDot } from "../../../src/components/status-dot";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "../../../src/components/hover-card";
import { createMeowtail } from "../../../src/registry/factory";

test("path label preserves POSIX and Windows names and never creates a link", () => {
  const web = createWebRenderer(createRuntime());
  for (const path of ["src/components/menu.tsx", "C:\\work\\menu.tsx", "menu.tsx"]) {
    const html = web.renderToHtml(<PathLabel path={path} />);
    expect(html).toContain(`title="${path}"`);
    expect(html).toContain(">menu.tsx</span>");
    expect(html).not.toContain("href=");
  }
});
test("shortcut keys preserve host platform labels and distinguish the separator", () => {
  const html = createWebRenderer(createRuntime({ plugins: [createMeowtail()] })).renderToHtml(
    <Kbd keys={["Ctrl", "+", "S"]} variant="tooltip" render={(props) => <label {...props} />} />,
  );
  expect(html).toMatch(/^<label[^>]*data-slot="kbd"/);
  expect(html).toContain('data-option-kbd-variant="tooltip"');
  expect(html).toContain('data-separator="true"');
  expect(html).toContain(">Ctrl</kbd>");
  expect(html).toContain(">S</kbd>");
});
test("state marks remain decorative and distinguish active motion from a completed step", () => {
  const web = createWebRenderer(createRuntime());
  const ongoing = web.renderToHtml(<StatusDot status="running" />);
  expect(ongoing).toContain('aria-hidden="true"');
  expect(ongoing).toContain('data-status="running"');
  expect(web.renderToHtml(<StatusDot status="success" variant="step" />)).toContain(
    'data-status="success"',
  );
});
test("hover card keeps owner content available and its accessible trigger initially closed", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <HoverCard disabled>
      <HoverCardTrigger render={(bindings) => <button {...bindings}>Preview</button>} />
      <HoverCardContent id="preview">{<p>Host content</p>}</HoverCardContent>
    </HoverCard>,
  );
  expect(html).toContain("Host content");
  expect(html).toContain('aria-controls="preview"');
  expect(html).toContain('aria-expanded="false"');
});
