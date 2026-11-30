import { expect, test } from "bun:test";
import { format } from "oxfmt";
import { interfaceMembers } from "../../../../apps/docs/props";
import {
  audit,
  auditComponent,
  hasOnlyNativeProps,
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
