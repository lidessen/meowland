import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "../../../src/components";
import { createMeowtail } from "../../../src/registry";
import { popoverStyles } from "../../../src/theme/components/popover.styles";
import { tooltipStyles } from "../../../src/theme/components/tooltip.styles";
import { createOverlayHost, OverlayHost } from "../../../src/internal/overlay-host";
import { Window } from "happy-dom";
import { signal, type Signal } from "meowjsx/signal";

test("static popover references follow custom sibling ids", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const html = createWebRenderer(runtime).renderToHtml(
    <Popover defaultOpen>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent id="actual-content" keepMounted>
        <PopoverTitle id="actual-title">Title</PopoverTitle>
        <PopoverDescription id="actual-description">Description</PopoverDescription>
      </PopoverContent>
    </Popover>,
  );
  expect(html).toContain('aria-controls="actual-content"');
  expect(html).toContain('aria-labelledby="actual-title"');
  expect(html).toContain('aria-describedby="actual-description"');
});

test("overlay hosts stay bound to their first mounted runtime", () => {
  const document = new Window().document;
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const previousElement = Object.getOwnPropertyDescriptor(globalThis, "HTMLElement");
  Object.defineProperty(globalThis, "HTMLElement", {
    value: document.defaultView!.HTMLElement,
    configurable: true,
  });
  Object.defineProperty(globalThis, "document", { value: document, configurable: true });
  try {
    const host = createOverlayHost();
    const runtime = createRuntime();
    const first = document.createElement("div");
    const second = document.createElement("div");
    document.body.append(first, second);
    const mounted = createWebRenderer(runtime).render(<OverlayHost host={host} />, first as never);
    expect(() =>
      createWebRenderer(runtime).render(<OverlayHost host={host} />, second as never),
    ).toThrow();
    mounted.unmount();
    const remounted = createWebRenderer(runtime).render(
      <OverlayHost host={host} />,
      first as never,
    );
    remounted.unmount();
    expect(() =>
      createWebRenderer(createRuntime()).render(<OverlayHost host={host} />, second as never),
    ).toThrow();
  } finally {
    if (previousElement) Object.defineProperty(globalThis, "HTMLElement", previousElement);
    else Reflect.deleteProperty(globalThis, "HTMLElement");
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

test("conflicting controlled and default visibility warns in development only", () => {
  const priorEnv = process.env.NODE_ENV;
  const priorWarn = console.warn;
  const warnings: string[] = [];
  console.warn = (...args) => {
    warnings.push(args.join(" "));
  };
  try {
    process.env.NODE_ENV = "development";
    const runtime = createRuntime();
    runtime.use(createMeowtail());
    createWebRenderer(runtime).renderToHtml(<Popover open={false} defaultOpen />);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("both open and defaultOpen");
    process.env.NODE_ENV = "production";
    createWebRenderer(runtime).renderToHtml(<Popover open={false} defaultOpen />);
    expect(warnings).toHaveLength(1);
  } finally {
    console.warn = priorWarn;
    if (priorEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = priorEnv;
  }
});

test("a controlled Signal warns only when defined ownership changes", async () => {
  const priorEnv = process.env.NODE_ENV;
  const priorWarn = console.warn;
  const previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const document = new Window().document;
  Object.defineProperty(globalThis, "document", { value: document, configurable: true });
  const warnings: string[] = [];
  console.warn = (...args) => {
    warnings.push(args.join(" "));
  };
  try {
    process.env.NODE_ENV = "development";
    const open = signal<boolean | undefined>(false);
    const root = document.createElement("div");
    document.body.append(root);
    const runtime = createRuntime();
    runtime.use(createMeowtail());
    const mounted = createWebRenderer(runtime).render(
      <Popover open={open as Signal<boolean>} />,
      root as never,
    );
    open.value = undefined;
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    open.value = true;
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    open.value = false;
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    expect(warnings).toHaveLength(2);
    mounted.unmount();
  } finally {
    console.warn = priorWarn;
    if (priorEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = priorEnv;
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});

test("popover and tooltip styles guard wrapping, dynamic origin, width cap, and forced colors", () => {
  expect(popoverStyles.text).toContain("overflow-wrap: anywhere;");
  expect(popoverStyles.text).toContain("transform-origin: var(--transform-origin, top center);");
  expect(popoverStyles.text).toContain("@media (forced-colors: active)");
  expect(tooltipStyles.text).toContain(
    "max-inline-size: min(30ch, var(--available-width, calc(100vw - 16px))) !important;",
  );
  expect(tooltipStyles.text).toContain("overflow-wrap: anywhere;");
  expect(tooltipStyles.text).toContain("@media (forced-colors: active)");
});
