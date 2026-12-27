import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "../../src/index";
import { batch, derived, signal } from "../../src/signal";
import { createDomStrategy } from "../../web/strategy";

test.each([
  ["cold mount", 8],
  ["cold mount", 128],
  ["incremental binding", 8],
  ["incremental binding", 128],
] as const)("%s work at N=%i", async (scenario: string, size: number) => {
  const window = new Window();
  const document = window.document as unknown as Document;
  const root = document.createElement("main");
  const dom = createDomStrategy();
  const idle = { reads: 0, setups: 0, attrWrites: 0, textWrites: 0, treeWrites: 0 };
  const work = { ...idle };
  function count<Args extends unknown[], Result>(
    key: keyof typeof work,
    operation: (...args: Args) => Result,
  ) {
    return (...args: Args) => {
      work[key]++;
      return operation(...args);
    };
  }
  // Keep node creation local and count writes at the real DOM strategy boundary.
  const renderer = createRuntime().createRenderer({
    ...dom,
    createElement: (tag) => document.createElement(tag),
    createMarker: (kind) => document.createComment(kind),
    createText: (value) => document.createTextNode(value),
    setProperty: count("attrWrites", dom.setProperty),
    setText: count("textWrites", dom.setText!),
    insert: count("treeWrites", dom.insert),
    remove: count("treeWrites", dom.remove),
  });
  const index = Math.floor(size / 2);
  const source = signal(0);
  const cold = scenario === "cold mount";
  const rows = Array.from({ length: size }, (_, i) => {
    const input = i === index ? source : signal(0);
    const value = derived(() => {
      work.reads++;
      return String(input.value % 3);
    });
    if (cold) expect(value.value).toBe("0");
    return h(() => {
      work.setups++;
      return h("span", { "data-value": value }, value);
    }, {});
  });
  if (cold) expect(work.reads).toBe(size);
  const mounted = renderer.render(rows, root);
  let active = true;
  const update = async (first: number, last: number) => {
    Object.assign(work, idle);
    batch(() => {
      source.set(first);
      source.set(last);
    });
    await Promise.resolve();
  };
  try {
    await Promise.resolve();
    expect(work).toMatchObject({ reads: size, setups: size });
    if (cold) return;
    const element = root.children.item(index)!;
    const text = element.lastChild!;
    expect(text.nodeType).toBe(text.TEXT_NODE);
    await update(1, 2);
    expect(work).toEqual({ ...idle, reads: 1, attrWrites: 1, textWrites: 1 });
    expect(root.children.item(index) === element).toBe(true);
    expect(element.lastChild === text).toBe(true);
    expect(element.getAttribute("data-value")).toBe("2");
    expect(text.nodeValue).toBe("2");
    await update(3, 5);
    expect(work).toEqual({ ...idle, reads: 1 });
    active = false;
    mounted.unmount();
    expect(root.childNodes).toHaveLength(0);
    await update(6, 7);
    expect(work).toEqual(idle);
  } finally {
    if (active) mounted.unmount();
    window.close();
  }
});
