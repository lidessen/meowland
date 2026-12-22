import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { mountGallery } from "../../src/web/gallery-shell";

test("gallery reload preserves selected stage theme and custom viewport width", async () => {
  const dom = new Window({
    url: "https://example.test/?story=button",
    settings: { disableIframePageLoading: true },
  });
  const globals = [
    "window",
    "document",
    "location",
    "history",
    "localStorage",
    "matchMedia",
    "CustomEvent",
    "Event",
    "PointerEvent",
    "MutationObserver",
    "ResizeObserver",
    "getComputedStyle",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "HTMLElement",
    "HTMLInputElement",
    "HTMLSelectElement",
    "HTMLAnchorElement",
    "HTMLIFrameElement",
    "Element",
    "Node",
  ] as const;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  for (const name of globals) {
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    const value = name === "window" ? dom : (dom as Record<string, unknown>)[name];
    if (value !== undefined) {
      Object.defineProperty(globalThis, name, {
        value: typeof value === "function" && name === "getComputedStyle" ? value.bind(dom) : value,
        configurable: true,
        writable: true,
      });
    }
  }
  const previousMatchMedia = Object.getOwnPropertyDescriptor(globalThis, "matchMedia");
  Object.defineProperty(globalThis, "matchMedia", {
    value: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
    configurable: true,
    writable: true,
  });

  try {
    const mounted = mountGallery({
      settings: {
        appearance: {
          themes: [
            { value: "standard", label: "Standard" },
            { value: "iris", label: "Iris" },
          ],
          liveTheme: true,
          themeStorageKey: "gallery-test-theme",
        },
      },
      manifest: Promise.resolve([
        {
          id: "button",
          title: "Button",
          file: "/stories/button.stories.tsx",
          exportName: "Button",
          line: 1,
          component: "Button",
          group: "Controls",
          description: "A button.",
        },
      ]),
    });

    await new Promise<void>((resolve) => dom.setTimeout(resolve, 10));
    const initialStage =
      dom.document.querySelector<import("happy-dom").HTMLElement>("#gallery-stage")!;
    expect(initialStage).not.toBeNull();
    const initialThemeSelect =
      initialStage.querySelector<import("happy-dom").HTMLSelectElement>(".docs-block-theme")!;
    initialThemeSelect.value = "iris";
    initialThemeSelect.dispatchEvent(new dom.Event("change"));

    const initialWin =
      initialStage.querySelector<import("happy-dom").HTMLElement>("[data-block-window]")!;
    initialWin.style.width = "540px";
    initialStage.dataset.viewport = "custom";
    initialStage.dispatchEvent(new dom.CustomEvent("stage-viewport", { detail: "custom" }));
    expect(dom.location.search).toContain("width=540");

    initialStage
      .querySelector<import("happy-dom").HTMLElement>('[data-block-action="reload"]')!
      .click();
    await new Promise<void>((resolve) => dom.setTimeout(resolve, 10));

    const reloadedStage =
      dom.document.querySelector<import("happy-dom").HTMLElement>("#gallery-stage")!;
    expect(reloadedStage).not.toBe(initialStage);
    expect(reloadedStage.dataset.themeChoice).toBe("iris");
    expect(
      reloadedStage.querySelector<import("happy-dom").HTMLSelectElement>(".docs-block-theme")!
        .value,
    ).toBe("iris");
    expect(reloadedStage.querySelector("iframe")!.dataset.meowbookTheme).toBe("iris");
    expect(reloadedStage.dataset.viewport).toBe("custom");
    expect(
      reloadedStage.querySelector<import("happy-dom").HTMLSelectElement>(".docs-block-viewports")!
        .value,
    ).toBe("custom");
    expect(
      reloadedStage.querySelector<import("happy-dom").HTMLElement>("[data-block-window]")!.style
        .width,
    ).toBe("540px");

    mounted.unmount();
  } finally {
    if (previousMatchMedia) Object.defineProperty(globalThis, "matchMedia", previousMatchMedia);
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
    await dom.happyDOM.close();
  }
});
