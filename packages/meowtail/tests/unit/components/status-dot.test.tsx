import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { h, createRuntime } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { StatusDot, statusDotOptions } from "../../../src/components/status-dot";
import { createMeowtail } from "../../../src/registry/factory";

const runtime = createRuntime();
runtime.use(createMeowtail());
const { renderToHtml } = createWebRenderer(runtime);

test("status dots expose work status independently of variant", () => {
  for (const status of [
    "queued",
    "running",
    "waiting",
    "success",
    "returned",
    "warning",
    "error",
    "canceled",
    "idle",
    "unknown",
  ] as const) {
    const html = renderToHtml(<StatusDot status={status} />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain(`data-status="${status}"`);
    expect(html).not.toContain("data-option-status-dot-state");
  }
  for (const variant of statusDotOptions.axes.variant) {
    const html = renderToHtml(<StatusDot status="returned" variant={variant} />);
    expect(html).toContain(`data-option-status-dot-variant="${variant}"`);
    expect(html).toContain('data-status="returned"');
  }
  const halo = renderToHtml(<StatusDot status="running" halo size={10} />);
  expect(halo).toContain('data-halo="true"');
  expect(halo).toContain("--status-dot-size");
  expect(halo).toContain("10px");
});

test("status dot stays decorative by default and exposes an accessible name when supplied", () => {
  const decorative = renderToHtml(<StatusDot status="error" />);
  expect(decorative).toContain('aria-hidden="true"');
  expect(decorative).not.toContain("aria-label=");
  const named = renderToHtml(<StatusDot status="error" role="img" aria-label="Failed" />);
  expect(named).toContain('role="img"');
  expect(named).toContain('aria-label="Failed"');
  expect(named).toContain('data-status="error"');
  expect(named).not.toContain('aria-hidden="true"');
  const implicit = renderToHtml(<StatusDot status="success" aria-label="Succeeded" />);
  expect(implicit).toContain('role="img"');
  expect(implicit).not.toContain('aria-hidden="true"');
});

test("status dot updates a live work status without remounting", async () => {
  const dom = new Window();
  for (const key of ["document", "HTMLElement", "Element", "Node"]) {
    Object.defineProperty(globalThis, key, {
      value: (dom as unknown as Record<string, unknown>)[key],
      configurable: true,
    });
  }
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const status = signal<"returned" | "success">("returned");
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(
    <StatusDot status={status} variant="step" />,
    host,
  );
  const dot = host.querySelector('[data-slot="status-dot"]')!;
  expect(dot.getAttribute("data-status")).toBe("returned");
  status.value = "success";
  await Promise.resolve();
  expect(host.querySelector('[data-slot="status-dot"]')).toBe(dot);
  expect(dot.getAttribute("data-status")).toBe("success");
  mounted.unmount();
  host.remove();
  dom.close();
});
