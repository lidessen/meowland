import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, type Child } from "meowjsx";
import { batch, signal, type Signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  ContextMenu,
  Dialog,
  Menu,
  Popover,
  Select,
  createContextMenuController,
  createDialogController,
  createMenuController,
  createPopoverController,
  createSelectController,
} from "../../../src/components";
import type { ChangeDetails } from "../../../src/shared/change-details";

function mount(view: Child) {
  const window = new Window();
  const document = window.document;
  const before = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "document", { value: document, configurable: true });
  const root = document.createElement("div");
  document.body.append(root);
  const live = createWebRenderer(createRuntime()).render(view, root as unknown as Element);
  return {
    escape: () => new window.KeyboardEvent("keydown", { key: "Escape" }) as unknown as Event,
    unmount() {
      try {
        live.unmount();
      } finally {
        if (before) Object.defineProperty(globalThis, "document", before);
        else Reflect.deleteProperty(globalThis, "document");
      }
    },
  };
}

type Controlled = {
  open: Signal<boolean>;
  onOpenChange(next: boolean, details: ChangeDetails<string>): void;
};

const cases = [
  {
    family: "Dialog",
    make: (props: Controlled) => {
      const controller = createDialogController();
      return { controller, view: <Dialog {...props} controller={controller} /> };
    },
    value: {},
  },
  {
    family: "Popover",
    make: (props: Controlled) => {
      const controller = createPopoverController();
      return { controller, view: <Popover {...props} controller={controller} /> };
    },
    value: {},
  },
  {
    family: "Select",
    make: (props: Controlled) => {
      const controller = createSelectController();
      return {
        controller,
        view: (
          <Select {...props} controller={controller} items={[{ value: "one", label: "One" }]} />
        ),
      };
    },
    value: { value: null },
  },
  {
    family: "Menu",
    make: (props: Controlled) => {
      const controller = createMenuController();
      return { controller, view: <Menu {...props} controller={controller} /> };
    },
    value: {},
  },
  {
    family: "ContextMenu",
    make: (props: Controlled) => {
      const controller = createContextMenuController();
      return { controller, view: <ContextMenu {...props} controller={controller} /> };
    },
    value: {},
  },
];

for (const { family, make, value } of cases) {
  test(`${family} keeps close details through a synchronous owner batch`, async () => {
    const open = signal(false);
    const { controller, view } = make({
      open,
      onOpenChange(next) {
        batch(() => {
          open.value = next;
        });
      },
    });
    const mounted = mount(view);
    try {
      const result = controller.open();
      expect(controller.setOpen(false, { reason: "escape-key", event: mounted.escape() })).toBe(
        true,
      );
      expect(await result).toEqual({ ...value, reason: "escape-key", source: "keyboard" });
    } finally {
      mounted.unmount();
    }
  });
}

test("Menu keeps deferred close details and a pre-aborted open leaves its session active", async () => {
  const open = signal(false);
  const controller = createMenuController();
  const mounted = mount(
    <Menu
      open={open}
      controller={controller}
      onOpenChange={(next, details) => {
        if (next) open.value = true;
        else if (details.reason === "imperative") details.cancel();
      }}
    />,
  );
  try {
    const observed: unknown[] = [];
    const result = controller.open();
    void result.then((value) => observed.push(value));
    expect(await controller.open({ signal: AbortSignal.abort() })).toEqual({
      reason: "abort",
      source: "programmatic",
    });
    expect(controller.close()).toBe(false);
    expect(controller.setOpen(false, { reason: "escape-key", event: mounted.escape() })).toBe(true);
    await Promise.resolve();
    expect(observed).toEqual([]);
    open.value = false;
    expect(await result).toEqual({ reason: "escape-key", source: "keyboard" });

    const later = controller.open();
    open.value = false;
    expect(await later).toEqual({ reason: "imperative", source: "programmatic" });
  } finally {
    mounted.unmount();
  }
});

test("Dialog returns deferred close data once and keeps it out of later sessions", async () => {
  const open = signal(false);
  let cancel = false;
  const controller = createDialogController();
  const mounted = mount(
    <Dialog
      controller={controller}
      open={open}
      onOpenChange={(next, details) => {
        if (next) open.value = true;
        else if (cancel) {
          batch(() => {
            open.value = false;
          });
          details.cancel();
        }
      }}
    />,
  );
  try {
    const observed: unknown[] = [];
    void controller.open().then((result) => observed.push(result));
    const result = { saved: true };
    expect(controller.close(result)).toBe(true);
    await Promise.resolve();
    expect(observed).toEqual([]);
    open.value = false;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(observed).toEqual([
      { reason: "imperative", source: "programmatic", returnValue: result },
    ]);

    cancel = true;
    const canceled = controller.open();
    expect(controller.close("canceled", { reason: "escape-key", event: mounted.escape() })).toBe(
      false,
    );
    const bareClose = { reason: "imperative", source: "programmatic" } as const;
    expect(await canceled).toEqual(bareClose);
    const external = controller.open();
    open.value = false;
    expect(await external).toEqual(bareClose);
  } finally {
    mounted.unmount();
  }
});

test("Popover protects the active session from aborted and reentrant open requests", async () => {
  const open = signal(false);
  let replacement: ReturnType<ReturnType<typeof createPopoverController>["open"]> | undefined;
  const controller = createPopoverController();
  const mounted = mount(
    <Popover
      controller={controller}
      open={open}
      onOpenChange={(next) => {
        if (next) open.value = true;
        else if (!replacement) replacement = controller.open();
      }}
    />,
  );
  try {
    const abortResult = { reason: "abort", source: "programmatic" } as const;
    const firstSignal = new AbortController();
    const first = controller.open({ signal: firstSignal.signal });
    expect(await controller.open({ signal: AbortSignal.abort() })).toEqual(abortResult);
    expect(controller.close("discarded")).toBe(true);
    expect(await first).toEqual(abortResult);
    expect(replacement).toBeDefined();
    firstSignal.abort();
    expect(open.value).toBe(true);
    open.value = false;
    expect(await replacement).toEqual({ reason: "imperative", source: "programmatic" });
  } finally {
    mounted.unmount();
  }
});
