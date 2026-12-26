import { createRuntime, h } from "meowjsx";
import { createJsonView, parseJsonView, type JsonCatalog } from "meowjsx/json";
import { derived, signal, type ReadableSignal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { applyTheme, mountStyles } from "meowcss/web";
import { createMeowtail } from "meowtail";
import { chatStyles, defineMeowtailTheme } from "meowtail/theme";
import { installFocusModality } from "meowtail/web";

const tasks = [
  { id: "task-1", title: "Review billing export", owner: "Mina", status: "open" },
  { id: "task-2", title: "Approve refund request", owner: "Alex", status: "open" },
  { id: "task-3", title: "Archive old invoices", owner: "Mina", status: "done" },
] as const;

interface TextChange {
  readonly value: string;
  readonly reason: string;
  readonly source: string;
}

const normalize = (value: string) => value.trim().toLowerCase();

const spec = {
  component: "Stack",
  props: { gap: "group" },
  children: [
    {
      component: "Input",
      props: {
        type: "search",
        value: { $binding: "query" },
        placeholder: "Search tasks",
        onValueChange: { $action: "query.change" },
      },
    },
    {
      component: "Input",
      props: {
        type: "text",
        value: { $binding: "owner" },
        placeholder: "Owner",
        onValueChange: { $action: "owner.change" },
      },
    },
    {
      component: "Input",
      props: {
        type: "text",
        value: { $binding: "status" },
        placeholder: "Status",
        onValueChange: { $action: "status.change" },
      },
    },
    {
      component: "Button",
      props: { onAction: { $action: "apply" } },
      children: "Apply filter",
    },
    {
      component: "Button",
      props: { variant: "quiet", onAction: { $action: "reset" } },
      children: "Reset",
    },
  ],
} as const;

/** The host supplies the JSON spec, live bindings and action handler for the same catalog. */
export function mountJsonFilterPanel(root: HTMLElement, catalog: JsonCatalog): () => void {
  const doc = root.ownerDocument;
  const theme = defineMeowtailTheme({ families: [chatStyles] });
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const web = createWebRenderer(runtime);
  const stopStyles = mountStyles(doc, theme.cssText);
  const stopTheme = applyTheme(root, theme);
  const stopFocus = installFocusModality(doc);

  const query = signal("");
  const owner = signal("");
  const status = signal("all");
  const applied = signal({ query: "", owner: "", status: "all" });
  const matches = derived(() => {
    const queryFilter = normalize(applied.value.query);
    const ownerFilter = normalize(applied.value.owner);
    const statusFilter = normalize(applied.value.status);
    return tasks.filter(
      (task) =>
        (!queryFilter || normalize(task.title).includes(queryFilter)) &&
        (!ownerFilter || normalize(task.owner).includes(ownerFilter)) &&
        (!statusFilter || statusFilter === "all" || task.status === statusFilter),
    );
  });
  const summary = derived(() => {
    const filters = [
      normalize(applied.value.query) ? `query="${applied.value.query.trim()}"` : undefined,
      normalize(applied.value.owner) ? `owner="${applied.value.owner.trim()}"` : undefined,
      normalize(applied.value.status) && normalize(applied.value.status) !== "all"
        ? `status="${applied.value.status.trim()}"`
        : undefined,
    ].filter(Boolean);
    const titles = matches.value.map((task) => task.title).join(", ");
    return (
      `${matches.value.length} matching task${matches.value.length === 1 ? "" : "s"}` +
      (filters.length ? ` for ${filters.join(", ")}` : "") +
      (titles ? `: ${titles}` : "")
    );
  });

  const change =
    (target: ReturnType<typeof signal<string>>) =>
    (...args: unknown[]) => {
      target.value = (args[0] as TextChange).value;
    };
  const bindings = new Map<string, ReadableSignal<unknown>>([
    ["query", query],
    ["owner", owner],
    ["status", status],
  ]);
  const actions = new Map<string, (...args: unknown[]) => unknown>([
    ["query.change", change(query)],
    ["owner.change", change(owner)],
    ["status.change", change(status)],
    [
      "apply",
      () => {
        applied.value = { query: query.value, owner: owner.value, status: status.value };
      },
    ],
    [
      "reset",
      () => {
        query.value = "";
        owner.value = "";
        status.value = "all";
        applied.value = { query: "", owner: "", status: "all" };
      },
    ],
  ]);

  try {
    const panel = createJsonView(parseJsonView(spec, catalog), { catalog, bindings, actions });
    const view = web.render(
      h(
        "div",
        { "data-json-filter-panel": "" },
        panel,
        h(
          "output",
          { "data-filter-count": "" },
          derived(() => String(matches.value.length)),
        ),
        h("output", { "data-filter-summary": "" }, summary),
      ),
      root,
    );

    return () => {
      view.unmount();
      stopFocus();
      stopTheme();
      stopStyles();
    };
  } catch (error) {
    stopFocus();
    stopTheme();
    stopStyles();
    throw error;
  }
}
