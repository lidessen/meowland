import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Window } from "happy-dom";
import { describeJsonCatalog, JsonViewError, parseJsonView } from "meowjsx/json";
import { createMeowtailCatalog, createMeowtailControlsCatalog } from "meowtail/json";
import { mountJsonFilterControls } from "../fixtures/size-budget/json-controls";
import { mountJsonFilterFull } from "../fixtures/size-budget/json-full";

const repository = resolve(import.meta.dir, "../../../..");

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

test("the controls catalog contains only Button, Input, and Stack with shared identities", () => {
  const full = createMeowtailCatalog();
  const controls = createMeowtailControlsCatalog();
  expect([...full.keys()]).toEqual(["AssistantView", "Button", "Input", "Stack"]);
  expect([...controls.keys()]).toEqual(["Button", "Input", "Stack"]);
  for (const name of ["Button", "Input", "Stack"]) {
    expect(controls.get(name)).toBe(full.get(name));
    expect(createMeowtailControlsCatalog().get(name)).toBe(controls.get(name));
  }
  expect(createMeowtailCatalog().get("AssistantView")).toBe(full.get("AssistantView"));

  const description = JSON.stringify(describeJsonCatalog(controls));
  expect(description).toContain('"components":{"Button":');
  expect(description).toContain('"Input":');
  expect(description).toContain('"Stack":');
  expect(description).not.toContain("AssistantView");
  expect(description).not.toContain("Table");
  expect(description).not.toContain("Chart");
});

test("the controls catalog explicitly rejects AssistantView, Table, Chart, and unknown names", () => {
  const catalog = createMeowtailControlsCatalog();
  const reject = (node: unknown) => {
    try {
      parseJsonView(node, catalog);
    } catch (error) {
      expect(error).toBeInstanceOf(JsonViewError);
      expect((error as JsonViewError).code).toBe("unknown_component");
      return;
    }
    throw new Error("Expected the controls catalog to reject the component");
  };
  reject({ component: "AssistantView", props: { messages: [] } });
  reject({ component: "Table", props: { columns: [], rows: [] } });
  reject({ component: "Chart", props: { type: "line" } });
  reject({ component: "Unknown", props: {} });
});

async function verifyFilterPanel(mount: (root: HTMLElement) => () => void): Promise<void> {
  const ctx = createFixtureDom();
  try {
    const view = ctx.view as unknown as typeof globalThis;
    for (let cycle = 0; cycle < 2; cycle++) {
      const unmount = mount(ctx.root);
      expect(ctx.root.getAttribute("data-meowcss-theme")).toBe("meowtail");
      expect(ctx.document.head.querySelectorAll("style")).toHaveLength(1);

      ctx.document.dispatchEvent(new view.KeyboardEvent("keydown", { key: "Tab" }));
      expect(ctx.document.documentElement.getAttribute("data-meowtail-focus-modality")).toBe(
        "keyboard",
      );

      const panel = ctx.root.querySelector("[data-json-filter-panel]");
      expect(panel).not.toBeNull();
      expect(panel!.querySelectorAll("input")).toHaveLength(3);
      const query = panel!.querySelector<HTMLInputElement>('input[placeholder="Search tasks"]')!;
      const owner = panel!.querySelector<HTMLInputElement>('input[placeholder="Owner"]')!;
      const status = panel!.querySelector<HTMLInputElement>('input[placeholder="Status"]')!;
      const buttons = [...panel!.querySelectorAll<HTMLButtonElement>("button")];
      expect(buttons.map((button) => button.textContent)).toEqual(["Apply filter", "Reset"]);
      const outputs = [...panel!.querySelectorAll<HTMLOutputElement>("output")];
      expect(outputs).toHaveLength(1);
      expect(panel!.querySelector("[data-filter-count]")).toBeNull();
      const summary = panel!.querySelector<HTMLOutputElement>("[data-filter-summary]")!;
      expect(summary).toBe(outputs[0]!);
      const initialSummary =
        "3 matching tasks: Review billing export, Approve refund request, Archive old invoices";
      const expectSummary = (expected: string) => {
        expect(panel!.querySelectorAll("output")).toHaveLength(1);
        expect(panel!.querySelector("[data-filter-count]")).toBeNull();
        expect(summary.textContent).toBe(expected);
        expect(panel!.textContent).toBe(`Apply filterReset${expected}`);
      };
      expectSummary(initialSummary);

      query.value = "billing";
      query.dispatchEvent(new view.Event("input", { bubbles: true }));
      owner.value = "mina";
      owner.dispatchEvent(new view.Event("input", { bubbles: true }));
      status.value = "open";
      status.dispatchEvent(new view.Event("input", { bubbles: true }));
      await Promise.resolve();
      expectSummary(initialSummary);

      buttons[0]!.click();
      await Promise.resolve();
      expectSummary(
        '1 matching task for query="billing", owner="mina", status="open": Review billing export',
      );

      query.value = "nonexistent";
      query.dispatchEvent(new view.Event("input", { bubbles: true }));
      buttons[0]!.click();
      await Promise.resolve();
      expectSummary('0 matching tasks for query="nonexistent", owner="mina", status="open"');

      buttons[1]!.click();
      await Promise.resolve();
      expect(query.value).toBe("");
      expect(owner.value).toBe("");
      expect(status.value).toBe("all");
      expectSummary(initialSummary);

      unmount();
      expect(ctx.root.innerHTML).toBe("");
      expect(ctx.root.hasAttribute("data-meowcss-theme")).toBe(false);
      expect(ctx.document.head.querySelectorAll("style")).toHaveLength(0);
      expect(ctx.document.documentElement.hasAttribute("data-meowtail-focus-modality")).toBe(false);
    }
    expect(ctx.errors).toEqual([]);
    expect(ctx.unhandled).toEqual([]);
  } finally {
    ctx.restore();
  }
}

test("the full-catalog JSON filter panel binds controls, runs actions, and cleans up", async () => {
  await verifyFilterPanel(mountJsonFilterFull);
});

test("the controls-catalog JSON filter panel binds controls, runs actions, and cleans up", async () => {
  await verifyFilterPanel(mountJsonFilterControls);
});

async function bundleEntry(
  specifier: string,
  names: readonly string[],
): Promise<{ inputs: string[]; output: string }> {
  const directory = await mkdtemp(join(tmpdir(), "meowtail-json-controls-"));
  const entry = join(directory, "entry.ts");
  const path = Bun.resolveSync(specifier, repository);
  await Bun.write(
    entry,
    `import { ${names.join(", ")} } from ${JSON.stringify(path)};\nconsole.log(${names.join(", ")});\n`,
  );
  try {
    const result = await Bun.build({
      entrypoints: [entry],
      format: "esm",
      target: "browser",
      splitting: true,
      metafile: true,
    });
    if (!result.success) throw new Error(result.logs.map((log) => log.message).join("\n"));
    const metafile = result.metafile;
    if (!metafile) throw new Error("Bun.build did not return a metafile");
    const inputs = Object.keys(metafile.inputs).map((input) => input.replaceAll("\\", "/"));
    const output = (await Promise.all(result.outputs.map((chunk) => chunk.text()))).join("\n");
    return { inputs, output };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("the controls catalog tree-shakes chat, marked, and syntax highlighting out", async () => {
  const forbiddenInputs = [
    /\/chat\//,
    /\/definitions\/assistant[./]/,
    /\/schemas[./]/,
    /node_modules\/marked\//,
    /shiki/i,
    /syntax-highlight/i,
  ];
  const controls = await bundleEntry("meowtail/json", ["createMeowtailControlsCatalog"]);
  expect(controls.inputs.length).toBeGreaterThan(0);
  expect(controls.inputs.some((input) => input.endsWith("/json/controls.js"))).toBe(true);
  expect(controls.inputs.some((input) => input.endsWith("/json/definitions/button.js"))).toBe(true);
  expect(controls.inputs.filter((input) => forbiddenInputs.some((hit) => hit.test(input)))).toEqual(
    [],
  );
  for (const marker of ["assistant-view", "AssistantView", "marked", "shiki"]) {
    expect(controls.output).not.toContain(marker);
  }

  // Positive control: the full catalog does include the Assistant, Markdown, and highlighter.
  const full = await bundleEntry("meowtail/json", ["createMeowtailCatalog"]);
  expect(full.inputs.some((input) => /\/chat\/assistant/.test(input))).toBe(true);
  expect(full.inputs.some((input) => /\/definitions\/assistant[./]/.test(input))).toBe(true);
  expect(full.inputs.some((input) => /node_modules\/marked\//.test(input))).toBe(true);
  expect(full.inputs.some((input) => /shiki/i.test(input))).toBe(true);
  expect(full.output).toContain("assistant-view");
});
