import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Disclosure, DisclosureSummary, createMeowtail } from "meowtail";

test("Disclosure retains native semantics and host slots through its stable part contract", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const web = createWebRenderer(runtime);
  const view = (
    <Disclosure open id="run-details" className="host" contentClassName="host-content">
      <p>Check results</p>
      <DisclosureSummary className="host-summary">Execution details</DisclosureSummary>
    </Disclosure>
  );
  const html = web.renderToHtml(view);
  expect(html).toContain("<details");
  expect(html).toContain(" open");
  expect(html).toContain('<summary class="host-summary"');
  expect(html).toContain('class="host-content"');
  expect(html).toContain('data-slot="disclosure-summary"');
  expect(html).toContain('id="run-details"');
  expect(html.indexOf("<summary")).toBeLessThan(html.indexOf("Check results"));
});

test("a disclosure without a summary part keeps native details valid", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Disclosure>
      <p>Body</p>
    </Disclosure>,
  );
  expect(html).toMatch(/<details[^>]*><summary[^>]*>/);
});
