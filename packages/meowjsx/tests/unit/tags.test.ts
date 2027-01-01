import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { h, keyed, raw, signal, type Child, type Component, type VNode } from "../../src/index";
import { tag, tagged, tags } from "../../src/tags";
import { renderToHtml } from "../../web/index";

function propsOf(vnode: VNode): Record<string, unknown> {
  return vnode.props as Record<string, unknown>;
}

test("tags creates host VNodes through a Proxy and caches each element helper", () => {
  expect(tags.div).toBe(tags.div);
  expect(tags.span).toBe(tags.span);
  expect(tags.div).not.toBe(tags.span);
  expect("div" in tags).toBe(true);
  expect("svg" in tags).toBe(true);
  expect(Symbol.iterator in tags).toBe(false);
  expect(tags.div({ id: "main", className: "card" }, "hello").type).toBe("div");
  expect(tags.svg({ viewBox: "0 0 10 10" }, tags.circle({ cx: 5 })).type).toBe("svg");
  expect(tags.article).toBe(tags.article);
  expect((tags as unknown as Record<symbol, unknown>)[Symbol.toStringTag]).toBeUndefined();
  expect(renderToHtml(tags.div({ id: "app" }, tags.span("hi")))).toBe(
    '<div id="app"><span>hi</span></div>',
  );
  expect(renderToHtml(tags.section(tags.h1("Title"), tags.p("Body")))).toBe(
    "<section><h1>Title</h1><p>Body</p></section>",
  );
});

test("tags treats only plain props objects as props and spreads them", () => {
  const props = { id: "main", className: "card", title: "hi" };
  const node = tags.div(props, "child");
  expect(node.type).toBe("div");
  expect(propsOf(node)).toMatchObject({ id: "main", className: "card", title: "hi" });
  expect(propsOf(node).children).toBe("child");

  const nullPrototypeProps = Object.create(null) as Record<string, unknown>;
  nullPrototypeProps.id = "bare";
  const bare = tags.div(nullPrototypeProps, "child");
  expect(propsOf(bare).id).toBe("bare");
  expect(propsOf(bare).children).toBe("child");

  // Signals as prop values stay props; only the props object itself is shape-checked.
  const title = signal("dynamic");
  const bound = tags.div({ title }, "body");
  expect(propsOf(bound).title).toBe(title);
  expect(propsOf(bound).children).toBe("body");
});

test("tags never mistakes a SignalLike or child node for props", () => {
  const window = new Window();
  try {
    const signalValue = signal("active");
    const externalSignal = { value: "active", subscribe: () => () => {} };
    const vnode = h("span", null, "child");
    const rawVnode = raw("span", null, "raw");
    const keyedChild = keyed(
      signal([1, 2]),
      (item) => item,
      (item) => String(item),
    );
    const arrayChild = [h("span", null, "a"), "b"];
    const element = window.document.createElement("div");
    const textNode = window.document.createTextNode("text");
    class Box {
      readonly label = "box";
    }
    const instance = new Box();
    const handler = () => "child";

    const cases: Array<[string, unknown]> = [
      ["string", "text"],
      ["number", 42],
      ["boolean", true],
      ["symbol", Symbol("child")],
      ["bigint", 10n],
      ["function", handler],
      ["null", null],
      ["undefined", undefined],
      ["Signal", signalValue],
      ["external SignalLike", externalSignal],
      ["VNode", vnode],
      ["raw VNode", rawVnode],
      ["keyed child", keyedChild],
      ["array", arrayChild],
      ["DOM element", element],
      ["DOM text node", textNode],
      ["class instance", instance],
    ];

    for (const [name, value] of cases) {
      const node = tags.div(value as Child);
      const props = propsOf(node);
      expect(Object.keys(props), name).toEqual(["children"]);
      expect(props.children, name).toBe(value);
      expect(props.value, name).toBeUndefined();
      expect(props.subscribe, name).toBeUndefined();
      expect(props.type, name).toBeUndefined();
      expect(props.items, name).toBeUndefined();
      expect(props.nodeType, name).toBeUndefined();
      expect(props.label, name).toBeUndefined();
    }
  } finally {
    window.close();
  }
});

test("tags keeps null and undefined out of props detection", () => {
  const withNull = tags.div(null, "child");
  expect(propsOf(withNull).children).toEqual([null, "child"]);
  const withUndefined = tags.div(undefined, "child");
  expect(propsOf(withUndefined).children).toEqual([undefined, "child"]);
  const onlyNull = tags.div(null);
  expect(propsOf(onlyNull).children).toBeNull();
});

test("tag wraps a component with optional props and the same child detection", () => {
  function Card(props: { readonly className?: string; readonly children?: Child }) {
    return h("section", { className: props.className }, props.children);
  }
  const card = tag(Card);
  expect(renderToHtml(card({ className: "panel" }, "body"))).toBe(
    '<section class="panel">body</section>',
  );
  expect(renderToHtml(card("body"))).toBe("<section>body</section>");
  expect(renderToHtml(card(h("em", null, "node")))).toBe("<section><em>node</em></section>");
  expect(renderToHtml(card(signal("dynamic")))).toBe("<section>dynamic</section>");

  const externalSignal = { value: "bound", subscribe: () => () => {} };
  expect(renderToHtml(card(externalSignal))).toBe("<section>bound</section>");
  expect(renderToHtml(card(["a", "b"]))).toBe("<section>ab</section>");
  expect(renderToHtml(card(null, "after-null"))).toBe("<section>after-null</section>");

  const Plain: Component<{ readonly id?: string }> = (props) => h("div", { id: props.id });
  const plain = tag(Plain);
  expect(renderToHtml(plain({ id: "x" }))).toBe('<div id="x"></div>');
  expect(renderToHtml(plain())).toBe("<div></div>");
});

test("tagged wraps component namespaces into cached optional-props tags without breaking frozen objects", () => {
  function Panel(props: { readonly id?: string; readonly children?: Child }) {
    return h("section", { id: props.id }, props.children);
  }
  function Title(props: { readonly children?: Child }) {
    return h("h2", null, props.children);
  }
  const ns = Object.freeze({
    Panel,
    Title,
    VERSION: "1.0.0",
    [Symbol.toStringTag]: "PanelNS",
  });
  const ui = tagged(ns);
  expect(ui.Panel).toBe(ui.Panel);
  expect(ui.Panel).not.toBe(ui.Title);
  expect("Panel" in ui).toBe(true);
  expect("Missing" in ui).toBe(false);
  expect(ui.VERSION).toBe("1.0.0");
  expect((ui as unknown as Record<symbol, unknown>)[Symbol.toStringTag]).toBe("PanelNS");
  expect(renderToHtml(ui.Panel({ id: "p" }, ui.Title("Hello"), "World"))).toBe(
    '<section id="p"><h2>Hello</h2>World</section>',
  );
  expect(renderToHtml(ui.Panel(ui.Title("Nested")))).toBe("<section><h2>Nested</h2></section>");
});
