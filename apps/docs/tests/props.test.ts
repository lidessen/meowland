import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import {
  interfaceMembers,
  patternDefaults,
  readComponentProps,
  readPropsSource,
} from "meowbook/catalog";

describe("the props reader", () => {
  test("reads keyboard alternatives and keeps their tags out of the summary", () => {
    const components = new Map();
    readPropsSource(
      `/**
       * A button with choices.
       * @keyboard Enter, Space | Activate the default button.
       * @keyboardFrom MenuContent
       * @keyboard Shift+F10 | Open the action menu | keep the current item.
       */
       export function Example(props: ExampleProps) { return null; }`,
      new Map(),
      components,
    );
    expect(components.get("Example")).toMatchObject({
      summary: "A button with choices.",
      keyboardNotes: [
        { keys: ["Enter", "Space"], action: "Activate the default button." },
        "MenuContent",
        { keys: ["Shift+F10"], action: "Open the action menu | keep the current item." },
      ],
    });
  });

  test("omits props that the component explicitly rejects", async () => {
    const props = await readComponentProps(
      resolve(import.meta.dir, "../../../packages/meowtail/src"),
    );
    const popover = props.get("Popover")?.props.map(({ name }) => name);
    expect(popover).toContain("presentation");
    expect(popover).not.toContain("trigger");
    expect(popover).not.toContain("role");
  });

  test("reads members with their JSDoc, optional mark and one-line type", () => {
    const members = interfaceMembers(`
      title: Child;
      /** What the dot says; the words stay the source of truth. */
      state?: MaybeSignal<
        StatusDotState
      >;
      onSelect?(value: string): void;
      // A plain comment is not documentation.
      tone?: "quiet" | "loud";
    `);
    expect(members).toEqual([
      { name: "title", type: "Child", optional: false },
      {
        name: "state",
        type: "MaybeSignal< StatusDotState >",
        optional: true,
        description: "What the dot says; the words stay the source of truth.",
      },
      { name: "onSelect", type: "(value: string): void", optional: true },
      { name: "tone", type: '"quiet" | "loud"', optional: true },
    ]);
  });

  test("reads the defaults a destructuring pattern gives", () => {
    const defaults = patternDefaults(`title, state = "unknown", action = "Details", ...props`);
    expect([...defaults]).toEqual([
      ["state", '"unknown"'],
      ["action", '"Details"'],
    ]);
  });

  test("includes props from every object in a mode-discriminated union", async () => {
    const props = await readComponentProps(
      resolve(import.meta.dir, "../../../packages/meowtail/src"),
    );
    const tree = new Map(props.get("Tree")?.props.map((field) => [field.name, field]));
    expect(tree.get("mode")).toMatchObject({ type: '"single" | "multiple"', optional: true });
    expect(tree.get("value")).toMatchObject({
      type: "MaybeSignal<string | null> | MaybeSignal<readonly string[] | null>",
      optional: true,
    });
    expect(tree.get("onValueChange")?.type).toContain("ChangeDetails<TreeValueChangeReason>");
    const native = props.get("NativeSelect");
    expect(native?.extends).toEqual(["Props"]);
    expect(native?.props.find(({ name }) => name === "value")?.type).toContain("readonly string[]");
  });

  test("reads the shared props of a part that forwards its argument", async () => {
    const props = await readComponentProps(
      resolve(import.meta.dir, "../../../packages/meowtail/src"),
    );
    expect(props.get("ItemLeading")?.props.map(({ name }) => name)).toContain("render");
    expect(props.get("EntryLink")?.props.map(({ name }) => name)).toContain("render");
  });

  test("resolves controller methods and the literal reasons behind component aliases", async () => {
    const props = await readComponentProps(
      resolve(import.meta.dir, "../../../packages/meowtail/src"),
    );
    expect(props.get("Button")?.controller).toMatchObject({
      name: "ButtonController",
      members: [
        { name: "press", type: "(): boolean" },
        { name: "focus", type: "(): boolean" },
        { name: "isPending", type: "(): boolean" },
      ],
    });
    expect(props.get("Button")?.reasons).toEqual([
      { callback: "onAction", values: ["action-press", "imperative"] },
    ]);
    expect(
      props.get("Popover")?.reasons?.find(({ callback }) => callback === "onOpenChange")?.values,
    ).toContain("escape-key");
  });

  test("reads data bindings on a component and on its shared control", async () => {
    const props = await readComponentProps(
      resolve(import.meta.dir, "../../../packages/meowtail/src"),
    );
    expect(props.get("Button")?.dataAttributes).toEqual([
      "data-disabled",
      "data-error",
      "data-pending",
    ]);
    const textAttributes = ["data-disabled", "data-invalid", "data-readonly", "data-required"];
    expect(props.get("Input")?.dataAttributes).toEqual(textAttributes);
    expect(props.get("Textarea")?.dataAttributes).toEqual(textAttributes);
    expect(props.get("RadioGroup")?.dataAttributes).toEqual(textAttributes);
    expect(props.get("SegmentedControl")?.dataAttributes).toEqual(textAttributes);
    expect(props.get("Badge")?.dataAttributes).toEqual(["data-removable"]);
  });

  test("reads a named part alias from its shared implementation", async () => {
    const props = await readComponentProps(
      resolve(import.meta.dir, "../../../packages/meowtail/src"),
    );
    expect(props.get("SidebarMenuBadge")).toEqual(props.get("SidebarMenuBadge"));
    expect(props.get("SidebarMenuBadge")?.props.map(({ name }) => name)).toContain("render");
  });

  test("pairs an ordinary function declaration with its props interface and setup defaults", () => {
    const interfaces = new Map();
    const components = new Map();
    readPropsSource(
      `export interface CardProps extends Props, ThemedProps<typeof cardOptions> {
        /** Shown above the body. */
        title?: Child;
      }
      export function Card({ title = "Untitled", children }: CardProps, context: Context<typeof Card>) {
        return children;
      }
      Card.meta = { name: "card", parts: ["root"] } as const;`,
      interfaces,
      components,
    );
    expect(interfaces.get("CardProps")?.extends).toEqual([
      "Props",
      "ThemedProps<typeof cardOptions>",
    ]);
    expect(components.get("Card")?.propsName).toBe("CardProps");
    expect(components.get("Card")?.defaults.get("title")).toBe('"Untitled"');
  });
});
