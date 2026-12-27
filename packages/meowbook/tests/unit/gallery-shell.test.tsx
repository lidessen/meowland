import { expect, test } from "bun:test";
import { mountGallery } from "../../src/web/gallery-shell";
import { withDom } from "./dom-globals";

test("gallery reload preserves selected stage theme and custom viewport width", async () => {
  await withDom(
    [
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
    ],
    async (dom) => {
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
      const initialStage = document.querySelector<HTMLElement>("#gallery-stage")!;
      expect(initialStage).not.toBeNull();
      const initialThemeSelect =
        initialStage.querySelector<HTMLSelectElement>(".docs-block-theme")!;
      initialThemeSelect.value = "iris";
      initialThemeSelect.dispatchEvent(new Event("change"));

      const initialWin = initialStage.querySelector<HTMLElement>("[data-block-window]")!;
      initialWin.style.width = "540px";
      initialStage.dataset.viewport = "custom";
      initialStage.dispatchEvent(new CustomEvent<string>("stage-viewport", { detail: "custom" }));
      expect(dom.location.search).toContain("width=540");

      initialStage.querySelector<HTMLElement>('[data-block-action="reload"]')!.click();
      await new Promise<void>((resolve) => dom.setTimeout(resolve, 10));

      const reloadedStage = document.querySelector<HTMLElement>("#gallery-stage")!;
      expect(reloadedStage).not.toBe(initialStage);
      expect(reloadedStage.dataset.themeChoice).toBe("iris");
      expect(reloadedStage.querySelector<HTMLSelectElement>(".docs-block-theme")!.value).toBe(
        "iris",
      );
      expect(reloadedStage.querySelector("iframe")!.dataset.meowbookTheme).toBe("iris");
      expect(reloadedStage.dataset.viewport).toBe("custom");
      expect(reloadedStage.querySelector<HTMLSelectElement>(".docs-block-viewports")!.value).toBe(
        "custom",
      );
      expect(reloadedStage.querySelector<HTMLElement>("[data-block-window]")!.style.width).toBe(
        "540px",
      );

      mounted.unmount();
    },
    { url: "https://example.test/?story=button" },
  );
});
