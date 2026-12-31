import { createRuntime, h, keyed } from "meowjsx";
import { batch, derived, signal, type WritableSignal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Markdown, Terminal } from "meowtail/content";
import { Reasoning } from "meowtail/chat";
import { createMeowtail } from "meowtail/registry";

const WARMUP = 5,
  ROUNDS = 25;
type Render = ReturnType<typeof createWebRenderer>["render"];
type Case = { update: (p: number) => void; verify: (p: number) => number; unmount: () => void };
const textOf = (el: Element | null) =>
  el ? ([...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE) ?? null) : null;
const pct = (values: number[], p: number) =>
  Number(
    [...values]
      .sort((a, b) => a - b)
      [Math.min(values.length - 1, Math.ceil((p / 100) * values.length) - 1)]!.toFixed(2),
  );
const assert = (ok: boolean, msg: string) => {
  if (!ok) throw new Error(msg);
};
const same = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

function measure(
  name: string,
  count: number,
  ops: number,
  setup: (host: Element, render: Render) => Case,
) {
  const host = document.getElementById("app")!;
  host.replaceChildren();
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const { update, verify, unmount } = setup(host, createWebRenderer(runtime).render);
  let step = 0;
  const runBatch = () => {
    for (let i = 0; i < ops; i++) update(++step & 1);
  };
  for (let r = 0; r < WARMUP; r++) runBatch();
  // Odd batch sizes put warmup and measurement on opposite final values.
  verify(step & 1);
  const samples: number[] = [];
  for (let r = 0; r < ROUNDS; r++) {
    const start = performance.now();
    runBatch();
    samples.push(((performance.now() - start) * 1000) / ops);
  }
  const reused = verify(step & 1);
  unmount();
  assert(host.childNodes.length === 0, `${name} (${count}) did not unmount cleanly`);
  return {
    case: name,
    count,
    rounds: ROUNDS,
    ops,
    unit: "us/op",
    median: pct(samples, 50),
    p95: pct(samples, 95),
    reused,
  };
}

const runDirect = (count: number) =>
  measure("direct-binding", count, 20_001, (host, render) => {
    const items = Array.from({ length: count }, (_, i) => {
      const id = String(i).padStart(3, "0");
      return { id, state: signal("init"), text: signal(`Item ${id} step init`) };
    });
    const target = items[count - 1]!,
      states = ["idle", "busy"] as const;
    const texts = [`Item ${target.id} step 0000`, `Item ${target.id} step 0001`] as const;
    const mounted = render(
      <div>
        {items.map((x) => (
          <div className="bench-item" data-state={x.state}>
            {x.text}
          </div>
        ))}
      </div>,
      host,
    );
    const read = () => {
      const els = [...host.querySelectorAll(".bench-item")];
      return { els, texts: els.map(textOf) };
    };
    const before = read();
    return {
      unmount: mounted.unmount,
      update: (p) =>
        batch(() => {
          target.state.value = states[p]!;
          target.text.value = texts[p]!;
        }),
      verify: (p) => {
        const after = read();
        assert(
          before.els.length === count &&
            after.els.length === count &&
            same(after.els, before.els) &&
            same(after.texts, before.texts),
          `direct-binding node reuse failed (${count})`,
        );
        assert(
          after.els[count - 1]?.getAttribute("data-state") === states[p] &&
            after.texts[count - 1]?.textContent === texts[p] &&
            after.els[0]?.getAttribute("data-state") === "init" &&
            after.texts[0]?.textContent === "Item 000 step init",
          "direct-binding final DOM mismatch",
        );
        return after.els.length;
      },
    };
  });

type KeyedRow = { readonly id: number; readonly label: string };

function runKeyedEdit(name: string, count: number, replaceAll: boolean) {
  return measure(name, count, 1_001, (host, render) => {
    const middle = Math.floor(count / 2);
    const initial: readonly KeyedRow[] = Array.from({ length: count }, (_, id) => ({
      id,
      label: `Item ${id} step 0`,
    }));
    const edited: readonly KeyedRow[] = initial.map((row, index) => {
      if (index === middle) return { ...row, label: `Item ${row.id} step 1` };
      return replaceAll ? { ...row } : row;
    });
    const values = [initial, edited] as const;
    const items = signal(initial);
    const mounted = render(
      <div>
        {keyed(
          items,
          (row) => row.id,
          (row) => (
            <div className="bench-item">{derived(() => row.value.label)}</div>
          ),
        )}
      </div>,
      host,
    );
    const read = () => {
      const els = [...host.querySelectorAll(".bench-item")];
      return { els, texts: els.map(textOf) };
    };
    const before = read();
    return {
      unmount: mounted.unmount,
      update: (p) =>
        batch(() => {
          items.value = values[p]!;
        }),
      verify: (p) => {
        const after = read();
        assert(
          before.els.length === count &&
            before.texts.every((node) => node !== null) &&
            same(after.els, before.els) &&
            same(after.texts, before.texts),
          `${name} node reuse failed (${count})`,
        );
        const expected = values[p]!;
        assert(
          after.texts[0]?.textContent === expected[0]!.label &&
            after.texts[middle]?.textContent === expected[middle]!.label &&
            after.texts[count - 1]?.textContent === expected[count - 1]!.label,
          `${name} final DOM mismatch (${count})`,
        );
        return after.els.length;
      },
    };
  });
}

type TailOptions = {
  label: string;
  slot: string;
  nested?: string;
  separator: string;
  ops: number;
  reuseTextNodes?: "all" | "except-last";
  mount: (text: WritableSignal<string>, host: Element, render: Render) => { unmount: () => void };
};

function runTail(name: string, count: number, options: TailOptions) {
  const { label, slot, nested, separator, ops, reuseTextNodes = "all", mount } = options;
  return measure(name, count, ops, (host, render) => {
    const prefix = `${Array.from(
      { length: count - 1 },
      (_, i) => `${label} ${String(i).padStart(3, "0")}: steady payload`,
    ).join(separator)}${separator}`;
    const last = String(count - 1).padStart(3, "0");
    const tails = [`${label} ${last}: tick 0000`, `${label} ${last}: tick 0001`] as const;
    const values = [`${prefix}${tails[0]}`, `${prefix}${tails[1]}`] as const;
    const text = signal(`${prefix}${label} ${last}: tick init`);
    const mounted = mount(text, host, render);
    const read = () => {
      const els = [...host.querySelectorAll(`[data-slot='${slot}']`)];
      const parts = nested ? els.map((el) => el.querySelector(`[data-slot='${nested}']`)) : [];
      return { els, parts, texts: (nested ? parts : els).map(textOf) };
    };
    const before = read();
    return {
      unmount: mounted.unmount,
      update: (p) =>
        batch(() => {
          text.value = values[p]!;
        }),
      verify: (p) => {
        const after = read();
        const reusedTexts =
          reuseTextNodes === "all"
            ? same(after.texts, before.texts)
            : same(after.texts.slice(0, -1), before.texts.slice(0, -1));
        assert(
          before.els.length === count &&
            after.els.length === count &&
            same(after.els, before.els) &&
            same(after.parts, before.parts) &&
            reusedTexts,
          `${name} node reuse failed (${count})`,
        );
        assert(
          after.texts[count - 1]?.textContent === tails[p] &&
            after.texts[0]?.textContent === `${label} 000: steady payload`,
          `${name} final DOM mismatch`,
        );
        return after.els.length;
      },
    };
  });
}

const runTerminal = (count: number) =>
  runTail("terminal-last-line", count, {
    label: "line",
    slot: "terminal-line",
    nested: "terminal-span",
    separator: "\n",
    ops: 1_001,
    mount: (text, host, render) => render(<Terminal output={text} maxLines={Infinity} />, host),
  });

const runReasoning = (count: number) =>
  runTail("reasoning-last-paragraph", count, {
    label: "paragraph",
    slot: "reasoning-text",
    separator: "\n\n",
    ops: 1_001,
    mount: (text, host, render) =>
      render(<Reasoning activity="Thinking" text={text} active />, host),
  });

const runMarkdown = (count: number) =>
  runTail("markdown-last-paragraph", count, {
    label: "paragraph",
    slot: "markdown-block",
    separator: "\n\n",
    ops: 101,
    reuseTextNodes: "except-last",
    mount: (text, host, render) => render(<Markdown text={text} streaming />, host),
  });

(globalThis as unknown as { __bench: () => unknown }).__bench = () =>
  [8, 128].flatMap((count) => [
    runDirect(count),
    runTerminal(count),
    runReasoning(count),
    runMarkdown(count),
    runKeyedEdit("keyed-array-edit", count, false),
    runKeyedEdit("keyed-array-edit-all-new-objects", count, true),
  ]);
