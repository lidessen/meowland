import { expect, test } from "bun:test";
import { format } from "oxfmt";
import { interfaceMembers } from "../../../../apps/docs/props";
import {
  audit,
  auditComponent,
  auditSource,
  controllerAllowlist,
  featureBooleanAllowlist,
  hasOnlyNativeProps,
  literalCopyAllowlist,
  markupPropAllowlist,
  missingRetiredMarkers,
  retiredPropMarkers,
  statusMarkdown,
} from "../../../../scripts/contract-audit";
import baseline from "./contract-baseline.json";

test("v2 static findings do not grow beyond the mixed-family baseline", async () => {
  const current = await audit();
  expect(baseline.version).toBe(2);
  const known = new Set(baseline.violations.map((finding) => JSON.stringify(finding)));
  expect(current.violations.filter((finding) => !known.has(JSON.stringify(finding)))).toEqual([]);
});

test("the status matrix reflects the current audit", async () => {
  const path = new URL("../../CONTRACT-STATUS.md", import.meta.url);
  const status = await Bun.file(path).text();
  const generated = await format(path.pathname, statusMarkdown(await audit(), status));
  expect(generated.errors).toEqual([]);
  expect(generated.code).toBe(status);
});

test("the audit recognizes v2 legacy props, change signatures, state and liveness", () => {
  const props = interfaceMembers(`
    disabled?: boolean;
    open?: MaybeSignal<boolean>;
    href?: string;
    trigger: () => Child;
    onOpenChange?: (open: boolean) => void;
    onValueChange?: (value: string, details: ChangeDetails) => void;
  `);
  const findings = auditComponent(
    "example",
    "Example",
    "<div data-state={state} data-open={open} />",
    props,
  );
  expect(findings).toEqual([
    { component: "example", kind: "liveness", detail: "disabled" },
    { component: "example", kind: "retired-prop", detail: "href" },
    { component: "example", kind: "retired-prop", detail: "trigger" },
    { component: "example", kind: "change-details", detail: "onOpenChange" },
    { component: "example", kind: "legacy-state", detail: "data-state" },
  ]);
});

test("the audit permits presence attributes and Link href while identifying retired families", () => {
  expect(
    auditComponent(
      "link",
      "Link",
      "<a data-open={open} data-selected={selected} />",
      interfaceMembers("href?: string;"),
    ),
  ).toEqual([]);
  expect(auditComponent("add-button", "AddButton", "", [])).toEqual([
    { component: "add-button", kind: "retired-component", detail: "AddButton" },
  ]);
  expect(
    auditComponent("example", "Example", 'element.setAttribute("data-state", state)', []),
  ).toEqual([{ component: "example", kind: "legacy-state", detail: "data-state" }]);
});

test("parts using only shared element Props need no component-props interface", () => {
  expect(hasOnlyNativeProps("export function Part({ children, ...props }: Props) {")).toBe(true);
  expect(hasOnlyNativeProps("export function Part(props: Props, context: Context) {")).toBe(true);
  expect(hasOnlyNativeProps("export function Part(props: PartProps, context: Context) {")).toBe(
    false,
  );
});

test("a documented mount-fixed item identity is not treated as live state", () => {
  const props = interfaceMembers("/** Fixed for this item's mount. */ value: string;");
  expect(auditComponent("radio-group-item", "RadioGroupItem", "", props)).toEqual([]);
});

test("the catalog curation records existing overlapping components", async () => {
  const curation = await Bun.file(new URL("../../CATALOG-CURATION.md", import.meta.url)).text();
  for (const name of ["Item", "ResourceLink", "Badge", "Toggle"]) {
    expect(curation).toContain(`\`${name}\``);
  }
});

test("the audit rejects markup props, label strings and unlisted feature booleans", () => {
  const props = interfaceMembers(`
    title?: Child;
    actions?: MaybeSignal<Child>;
    avatar?: Child | null;
    icon?: IconName;
    label: string;
    searchable?: boolean;
    showLineNumbers?: MaybeSignal<boolean>;
    collapsible?: boolean;
  `);
  expect(auditComponent("example", "Example", "", props)).toEqual([
    { component: "example", kind: "markup-prop", detail: "title" },
    { component: "example", kind: "markup-prop", detail: "actions" },
    { component: "example", kind: "markup-prop", detail: "avatar" },
    { component: "example", kind: "label-prop", detail: "label" },
    { component: "example", kind: "feature-boolean", detail: "searchable" },
    { component: "example", kind: "feature-boolean", detail: "showLineNumbers" },
    { component: "example", kind: "feature-boolean", detail: "collapsible" },
  ]);
});

test("the feature-boolean allowlist is exactly the two reviewed exceptions", () => {
  expect([...featureBooleanAllowlist].sort()).toEqual([
    "CodeBlock.showLineNumbers",
    "Tool.collapsible",
  ]);
  const props = interfaceMembers("showLineNumbers?: boolean; collapsible?: boolean;");
  expect(auditComponent("code-block", "CodeBlock", "", props)).toEqual([
    { component: "code-block", kind: "feature-boolean", detail: "collapsible" },
  ]);
  expect(auditComponent("tool", "Tool", "", props)).toEqual([
    { component: "tool", kind: "feature-boolean", detail: "showLineNumbers" },
  ]);
});

test("a component with a change callback must export a controller or be allowlisted", () => {
  const props = interfaceMembers(
    "onValueChange?: (value: string, details: ChangeDetails) => void;",
  );
  expect(
    auditComponent("example", "Example", "", props, featureBooleanAllowlist, new Set()),
  ).toEqual([
    { component: "example", kind: "missing-controller", detail: "createExampleController" },
  ]);
  expect(
    auditComponent(
      "example",
      "Example",
      "",
      props,
      featureBooleanAllowlist,
      new Set(["createExampleController"]),
    ),
  ).toEqual([]);
  expect(
    auditComponent(
      "example",
      "Example",
      "",
      interfaceMembers("onSelect?: () => void;"),
      undefined,
      new Set(),
    ),
  ).toEqual([]);
  expect([...controllerAllowlist]).toEqual(["CredentialSource"]);
  expect(
    auditComponent("credential-source", "CredentialSource", "", props, undefined, new Set()),
  ).toEqual([]);
});

test("a change callback declared as a method must also take details", () => {
  const props = interfaceMembers(`
    onValueChange(value: string): void;
    onOpenChange: (open: boolean, details: ChangeDetails) => void;
  `);
  expect(auditComponent("example", "Example", "", props)).toEqual([
    { component: "example", kind: "change-details", detail: "onValueChange" },
  ]);
});

test("any prop typed Child is markup unless it is children, a function or allowlisted", () => {
  const props = interfaceMembers(`
    children?: Child;
    summary: Child;
    footer?: MaybeSignal<Child | undefined>;
    render?: (props: Props, state: State) => Child;
    renderPart?: (part: Part) => Child | undefined;
    rows: MaybeSignal<readonly Child[]>;
    text?: string;
  `);
  expect(auditComponent("example", "Example", "", props)).toEqual([
    { component: "example", kind: "markup-prop", detail: "summary" },
    { component: "example", kind: "markup-prop", detail: "footer" },
    { component: "example", kind: "markup-prop", detail: "rows" },
  ]);
  expect(auditComponent("terminal", "Terminal", "", interfaceMembers("rows: Child[];"))).toEqual(
    [],
  );
});

test("the markup-prop allowlist is exactly the reviewed data and slot exceptions", () => {
  expect([...markupPropAllowlist].sort()).toEqual([
    "AssistantView.composerTrailing",
    "AssistantView.headerActions",
    "Sources.answer",
    "Terminal.rows",
  ]);
});

test("the audit flags hand-written system attributes in component sources", () => {
  const source = `
    <span data-tone={tone} data-variant="card" data-active="" data-slot="x" data-option-card-variant="a" />
    const bindings = { "data-tone": tone, "data-option-badge-tone": "accent" };
    element.setAttribute("data-slot", "y");
    el.toggleAttribute("data-active", true);
  `;
  expect(auditSource(source).map(({ kind, detail }) => `${kind}:${detail}`)).toEqual([
    "reserved-attribute:data-tone",
    "reserved-attribute:data-variant",
    "reserved-attribute:data-active",
    "reserved-attribute:data-slot",
    "reserved-attribute:data-option-card-variant",
    "reserved-attribute:data-tone",
    "reserved-attribute:data-option-badge-tone",
    "reserved-attribute:data-slot",
    "reserved-attribute:data-active",
  ]);
});

test("the audit leaves contract attributes, selectors and reads alone", () => {
  const source = `
    <div data-open={open} data-status={status} data-pending={pending} data-current="" />
    const label = el.querySelector('[data-slot="menu-label"]');
    el.getAttribute("data-tone");
  `;
  expect(auditSource(source)).toEqual([]);
});

test("the audit rejects literal built-in copy and accepts labels", () => {
  const source = `
    <ul aria-label="Legend" />
    <pre aria-label={"Diagram source"} />
    <input placeholder="Search" title='Tip' />
    <button aria-label={\`Copy \${name}\`} />
    { "aria-label": "Notifications", "aria-roledescription": "carousel" }
    announcements.announce("Copied");
    announcements?.announce('Action failed.', "assertive");
  `;
  expect(auditSource(source).map(({ detail }) => detail)).toEqual([
    'aria-label: "Legend"',
    'aria-label: "Diagram source"',
    'placeholder: "Search"',
    "title: 'Tip'",
    "aria-label: `Copy ${name}`",
    'aria-label: "Notifications"',
    'aria-roledescription: "carousel"',
    'announce: "Copied"',
    "announce: 'Action failed.'",
  ]);
  const compliant = `
    <ul aria-label={derived(() => words.value.legend)} />
    <input placeholder={labels.placeholder} aria-label={props["aria-label"]} />
    announcements.announce(words.value.copied);
    const { placeholder = props.hint, size = "large" } = props;
  `;
  expect(auditSource(compliant)).toEqual([]);
});

test("the audit rejects fallbacks, defaults and JSX text that bypass labels", () => {
  const source = `
    <button>{children ?? "Close"}</button>
    "aria-label": props["aria-label"] ?? (direction > 0 ? "Increase" : "Decrease"),
    aria-label={removeLabel ?? "Remove"}
    "aria-label": props["aria-label"] ?? (props.owned ? undefined : "Current location"),
    const text = name ?? \`Remove \${name}\`;
    function Part({ title = "Tasks", "aria-label": name = "Message log" }) {}
    <NativeSelectOption value="stored">Enter an API key</NativeSelectOption>
    <summary>
      Show the middle lines
    </summary>
    <small>{"Saved API Key"}</small>
    return <Part children="Details" />;
  `;
  expect(
    auditSource(source)
      .filter(({ kind }) => kind === "literal-copy")
      .map(({ detail }) => detail),
  ).toEqual([
    'fallback: "Close"',
    'fallback: "Increase"',
    'fallback: "Decrease"',
    'fallback: "Remove"',
    'fallback: "Current location"',
    'fallback: "Remove ${name}"',
    'default: "Tasks"',
    'default: "Message log"',
    'text: "Enter an API key"',
    'text: "Show the middle lines"',
    'text: "Saved API Key"',
    'children: "Details"',
  ]);
  const compliant = `
    <button>{children ?? derived(() => unwrap(scope.labels)?.close ?? "Close")}</button>
    "aria-label": props["aria-label"] ?? derived(() => unwrap(labels)?.trigger ?? "Show suggestions"),
    return words.value?.remove?.(name) ?? \`Remove \${name}\`;
    const state = value === "ArrowUp" || value === "ArrowDown";
    const { size = "large" } = props;
    <Icon name="x" />
    <span>{value}</span>
    if (a > b && c < d) return;
  `;
  expect(auditSource(compliant)).toEqual([]);
});

test("the literal-copy allowlist is exactly the reviewed non-built-in copy", () => {
  expect([...literalCopyAllowlist]).toEqual([
    "src/components/markdown-blocks.ts|title|${escape(title)}",
  ]);
  const source = 'title="${escape(title)}"';
  expect(auditSource(source, "src/components/markdown-blocks.ts")).toEqual([]);
  expect(auditSource(source, "src/components/other.ts")).toHaveLength(1);
});

test("a retired prop must stay typed never on the symbol's props type", () => {
  const retired = { Part: ["tone", "hint"] };
  const body = "export function Part(props: PartProps) {";
  const marked = `export interface PartProps extends Props {
  /** Retired. */
  tone?: never;
  hint?: never;
  render?: () => Child;
}`;
  expect(missingRetiredMarkers("Part", body, [marked], retired)).toEqual([]);
  expect(
    missingRetiredMarkers("Part", body, [marked.replace("  hint?: never;\n", "")], retired),
  ).toEqual(["hint"]);
  expect(
    missingRetiredMarkers(
      "Part",
      body,
      ["export interface PartProps extends Props {\n  tone?: string;\n}"],
      retired,
    ),
  ).toEqual(["tone", "hint"]);
  // A props type the audit cannot find counts as unmarked rather than passing silently.
  expect(missingRetiredMarkers("Part", body, [], retired)).toEqual(["tone", "hint"]);
  expect(missingRetiredMarkers("Other", body, [], retired)).toEqual([]);
  expect(
    missingRetiredMarkers(
      "Part",
      "export function Part({ a, ...rest }: PartProps, context: Context) {",
      [marked],
      retired,
    ),
  ).toEqual([]);
});

test("every retired prop of the published release is marked in the current sources", async () => {
  expect(Object.keys(retiredPropMarkers).sort()).toEqual(["Chart", "ResourceCard"]);
  const current = await audit();
  expect(current.violations.filter((finding) => finding.kind === "retired-marker")).toEqual([]);
});

test("the audit rejects a viewport size query and keeps preference queries", () => {
  const found = (text: string) => auditSource(text).map((finding) => finding.kind);
  expect(found('const query = window.matchMedia("(max-width: 720px)");')).toEqual([
    "viewport-query",
  ]);
  expect(found("const query = matchMedia(`(min-height: ${size}px)`);")).toEqual(["viewport-query"]);
  expect(found('view.matchMedia("(prefers-reduced-motion: reduce)").matches')).toEqual([]);
  expect(found('view.matchMedia?.("(prefers-color-scheme: dark)")')).toEqual([]);
});
