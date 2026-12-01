import { expect, test } from "bun:test";
import { format } from "oxfmt";
import { interfaceMembers } from "../../../../apps/docs/props";
import {
  audit,
  auditComponent,
  controllerAllowlist,
  featureBooleanAllowlist,
  hasOnlyNativeProps,
  markupPropAllowlist,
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
  for (const name of ["Item", "ListRow", "ResourceLink", "Badge", "Tag", "Pill"]) {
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
    "ChatToolCall.collapsible",
    "CodeBlock.showLineNumbers",
  ]);
  const props = interfaceMembers("showLineNumbers?: boolean; collapsible?: boolean;");
  expect(auditComponent("code-block", "CodeBlock", "", props)).toEqual([
    { component: "code-block", kind: "feature-boolean", detail: "collapsible" },
  ]);
  expect(auditComponent("chat-tool-call", "ChatToolCall", "", props)).toEqual([
    { component: "chat-tool-call", kind: "feature-boolean", detail: "showLineNumbers" },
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
  expect(
    auditComponent("output-block", "OutputBlock", "", interfaceMembers("rows: Child[];")),
  ).toEqual([]);
});

test("the markup-prop allowlist is exactly the reviewed data and slot exceptions", () => {
  expect([...markupPropAllowlist].sort()).toEqual([
    "AssistantView.composerTrailing",
    "AssistantView.headerActions",
    "OutputBlock.rows",
    "WebBlock.answer",
  ]);
});
