import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { mountForm } from "../fixtures/size-budget/form";
import { mountFormGroups } from "../fixtures/size-budget/form-groups";
import { mountDashboard } from "../fixtures/size-budget/dashboard";
import { mountDashboardGroups } from "../fixtures/size-budget/dashboard-groups";
import { mountAgentSession } from "../fixtures/size-budget/agent-session";
import { mountDesktop } from "../fixtures/size-budget/desktop";

const DOM_GLOBALS = [
  "window",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "Element",
  "Node",
  "MutationObserver",
  "ResizeObserver",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
] as const;

interface FixtureRun {
  document: Document;
  root: HTMLElement;
  errors: unknown[][];
  unhandled: unknown[];
  view: Window;
  restore(): void;
}

function createFixtureDom(): FixtureRun {
  const win = new Window();
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const dom = win as unknown as Record<string, unknown>;
  for (const key of DOM_GLOBALS) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    const value =
      key === "window"
        ? win
        : key === "getComputedStyle"
          ? win.getComputedStyle.bind(win)
          : key === "requestAnimationFrame"
            ? win.requestAnimationFrame.bind(win)
            : key === "cancelAnimationFrame"
              ? win.cancelAnimationFrame.bind(win)
              : dom[key];
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }

  const errors: unknown[][] = [];
  const unhandled: unknown[] = [];
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    errors.push(args);
  };
  const onRejection = (reason: unknown) => {
    unhandled.push(reason);
  };
  const onException = (error: unknown) => {
    unhandled.push(error);
  };
  process.on("unhandledRejection", onRejection);
  process.on("uncaughtException", onException);

  const doc = win.document as unknown as Document;
  const root = doc.createElement("div");
  doc.body.append(root);

  return {
    document: doc,
    root,
    errors,
    unhandled,
    view: win,
    restore() {
      process.off("unhandledRejection", onRejection);
      process.off("uncaughtException", onException);
      console.error = originalError;
      root.remove();
      for (const [key, descriptor] of saved) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
      void win.close();
    },
  };
}

function verifyLifecycle<T>(
  mount: (root: HTMLElement) => () => void,
  checkMounted: (ctx: FixtureRun) => T | Promise<T>,
): Promise<T[]> {
  return (async () => {
    const results: T[] = [];
    const ctx = createFixtureDom();
    try {
      for (let cycle = 0; cycle < 2; cycle++) {
        const unmount = mount(ctx.root);
        expect(ctx.root.getAttribute("data-meowcss-theme")).toBe("meowtail");
        expect(ctx.document.head.querySelectorAll("style")).toHaveLength(1);
        expect(ctx.document.head.querySelector("style")?.textContent?.length).toBeGreaterThan(0);

        ctx.document.dispatchEvent(
          new (ctx.view as unknown as typeof globalThis).KeyboardEvent("keydown", { key: "Tab" }),
        );
        expect(ctx.document.documentElement.getAttribute("data-meowtail-focus-modality")).toBe(
          "keyboard",
        );

        results.push(await checkMounted(ctx));

        unmount();
        expect(ctx.root.innerHTML).toBe("");
        expect(ctx.root.hasAttribute("data-meowcss-theme")).toBe(false);
        expect(ctx.document.head.querySelectorAll("style")).toHaveLength(0);
        expect(ctx.document.documentElement.hasAttribute("data-meowtail-focus-modality")).toBe(
          false,
        );
      }
      expect(ctx.errors).toEqual([]);
      expect(ctx.unhandled).toEqual([]);
      return results;
    } finally {
      ctx.restore();
    }
  })();
}

interface MountedSnapshot {
  beforeInteraction: string;
  afterInteraction: string;
}

const normalizeElementIds = (html: string) =>
  html.replace(
    /\b(id|for|aria-[a-z]+)="([^"]*)"/g,
    (_, attribute: string, value: string) => `${attribute}="${value.replace(/-\d+/g, "-{id}")}"`,
  );

const snapshotRoot = (root: HTMLElement) => normalizeElementIds(root.innerHTML);

async function verifyFormMounted({ root }: FixtureRun): Promise<MountedSnapshot> {
  const beforeInteraction = snapshotRoot(root);
  expect(root.textContent).toContain("Workspace settings");
  expect(root.querySelector("form")).not.toBeNull();
  expect(root.querySelector('input[name="name"]')).not.toBeNull();
  expect(root.querySelector('input[name="email"]')).not.toBeNull();
  expect(root.querySelector('textarea[name="notes"]')).not.toBeNull();
  expect(root.querySelector('input[type="checkbox"][name="digest"]')).not.toBeNull();
  const submit = root.querySelector<HTMLButtonElement>('button[type="submit"]');
  expect(submit).not.toBeNull();
  submit!.click();
  await Promise.resolve();
  expect(root.textContent).toContain("Saved settings for Alex Morgan.");
  return { beforeInteraction, afterInteraction: snapshotRoot(root) };
}

async function verifyDashboardMounted({ root }: FixtureRun): Promise<MountedSnapshot> {
  const beforeInteraction = snapshotRoot(root);
  expect(root.textContent).toContain("Overview");
  expect(root.textContent).toContain("Orders and revenue for the last 30 days.");
  expect(root.textContent).toContain("$48,290");
  expect(root.textContent).toContain("Priya Nair");
  expect(root.textContent).toContain("Paid");
  const ordersTable = root.querySelector('table[aria-label="Recent orders"]');
  expect(ordersTable).not.toBeNull();
  expect(ordersTable!.querySelectorAll("tbody tr")).toHaveLength(2);
  const exportButton = root.querySelector<HTMLButtonElement>("button");
  expect(exportButton?.textContent).toContain("Export");
  exportButton!.click();
  await Promise.resolve();
  expect(root.textContent).toContain("Last 7 days.");
  return { beforeInteraction, afterInteraction: snapshotRoot(root) };
}

test("form consumer mounts, interacts, and unmounts cleanly", async () => {
  await verifyLifecycle(mountForm, verifyFormMounted);
});

test("form-groups consumer matches form and unmounts cleanly", async () => {
  const full = await verifyLifecycle(mountForm, verifyFormMounted);
  const grouped = await verifyLifecycle(mountFormGroups, verifyFormMounted);
  expect(grouped).toEqual(full);
});

test("dashboard consumer mounts, updates period, and unmounts cleanly", async () => {
  await verifyLifecycle(mountDashboard, verifyDashboardMounted);
});

test("dashboard-groups consumer matches dashboard and unmounts cleanly", async () => {
  const full = await verifyLifecycle(mountDashboard, verifyDashboardMounted);
  const grouped = await verifyLifecycle(mountDashboardGroups, verifyDashboardMounted);
  expect(grouped).toEqual(full);
});

test("agent-session consumer mounts and unmounts cleanly", async () => {
  await verifyLifecycle(mountAgentSession, ({ root }) => {
    expect(root.textContent).toContain("Build assistant");
    expect(root.textContent).toContain("Ready to inspect the build.");
    expect(root.querySelector('[role="status"]')?.textContent).toContain("Idle");
    expect(root.querySelector("textarea")).not.toBeNull();
  });
});

test("desktop consumer mounts and unmounts cleanly", async () => {
  await verifyLifecycle(mountDesktop, ({ root }) => {
    expect(root.textContent).toContain("Workspace");
    expect(root.textContent).toContain("Meowland");
    expect(root.textContent).toContain("Connected to local workspace.");
    expect(root.textContent).toContain("Home");
    expect(root.querySelector('input[type="search"]')).not.toBeNull();
    expect(root.querySelector("header")).not.toBeNull();
  });
});
