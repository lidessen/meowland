import { expect, test } from "bun:test";
import {
  createContext,
  createRuntime,
  derived,
  h,
  keyed,
  mapSignal,
  signal,
  useContext,
  type Context,
  type ReadableSignal,
} from "../../src/index";
import type { ObservedComponent, RenderStrategy } from "../../src/renderer";
import { renderToHtml } from "../../web/index";

type Node = {
  kind: "text" | "element" | "marker";
  value: string;
  parent: Node | null;
  children: Node[];
  props: Record<string, unknown>;
};
function fixture() {
  const moved: Node[] = [];
  const node = (kind: Node["kind"], value: string): Node => ({
    kind,
    value,
    parent: null,
    children: [],
    props: {},
  });
  const remove = (child: Node) => {
    if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
    child.parent = null;
  };
  const strategy: RenderStrategy<Node> = {
    createText: (value) => node("text", value),
    setText(child, value) {
      child.value = value;
    },
    createElement: (value) => node("element", value),
    createMarker: (value) => node("marker", value),
    getNextSibling: (child) =>
      child.parent?.children[child.parent.children.indexOf(child) + 1] ?? null,
    insert(parent, child, before = null) {
      if (child.parent) moved.push(child);
      remove(child);
      parent.children.splice(
        before ? parent.children.indexOf(before) : parent.children.length,
        0,
        child,
      );
      child.parent = parent;
    },
    remove,
    setProperty(child, name, value) {
      child.props[name] = value;
    },
  };
  return { strategy, moved, root: node("element", "root") };
}
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};
const text = (node: Node): string =>
  node.kind === "text" ? node.value : node.children.map(text).join("");
const elements = (node: Node) => node.children.filter((child) => child.kind === "element");
function externalSource<T>(initial: T) {
  let current = initial;
  let listener: ((value: T) => void) | undefined;
  const source: ReadableSignal<T> = {
    get value() {
      return current;
    },
    subscribe(next) {
      listener = next;
      return () => {
        listener = undefined;
      };
    },
  };
  return {
    source,
    emit(next: T) {
      current = next;
      listener?.(next);
    },
    isSubscribed: () => listener !== undefined,
  };
}

test("keyed rows retain their nodes, context, observation parents and local state", async () => {
  const { strategy, moved, root } = fixture();
  const Environment = createContext("outside");
  const items = signal([
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ]);
  const mounted: string[] = [],
    cleaned: string[] = [];
  const observed = new Set<ObservedComponent<Node>>();
  type RowProps = { item: ReadableSignal<{ id: string; label: string }> };
  function Row({ item }: RowProps, context: Context<typeof Row, RowProps>) {
    const id = item.value.id;
    mounted.push(id);
    context.onCleanup(() => {
      cleaned.push(id);
    });
    const environment = useContext(Environment);
    return h(
      "article",
      { id },
      mapSignal(item, (value) => environment + value.label),
    );
  }
  Row.meta = { name: "keyed-row", parts: [] } as const;
  const List = () =>
    keyed(
      items,
      (item) => item.id,
      (item) => h(Row, { item }),
    );
  const render = createRuntime().createRenderer(strategy, {
    observer: {
      onComponent: (item) => observed.add(item),
      onUnmount: (item) => observed.delete(item),
    },
  });
  const mount = render.render(h(Environment.Provider, { value: "scope:" }, h(List, {})), root);
  const [a, b] = elements(root);
  a!.props.open = true;
  const rowInstances = [...observed].filter((item) => item.component === Row);
  expect(rowInstances.every((item) => item.parent?.component === List)).toBe(true);
  moved.length = 0;
  items.value = [...items.value, { id: "c", label: "C" }];
  await flush();
  expect(moved).toHaveLength(0);
  items.value = [{ id: "x", label: "X" }, ...items.value, { id: "y", label: "Y" }];
  await flush();
  expect(moved).toHaveLength(0);
  expect(elements(root)[1]).toBe(a);
  items.value = [
    { id: "b", label: "B2" },
    { id: "a", label: "A" },
  ];
  await flush();
  expect(elements(root)).toEqual([b!, a!]);
  expect(a!.props.open).toBe(true);
  expect(text(root)).toBe("scope:B2scope:A");
  expect(rowInstances.every((item) => observed.has(item))).toBe(true);
  expect(mounted.filter((id) => id === "a")).toHaveLength(1);
  expect(cleaned.sort()).toEqual(["c", "x", "y"]);
  mount.unmount();
  expect(root.children).toHaveLength(0);
  expect(cleaned.sort()).toEqual(["a", "b", "c", "x", "y"]);
  expect(observed.size).toBe(0);
});

test("moving a keyed range includes live Signal and Promise output", async () => {
  const { strategy, root } = fixture();
  const items = signal(["a", "b"]);
  const content = signal({ a: "A", b: "B" });
  const child = keyed(
    items,
    (id) => id,
    (item) => [
      mapSignal(content, (value) => value[item.value as "a" | "b"]),
      Promise.resolve(item.value + "!"),
    ],
  );
  const mount = createRuntime().createRenderer(strategy).render(child, root);
  await flush();
  content.value = { a: "A2", b: "B2" };
  await flush();
  items.value = ["b", "a"];
  await flush();
  expect(text(root)).toBe("B2b!A2a!");
  mount.unmount();
  expect(root.children).toHaveLength(0);
});

test("duplicate keys and failed new mounts leave existing rows and values intact", async () => {
  const { strategy, root } = fixture();
  const items = signal([{ id: "a", label: "A" }]);
  const failures: unknown[] = [];
  const child = keyed(
    items,
    (item) => {
      if (item.id === "throw") throw new Error("key failed");
      return item.id;
    },
    (item) => {
      if (item.value.id === "broken") throw new Error("new row failed");
      return h(
        "p",
        {},
        mapSignal(item, (value) => value.label),
      );
    },
  );
  const mount = createRuntime()
    .createRenderer(strategy, { onError: (error) => failures.push(error) })
    .render(child, root);
  const original = elements(root)[0];
  items.value = [
    { id: "a", label: "changed" },
    { id: "a", label: "duplicate" },
    { id: "throw", label: "throw" },
  ];
  await flush();
  expect(text(root)).toBe("A");
  expect((failures[0] as Error).message).toContain("unique keys");
  items.value = [
    { id: "a", label: "changed" },
    { id: "broken", label: "broken" },
  ];
  await flush();
  expect(text(root)).toBe("A");
  expect(elements(root)).toEqual([original!]);
  expect(failures).toHaveLength(2);
  items.value = [{ id: "a", label: "accepted" }];
  await flush();
  expect(elements(root)[0]).toBe(original);
  expect(text(root)).toBe("accepted");
  mount.unmount();
});

test("keyed cleanup releases every row and its source subscription when a row cleanup fails", () => {
  const { strategy, root } = fixture();
  let subscriptions = 0;
  const source: ReadableSignal<readonly string[]> = {
    value: ["a", "b"],
    subscribe() {
      subscriptions++;
      return () => {
        subscriptions--;
      };
    },
  };
  const cleaned: string[] = [];
  type RowProps = { item: ReadableSignal<string> };
  function Row({ item }: RowProps, context: Context<typeof Row, RowProps>) {
    const id = item.value;
    context.onCleanup(() => {
      cleaned.push(id);
      if (id === "a") throw new Error("cleanup failed");
    });
    return h("p", {}, id);
  }
  Row.meta = { name: "cleanup-row", parts: [] } as const;
  const mount = createRuntime()
    .createRenderer(strategy)
    .render(
      keyed(
        source,
        (id) => id,
        (item) => h(Row, { item }),
      ),
      root,
    );
  expect(subscriptions).toBe(1);
  expect(() => mount.unmount()).toThrow("cleanup failed");
  expect(cleaned.sort()).toEqual(["a", "b"]);
  expect(subscriptions).toBe(0);
  expect(root.children).toHaveLength(0);
});

test("static keyed HTML uses the same context without subscribing and rejects invalid keys", () => {
  const Environment = createContext("outside");
  const Row = ({ item }: { item: ReadableSignal<string> }) => useContext(Environment) + item.value;
  const source: ReadableSignal<readonly string[]> = {
    value: ["a", "b"],
    subscribe() {
      throw new Error("HTML subscribed");
    },
  };
  expect(
    renderToHtml(
      h(
        Environment.Provider,
        { value: "inside:" },
        keyed(
          source,
          (id) => id,
          (item) => h(Row, { item }),
        ),
      ),
    ),
  ).toBe("inside:ainside:b");
  expect(() =>
    renderToHtml(
      keyed(
        [1, 2],
        () => Number.NaN,
        (item) => item.value,
      ),
    ),
  ).toThrow("finite number");
  const { strategy, root } = fixture();
  expect(() =>
    createRuntime()
      .createRenderer(strategy)
      .render(
        keyed(
          [1, 1],
          (id) => id,
          (item) => item.value,
        ),
        root,
      ),
  ).toThrow("unique keys");
  expect(root.children).toHaveLength(0);
});

test("re-entrant synchronous keyed updates during row cleanup settle on the latest value", async () => {
  const { strategy, root } = fixture();
  const external = externalSource<readonly string[]>(["a1", "b1", "c1"]);
  const errors: unknown[] = [];
  let triggered = false;
  type RowProps = { item: ReadableSignal<string> };
  function Row({ item }: RowProps, context: Context<typeof Row, RowProps>) {
    const key = item.value[0];
    context.onCleanup(() => {
      if (key === "b" && !triggered) {
        triggered = true;
        external.emit(["a3", "d3"]);
      }
    });
    return item;
  }
  const mount = createRuntime()
    .createRenderer(strategy, { onError: (error) => errors.push(error) })
    .render(
      keyed(
        external.source,
        (item) => item[0]!,
        (item) => h(Row, { item }),
      ),
      root,
    );
  external.emit(["a2", "x2", "c2"]);
  await flush();
  expect(triggered).toBe(true);
  expect(errors).toEqual([]);
  expect(text(root)).toBe("a3d3");
  mount.unmount();
  expect(external.isSubscribed()).toBe(false);
  external.emit(["e4"]);
  expect(root.children).toHaveLength(0);
});

test.each([8, 128])("keyed updates stay targeted (%i rows)", async (count) => {
  const { strategy, moved, root } = fixture();
  const counts = { computes: 0, keys: 0, siblingReads: 0 };
  const getNextSibling = strategy.getNextSibling;
  strategy.getNextSibling = (child) => {
    counts.siblingReads += 1;
    return getNextSibling(child);
  };
  const makeRow = (id: number, label = `${id}:`) => ({ id, label, note: signal("") });
  const items = signal(Array.from({ length: count }, (_, id) => makeRow(id)));
  const child = keyed(
    items,
    (item) => {
      counts.keys += 1;
      return item.id;
    },
    (item) =>
      h(
        "p",
        {},
        derived(() => {
          counts.computes += 1;
          return `${item.value.label}${item.value.note.value}`;
        }),
      ),
  );
  const mount = createRuntime().createRenderer(strategy).render(child, root);
  const initial = elements(root);
  const mid = count >> 1;
  const measure = async (update: () => void) => {
    moved.length = 0;
    counts.computes = 0;
    counts.keys = 0;
    counts.siblingReads = 0;
    update();
    await flush();
    return {
      computes: counts.computes,
      keys: counts.keys,
      siblingReads: counts.siblingReads,
      moved: moved.length,
    };
  };

  expect(
    await measure(() => {
      items.value = items.value.map((item, index) =>
        index === mid ? { ...item, label: "updated:" } : item,
      );
    }),
  ).toEqual({ computes: 1, keys: count, siblingReads: 0, moved: 0 });
  expect(elements(root)[mid]).toBe(initial[mid]);
  expect(text(elements(root)[mid]!)).toBe("updated:");

  const appended = await measure(() => {
    items.value = [...items.value, makeRow(count, "appended:")];
  });
  expect(appended).toMatchObject({ computes: 1, keys: count + 1, moved: 0 });
  expect(appended.siblingReads).toBeLessThanOrEqual(1);
  expect(text(elements(root)[count]!)).toBe("appended:");

  expect(
    await measure(() => {
      items.value = items.value.slice(0, count);
    }),
  ).toEqual({ computes: 0, keys: count, siblingReads: 0, moved: 0 });
  expect(elements(root)).toHaveLength(count);

  const swap = await measure(() => {
    const swapped = items.value.slice();
    [swapped[mid], swapped[mid + 1]] = [swapped[mid + 1]!, swapped[mid]!];
    items.value = swapped;
  });
  expect(swap).toMatchObject({ computes: 0, keys: count });
  expect(swap.siblingReads).toBeLessThan(8);
  expect(elements(root)[mid]).toBe(initial[mid + 1]);
  expect(elements(root)[mid + 1]).toBe(initial[mid]);

  expect(
    await measure(() => {
      items.value[mid]!.note.value = "!";
    }),
  ).toEqual({ computes: 1, keys: 0, siblingReads: 0, moved: 0 });
  expect(text(elements(root)[mid]!)).toBe(`${items.value[mid]!.label}!`);

  mount.unmount();
});

test("reused arrays and mutated keys replace the changed row", () => {
  const { strategy, root } = fixture();
  const list = [{ id: "a" }];
  const external = externalSource(list);
  const mount = createRuntime()
    .createRenderer(strategy)
    .render(
      keyed(
        external.source,
        (item) => item.id,
        (item) => h("p", {}, item.value.id),
      ),
      root,
    );
  const [first] = elements(root);
  list[0]!.id = "b";
  list.push({ id: "c" });
  external.emit(list);
  const [second] = elements(root);
  expect(second).not.toBe(first);
  expect(text(root)).toBe("bc");
  mount.unmount();
  expect(external.isSubscribed()).toBe(false);
});
