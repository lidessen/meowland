import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../src/components";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

const savedGlobalKeys = [
  "window",
  "getComputedStyle",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "Element",
  "Node",
  "MutationObserver",
  "ResizeObserver",
] as const;

function withMounted(node: unknown, run: (host: HTMLElement) => Promise<void> | void) {
  const before = new Map(
    savedGlobalKeys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const mounted = mountComponent(node as never, runtime, { popover: true });
  return Promise.resolve()
    .then(() => run(mounted.host))
    .finally(async () => {
      mounted.unmount();
      // Let pending Floating UI measurements settle before restoring the DOM globals.
      await new Promise<void>((resolve) => setImmediate(resolve));
      for (const [key, descriptor] of before) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    });
}

function escapeOn(target: Element) {
  const view = target.ownerDocument.defaultView!;
  target.dispatchEvent(
    new view.KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
      composed: true,
    }),
  );
}

test("tooltip content stays a non-interactive hint", async () => {
  await withMounted(
    <Tooltip delay={0}>
      <TooltipTrigger>Help</TooltipTrigger>
      <TooltipContent>Supplemental hint</TooltipContent>
    </Tooltip>,
    (host) => {
      const tip = host.querySelector('[role="tooltip"]')!;
      expect(tip.tagName).toBe("SPAN");
      expect(tip.getAttribute("popover")).toBe("manual");
      expect(tip.hasAttribute("tabindex")).toBe(false);
      expect(tip.hasAttribute("aria-modal")).toBe(false);
    },
  );
});

test("Escape closes a hovered tooltip without stealing focus from an external input", async () => {
  let attempts = 0;
  await withMounted(
    <div>
      <input aria-label="Search" />
      <Tooltip
        delay={0}
        onDismissAttempt={() => {
          attempts++;
        }}
      >
        <TooltipTrigger>Help</TooltipTrigger>
        <TooltipContent>Supplemental hint</TooltipContent>
      </Tooltip>
    </div>,
    async (host) => {
      await Promise.resolve();
      const input = host.querySelector("input")!;
      const root = host.querySelector('[data-slot="tooltip"]')!;
      const tip = host.querySelector('[role="tooltip"]')!;
      const view = host.ownerDocument.defaultView!;

      input.focus();
      expect(host.ownerDocument.activeElement).toBe(input);

      root.dispatchEvent(new view.PointerEvent("pointerenter", { pointerType: "mouse" }));
      await Promise.resolve();
      expect(tip.hasAttribute("data-open")).toBe(true);

      escapeOn(input);
      await Promise.resolve();
      expect(tip.hasAttribute("data-open")).toBe(false);
      expect(host.ownerDocument.activeElement).toBe(input);
      expect(attempts).toBe(1);
    },
  );
});

test("Escape on a focused tooltip trigger closes the tooltip and keeps trigger focus", async () => {
  await withMounted(
    <Tooltip delay={0}>
      <TooltipTrigger>Help</TooltipTrigger>
      <TooltipContent>Supplemental hint</TooltipContent>
    </Tooltip>,
    async (host) => {
      await Promise.resolve();
      const trigger = host.querySelector("button")!;
      const tip = host.querySelector('[role="tooltip"]')!;

      trigger.focus();
      await Promise.resolve();
      expect(tip.hasAttribute("data-open")).toBe(true);
      expect(host.ownerDocument.activeElement).toBe(trigger);

      escapeOn(trigger);
      await Promise.resolve();
      expect(tip.hasAttribute("data-open")).toBe(false);
      expect(host.ownerDocument.activeElement).toBe(trigger);
    },
  );
});
