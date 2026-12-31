import { expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createContext, defaultRuntime, useContext } from "../../src/index";
import * as rootSignals from "../../src/index";
import * as runtimeSignals from "../../src/runtime";
import * as signals from "../../src/signal";
import { I18nProvider, createI18n, t } from "../../src/i18n";
import { defaultRuntime as runtimeEntry, signal } from "../../src/runtime";
import { Fragment, jsx } from "../../src/jsx-runtime";
import { Fragment as developmentFragment, jsxDEV } from "../../src/jsx-dev-runtime";
import { defaultWebRenderer, renderToHtml } from "../../web/index";
import * as web from "../../web/index";

test("root, automatic JSX, development JSX and Web share the same runtime and context", () => {
  expect(runtimeEntry).toBe(defaultRuntime);
  expect(defaultWebRenderer.runtime).toBe(defaultRuntime);
  expect(rootSignals.getPartMeta).toBe(runtimeSignals.getPartMeta);
  expect("defineShadow" in rootSignals).toBe(false);
  expect("shadow" in rootSignals).toBe(false);
  expect("shadow" in runtimeSignals).toBe(false);
  expect(web.render).toBe(defaultWebRenderer.render);
  expect("mount" in web).toBe(false);
  expect("mount" in defaultWebRenderer).toBe(false);
  expect(developmentFragment).toBe(Fragment);
  const Value = createContext("outside");
  const Read = () => useContext(Value);
  const content = jsxDEV(Value.Provider, {
    value: "shared",
    children: jsx(Fragment, { children: signal(jsx(Read, {})) }),
  });
  expect(renderToHtml(content)).toBe("shared");
  expect(renderToHtml(jsx(Read, {}))).toBe("outside");
});

test("the signal entry shares reactive functions and dependency tracking with the runtime", () => {
  for (const name of ["signal", "batch", "derived", "mapSignal", "isSignal", "unwrap"] as const) {
    expect(signals[name]).toBe(rootSignals[name]);
    expect(signals[name]).toBe(runtimeSignals[name]);
  }
  const count = signals.signal(1);
  const doubled = runtimeSignals.derived(() => count.value * 2);
  const scope = rootSignals.createLifecycleScope(defaultRuntime);
  const values: number[] = [];
  scope.effect(() => {
    values.push(doubled.value);
  });
  signals.batch(() => {
    count.value = 2;
    count.value = 3;
  });
  expect(values).toEqual([2, 6]);
  scope.dispose();
  signals.batch(() => {
    count.value = 4;
  });
  expect(values).toEqual([2, 6]);
});

test("a plugin installed through the core entry applies to the default Web renderer", () => {
  const Original = () => "original";
  const remove = defaultRuntime.use({
    resolveComponent: ({ component }) => (component === Original ? () => "replacement" : undefined),
  });
  try {
    expect(renderToHtml(jsxDEV(Original, {}))).toBe("replacement");
  } finally {
    remove();
  }
  expect(renderToHtml(jsx(Original, {}))).toBe("original");
});

test("the i18n entry shares Context and reactive modules with the root and automatic JSX", async () => {
  const i18n = createI18n({ source: "en", locale: "fr", catalogs: { fr: { Posts: "Articles" } } });
  // A component created through the automatic JSX runtime reads the Provider of the i18n entry.
  const Label = () => jsx("span", { children: t("Posts") });
  const tree = (value: typeof i18n) => jsx(I18nProvider, { value, children: jsx(Label, {}) });
  expect(renderToHtml(tree(i18n))).toBe("<span>Articles</span>");
  expect(renderToHtml(jsx(Label, {}))).toBe("<span>Posts</span>");
  // Messages are root Signals: the root recognizes them and tracks them in a derived read.
  const message = i18n.t("Posts");
  expect(rootSignals.isSignal(message)).toBe(true);
  const seen: string[] = [];
  const stop = rootSignals
    .derived(() => message.value + "!")
    .subscribe((value) => seen.push(value));
  i18n.locale.value = "en";
  await new Promise<void>((resolve) => queueMicrotask(resolve));
  expect(seen).toEqual(["Posts!"]);
  stop();
  // The root Context API sees no i18n state, and the root does not export the i18n entry.
  expect("createI18n" in rootSignals).toBe(false);
  expect("t" in rootSignals).toBe(false);
});

test("the audit entry imports only the message parser, never the runtime, renderer or DOM", async () => {
  const importsOf = async (file: string): Promise<string[]> => {
    const text = await Bun.file(new URL(`../../src/${file}`, import.meta.url)).text();
    return [...text.matchAll(/(?:^|\n)\s*(?:import|export)\b[^;]*?from\s+["']([^"']+)["']/g)].map(
      (match) => match[1]!,
    );
  };
  expect(await importsOf("i18n-audit.ts")).toEqual(["./i18n-message"]);
  expect(await importsOf("i18n-message.ts")).toEqual([]);
  // The message parser is shared, not copied: the runtime entry imports the same module.
  expect(await importsOf("i18n.ts")).toContain("./i18n-message");
  // The audit works without a provider, a runtime or a DOM global.
  const audit = await import("../../src/i18n-audit");
  expect(audit.extractMessages('t("Posts")', "a.ts").messages.map((m) => m.source)).toEqual([
    "Posts",
  ]);
  expect(Object.keys(audit).sort()).toEqual([
    "CLOSEST_SIMILARITY",
    "auditCatalog",
    "extractMessages",
    "messageArguments",
  ]);
});

const distRoot = resolve(fileURLToPath(new URL("../../dist/", import.meta.url)));

/**
 * This suite intentionally evaluates the source and built copies side by side to compare their
 * identities. Clear the realm sentinel so that controlled dual load does not trip the guard.
 */
function allowBuiltCopyInTestRealm(): void {
  delete (globalThis as Record<symbol, unknown>)[Symbol.for("meowjsx.realm")];
}

type TestNode = {
  value: string;
  kind: "element" | "text" | "marker";
  parent: TestNode | null;
  children: TestNode[];
};

function createTestStrategy() {
  const make = (kind: TestNode["kind"], value: string): TestNode => ({
    kind,
    value,
    parent: null,
    children: [],
  });
  return {
    createElement: (value: string) => make("element", value),
    createText: (value: string) => make("text", value),
    createMarker: (value: string) => make("marker", value),
    getNextSibling: (node: TestNode) => {
      const siblings = node.parent?.children ?? [];
      return siblings[siblings.indexOf(node) + 1] ?? null;
    },
    insert(parent: TestNode, node: TestNode, before?: TestNode | null) {
      parent.children.splice(
        before ? parent.children.indexOf(before) : parent.children.length,
        0,
        node,
      );
      node.parent = parent;
    },
    remove(node: TestNode) {
      if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1);
      node.parent = null;
    },
    setProperty() {},
  };
}

test("built entries share exact runtime and VNode helper identities and bind CreateContext.runtime", async () => {
  allowBuiltCopyInTestRealm();
  const [builtRoot, builtRuntime, builtJsx, builtJsxDev, builtWeb] = await Promise.all([
    import("../../dist/src/index.js"),
    import("../../dist/src/runtime.js"),
    import("../../dist/src/jsx-runtime.js"),
    import("../../dist/src/jsx-dev-runtime.js"),
    import("../../dist/web/index.js"),
  ]);

  expect(builtRuntime.defaultRuntime).toBe(builtRoot.defaultRuntime);
  expect(builtWeb.defaultWebRenderer.runtime).toBe(builtRoot.defaultRuntime);
  expect(builtRoot.h).toBe(builtRuntime.h);
  expect(builtRoot.h).toBe(builtRoot.defaultRuntime.h);
  expect(builtRoot.raw).toBe(builtRuntime.raw);
  expect(builtRoot.raw).toBe(builtRoot.defaultRuntime.raw);
  expect(builtRoot.Fragment).toBe(builtRuntime.Fragment);
  expect(builtRoot.Fragment).toBe(builtRoot.defaultRuntime.Fragment);
  expect(builtJsx.Fragment).toBe(builtRoot.Fragment);
  expect(builtJsxDev.Fragment).toBe(builtRoot.Fragment);
  expect(builtJsx.jsxs).toBe(builtJsx.jsx);
  expect(builtJsx.jsxDEV).toBe(builtJsx.jsx);
  expect(builtJsxDev.jsxDEV).toBe(builtJsx.jsx);

  const seenCreate: Array<{ type: unknown; runtime: unknown; context: unknown }> = [];
  const seenChained: Array<{ runtime: unknown; context: unknown }> = [];
  const seenRender: Array<{ runtime: unknown }> = [];
  const removePre = builtRuntime.useRuntime({
    enforce: "pre",
    create(context, next) {
      seenCreate.push({ type: context.type, runtime: context.runtime, context });
      return next(context);
    },
    render(context, next) {
      seenRender.push({ runtime: context.runtime });
      return next(context.vnode);
    },
  });
  const removePost = builtRoot.defaultRuntime.use({
    enforce: "post",
    create(context, next) {
      seenChained.push({ runtime: context.runtime, context });
      return next({
        ...context,
        props: { ...context.props, "data-hooked": "yes" },
      });
    },
  });

  try {
    const vnodes = [
      builtRoot.h("span", { id: "root-h" }, "a"),
      builtRuntime.h("span", { id: "runtime-h" }, "b"),
      builtRoot.defaultRuntime.h("span", { id: "default-h" }, "c"),
      builtJsx.jsx("span", { id: "jsx", children: "d" }),
      builtJsx.jsxs("span", { id: "jsxs", children: "e" }),
      builtJsxDev.jsxDEV("span", { id: "jsx-dev", children: "f" }),
    ];

    expect(seenCreate.map((entry) => entry.runtime)).toEqual([
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
    ]);
    expect(seenChained.map((entry) => entry.runtime)).toEqual([
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
      builtRoot.defaultRuntime,
    ]);
    // Passing the received context object to next preserves its exact identity.
    for (let i = 0; i < seenCreate.length; i += 1) {
      expect(seenChained[i]!.context).toBe(seenCreate[i]!.context);
    }
    for (const vnode of vnodes) {
      expect(vnode.props["data-hooked"]).toBe("yes");
    }

    // Web rendering invokes the render hook installed on defaultRuntime.
    expect(builtWeb.renderToHtml(builtJsx.jsx("em", { children: "ok" }))).toBe(
      '<em data-hooked="yes">ok</em>',
    );
    expect(seenRender.length).toBeGreaterThan(0);
    for (const entry of seenRender) {
      expect(entry.runtime).toBe(builtRoot.defaultRuntime);
    }
  } finally {
    removePost();
    removePre();
  }

  seenCreate.length = 0;
  const plain = builtRoot.h("span", { id: "plain" }, "x");
  const plainJsx = builtJsx.jsx("span", { id: "plain-jsx", children: "y" });
  expect(seenCreate).toEqual([]);
  expect(plain.props["data-hooked"]).toBeUndefined();
  expect(plainJsx.props["data-hooked"]).toBeUndefined();
});

test("built explicit runtimes stay isolated while recognizing built-in and cross-runtime Fragments", async () => {
  expect(typeof document).toBe("undefined");
  allowBuiltCopyInTestRealm();
  const [builtRoot, builtJsx] = await Promise.all([
    import("../../dist/src/index.js"),
    import("../../dist/src/jsx-runtime.js"),
  ]);

  const first = builtRoot.createRuntime();
  const second = builtRoot.createRuntime();

  expect(first.h).not.toBe(builtRoot.h);
  expect(first.raw).not.toBe(builtRoot.raw);
  expect(first.Fragment).not.toBe(builtRoot.Fragment);
  expect(second.h).not.toBe(first.h);
  expect(second.raw).not.toBe(first.raw);
  expect(second.Fragment).not.toBe(first.Fragment);

  const firstSeen: unknown[] = [];
  const defaultSeen: unknown[] = [];
  const removeFirst = first.use({
    create(context, next) {
      firstSeen.push(context.runtime);
      return next({ ...context, props: { ...context.props, "data-first": "1" } });
    },
  });
  const removeDefault = builtRoot.defaultRuntime.use({
    create(context, next) {
      defaultSeen.push(context.runtime);
      return next({ ...context, props: { ...context.props, "data-default": "1" } });
    },
  });

  try {
    const defaultNode = builtRoot.h("div", null, "d");
    const jsxNode = builtJsx.jsx("div", { children: "j" });
    const firstNode = first.h("div", null, "1");
    const secondNode = second.h("div", null, "2");

    expect(defaultSeen).toEqual([builtRoot.defaultRuntime, builtRoot.defaultRuntime]);
    expect(firstSeen).toEqual([first]);
    expect(defaultNode.props["data-default"]).toBe("1");
    expect(defaultNode.props["data-first"]).toBeUndefined();
    expect(jsxNode.props["data-default"]).toBe("1");
    expect(jsxNode.props["data-first"]).toBeUndefined();
    expect(firstNode.props["data-first"]).toBe("1");
    expect(firstNode.props["data-default"]).toBeUndefined();
    expect(secondNode.props["data-first"]).toBeUndefined();
    expect(secondNode.props["data-default"]).toBeUndefined();
  } finally {
    removeDefault();
    removeFirst();
  }

  // Cross-runtime Fragment recognition through createRenderer remains DOM-free.
  const semantics: Array<{ component: unknown; semantic: string | undefined }> = [];
  const renderer = first.createRenderer(createTestStrategy(), {
    observer: {
      onComponent(instance) {
        semantics.push({ component: instance.component, semantic: instance.semantic });
      },
    },
  });
  const root = renderer.createElement("root");
  const mounted = renderer.render(
    builtRoot.h(
      builtRoot.Fragment,
      null,
      builtJsx.jsx(builtJsx.Fragment, { children: "a" }),
      second.h(second.Fragment, null, "b"),
      first.h(first.Fragment, null, "c"),
    ),
    root,
  );
  expect(semantics.map((entry) => entry.semantic)).toEqual([
    "fragment",
    "fragment",
    "fragment",
    "fragment",
  ]);
  expect(semantics[0]!.component).toBe(builtRoot.Fragment);
  // Siblings mount last to first.
  expect(semantics.slice(1).map((entry) => entry.component)).toEqual([
    first.Fragment,
    second.Fragment,
    builtJsx.Fragment,
  ]);
  expect(root.children.filter((node) => node.kind === "text").map((node) => node.value)).toEqual([
    "a",
    "b",
    "c",
  ]);
  mounted.unmount();
});

test("bundling h, JSX, or Fragment drops the generic renderer while createRenderer retains it", async () => {
  const indexPath = JSON.stringify(join(distRoot, "src/index.js"));
  const runtimePath = JSON.stringify(join(distRoot, "src/runtime.js"));
  const jsxPath = JSON.stringify(join(distRoot, "src/jsx-runtime.js"));
  const jsxDevPath = JSON.stringify(join(distRoot, "src/jsx-dev-runtime.js"));

  const forbidden = [
    "src/renderer.js",
    "src/runtime.js",
    "src/registry.js",
    "src/reactive.js",
    "src/style.js",
    "src/keyed.js",
    "src/abort.js",
    "src/lifecycle.js",
    "src/context.js",
  ];

  async function bundleInputs(source: string): Promise<Map<string, number>> {
    const dir = await mkdtemp(join(tmpdir(), "meowjsx-treeshake-"));
    try {
      const entry = join(dir, "consumer.js");
      await writeFile(entry, source + "\n");
      const result = await Bun.build({
        entrypoints: [entry],
        outdir: join(dir, "out"),
        target: "browser",
        format: "esm",
        minify: true,
        metafile: true,
      });
      if (!result.success) throw new Error(result.logs.map((log) => log.message).join("\n"));
      const inputs = new Map<string, number>();
      for (const output of Object.values(result.metafile!.outputs)) {
        for (const [input, info] of Object.entries(output.inputs)) {
          const normalized = input.replaceAll("\\", "/");
          inputs.set(normalized, (inputs.get(normalized) ?? 0) + info.bytesInOutput);
        }
      }
      return inputs;
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  function bytesFor(inputs: Map<string, number>, suffix: string): number {
    let total = 0;
    for (const [input, bytes] of inputs) {
      if (input.endsWith(suffix)) total += bytes;
    }
    return total;
  }

  const cases: Array<{ name: string; source: string }> = [
    {
      name: "root h and Fragment",
      source: `import { h, Fragment } from ${indexPath}; export const view = h(Fragment, null, h("span", null, "ok"));`,
    },
    {
      name: "runtime h, raw and Fragment",
      source: `import { h, raw, Fragment } from ${runtimePath}; export const view = h(Fragment, null, raw("span", null, "ok"));`,
    },
    {
      name: "jsx-runtime jsx, jsxs and Fragment",
      source: `import { jsx, jsxs, Fragment } from ${jsxPath}; export const view = jsxs(Fragment, { children: [jsx("span", { children: "a" }), jsx("em", { children: "b" })] });`,
    },
    {
      name: "jsx-dev-runtime jsxDEV and Fragment",
      source: `import { jsxDEV, Fragment } from ${jsxDevPath}; export const view = jsxDEV(Fragment, { children: jsxDEV("span", { children: "a" }) });`,
    },
  ];

  for (const item of cases) {
    const inputs = await bundleInputs(item.source);
    expect(
      bytesFor(inputs, "src/vnode.js"),
      `${item.name} should include src/vnode.js`,
    ).toBeGreaterThan(0);
    for (const module of forbidden) {
      expect(bytesFor(inputs, module), `${item.name} must drop ${module}`).toBe(0);
    }
  }

  // Positive control: a consumer using createRenderer must retain the generic renderer.
  const controlInputs = await bundleInputs(
    `import { createRuntime, h } from ${indexPath}; export const run = (s) => createRuntime().createRenderer(s).render(h("div", null, "ok"), s.createElement("root"));`,
  );
  expect(bytesFor(controlInputs, "src/renderer.js")).toBeGreaterThan(0);
  expect(bytesFor(controlInputs, "src/runtime.js")).toBeGreaterThan(0);

  // Importing only the DOM `render` export from meowjsx/web must drop the HTML serializer helpers.
  const webPath = JSON.stringify(join(distRoot, "web/index.js"));
  const domRenderInputs = await bundleInputs(
    `import { render } from ${webPath}; export { render };`,
  );
  expect(bytesFor(domRenderInputs, "web/strategy.js")).toBeGreaterThan(0);
  expect(bytesFor(domRenderInputs, "src/renderer.js")).toBeGreaterThan(0);
  expect(bytesFor(domRenderInputs, "web/html.js")).toBe(0);
  expect(bytesFor(domRenderInputs, "src/async.js")).toBe(0);

  // Positive control: importing renderToHtml must retain web/html.js.
  const htmlInputs = await bundleInputs(
    `import { renderToHtml } from ${webPath}; export { renderToHtml };`,
  );
  expect(bytesFor(htmlInputs, "web/html.js")).toBeGreaterThan(0);
});
