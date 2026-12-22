import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail";
import { Stage, LiveStage, StageSources, attachStage, type StageProps } from "meowbook/stage";

const props: StageProps = {
  id: "example",
  title: "Example",
  source: "/canvas.html?story=example&liveTheme=1",
  standalone: "/canvas.html?story=example",
  files: [
    { path: "src/example.tsx", source: "const first = 1;" },
    { path: "src/shared.ts", source: "export const second = 2;" },
  ],
  themes: [
    ["standard", "Standard"],
    ["iris", "Iris"],
  ],
  fitWidth: 1120,
  defer: true,
};
const renderer = () => createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));

test("stage SSR has linked tabs, source tree, deferred canvas and standalone address", () => {
  const html = renderer().renderToHtml(<Stage {...props} />);
  expect(html).toContain('data-meowbook-stage=""');
  expect(html).toContain('aria-controls="example-code-panel"');
  expect(html).toContain('aria-labelledby="example-code-tab"');
  expect(html).toContain('data-block-file="src/example.tsx"');
  expect(html).toContain('data-block-file="src/shared.ts" hidden');
  expect(html).toContain('data-meowbook-src="/canvas.html?story=example&amp;liveTheme=1"');
  expect(html).toContain('href="/canvas.html?story=example"');
  expect(html).toContain("export const second = 2;");
});

test("static stage supports width, drag, tabs, source selection, copy, reload and live appearance", async () => {
  const dom = new Window({
    url: "https://example.test",
    settings: { disableIframePageLoading: true },
  });
  try {
    const doc = dom.document;
    doc.body.innerHTML = renderer().renderToHtml(<Stage {...props} defer={false} />);
    const stage = doc.querySelector<import("happy-dom").HTMLElement>("[data-meowbook-stage]")!;
    const frame = stage.querySelector("iframe")!;
    const surface = frame.parentElement!;
    Object.defineProperty(surface, "clientWidth", { value: 896 });
    Object.defineProperty(stage.querySelector("[data-block-stage]"), "clientWidth", {
      value: 1000,
    });
    const handle = stage.querySelector<import("happy-dom").HTMLElement>("[data-block-handle]")!;
    const win = stage.querySelector<import("happy-dom").HTMLElement>("[data-block-window]")!;
    Object.defineProperty(win, "getBoundingClientRect", { value: () => ({ width: 390 }) });
    Object.defineProperty(handle, "setPointerCapture", { value: () => {} });
    let copied = "";
    Object.defineProperty(dom.navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          copied = text;
        },
      },
    });
    const stop = attachStage(stage as unknown as HTMLElement);
    expect(frame.style.transform).toBe("scale(0.8)");
    expect(frame.style.width).toBe("1120px");
    const select = stage.querySelector("select")!;
    const choose = (value: string) => {
      select.value = value;
      select.dispatchEvent(new dom.Event("change"));
    };
    choose("tablet");
    expect(win.style.width).toBe("768px");
    choose("mobile");
    expect(win.style.width).toBe("390px");
    choose("desktop");
    expect(win.style.width).toBe("");
    choose("fit");
    expect(frame.style.transform).toBe("scale(0.8)");
    handle.dispatchEvent(new dom.PointerEvent("pointerdown", { pointerId: 1, clientX: 100 }));
    handle.dispatchEvent(new dom.PointerEvent("pointermove", { pointerId: 1, clientX: 150 }));
    expect(win.style.width).toBe("490px");
    handle.dispatchEvent(new dom.PointerEvent("lostpointercapture", { pointerId: 1 }));
    expect(stage.hasAttribute("data-resizing")).toBe(false);
    stage.querySelector<import("happy-dom").HTMLElement>('[data-stage-tab="code"]')!.click();
    expect(stage.dataset.view).toBe("code");
    stage.querySelector<import("happy-dom").HTMLElement>('[data-tree-id="src/shared.ts"]')!.click();
    expect(stage.querySelector('[data-block-file="src/example.tsx"]')!.hasAttribute("hidden")).toBe(
      true,
    );
    expect(stage.querySelector('[data-block-file="src/shared.ts"]')!.hasAttribute("hidden")).toBe(
      false,
    );
    stage.querySelector<import("happy-dom").HTMLElement>('[data-block-action="copy"]')!.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(copied).toBe("export const second = 2;");
    const original = frame.src;
    doc.documentElement.dataset.meowbookTheme = "iris";
    doc.documentElement.dataset.meowcssColorScheme = "dark";
    await new Promise<void>((resolve) => dom.setTimeout(resolve, 0));
    expect(frame.dataset.meowbookTheme).toBe("iris");
    expect(frame.dataset.meowbookScheme).toBe("dark");
    expect(frame.src).toBe(original);
    stage
      .querySelector<import("happy-dom").HTMLElement>('[data-block-action="fullscreen"]')!
      .click();
    expect(stage.dataset.fullscreen).toBe("true");
    stage
      .querySelector<import("happy-dom").HTMLElement>('[data-block-action="exit-fullscreen"]')!
      .click();
    expect(stage.hasAttribute("data-fullscreen")).toBe(false);
    frame.setAttribute("data-meowbook-ready", "");
    stage.querySelector<import("happy-dom").HTMLElement>('[data-block-action="reload"]')!.click();
    expect(frame.hasAttribute("data-meowbook-ready")).toBe(false);
    expect(frame.src).toBe(original);
    stop();
    expect(stage.hasAttribute("data-block-ready")).toBe(false);
  } finally {
    await dom.happyDOM.close();
  }
});

test("live wrapper mounts the shared controller and releases it on unmount", async () => {
  const dom = new Window({
    url: "https://example.test",
    settings: { disableIframePageLoading: true },
  });
  const previous = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", {
    value: dom.document,
    configurable: true,
    writable: true,
  });
  try {
    const host = dom.document.createElement("div");
    dom.document.body.append(host);
    const mounted = renderer().render(<LiveStage {...props} />, host as unknown as HTMLElement);
    await Promise.resolve();
    const stage = host.querySelector<import("happy-dom").HTMLElement>("[data-meowbook-stage]")!;
    expect(stage.hasAttribute("data-block-ready")).toBe(true);
    stage.querySelector<import("happy-dom").HTMLElement>('[data-stage-tab="code"]')!.click();
    expect(stage.dataset.view).toBe("code");
    mounted.unmount();
    expect(stage.hasAttribute("data-block-ready")).toBe(false);
  } finally {
    if (previous) Object.defineProperty(globalThis, "document", previous);
    else Reflect.deleteProperty(globalThis, "document");
    await dom.happyDOM.close();
  }
});

test("deferred source selection and appearance preserve the frame URL until activation", async () => {
  const dom = new Window({
    url: "https://example.test",
    settings: { disableIframePageLoading: true },
  });
  try {
    const doc = dom.document;
    doc.body.innerHTML = renderer().renderToHtml(
      <div data-stage-defer="" hidden>
        <Stage {...props} sourceUrl="/source.html" />
      </div>,
    );
    const stage = doc.querySelector<import("happy-dom").HTMLElement>("[data-meowbook-stage]")!;
    const frame = stage.querySelector("iframe")!;
    let requests = 0;
    Object.defineProperty(dom, "fetch", {
      value: async () => {
        requests++;
        return new Response(renderer().renderToHtml(<StageSources files={props.files!} />));
      },
    });
    const stop = attachStage(stage as unknown as HTMLElement);
    const deferred = frame.getAttribute("data-meowbook-src");
    expect(deferred).toContain("story=example");
    doc.documentElement.dataset.meowbookTheme = "iris";
    await new Promise<void>((resolve) => dom.setTimeout(resolve, 0));
    expect(frame.getAttribute("data-meowbook-src")).toBe(deferred);
    expect(frame.getAttribute("src")).toBeNull();
    expect(frame.dataset.meowbookTheme).toBe("iris");
    stage.querySelector<import("happy-dom").HTMLElement>('[data-stage-tab="code"]')!.click();
    stage.querySelector<import("happy-dom").HTMLElement>('[data-tree-id="src/shared.ts"]')!.click();
    await new Promise<void>((resolve) => dom.setTimeout(resolve, 0));
    expect(requests).toBe(1);
    expect(stage.querySelector('[data-block-file="src/shared.ts"]')!.hasAttribute("hidden")).toBe(
      false,
    );
    stage.parentElement!.removeAttribute("hidden");
    stage.querySelector<import("happy-dom").HTMLElement>('[data-stage-tab="preview"]')!.click();
    expect(frame.getAttribute("data-meowbook-src")).toBeNull();
    expect(frame.src).toContain("story=example");
    stop();
  } finally {
    await dom.happyDOM.close();
  }
});
