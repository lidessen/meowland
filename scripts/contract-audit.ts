import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "oxfmt";
import { componentAliases, readComponentProps, type PropDoc } from "meowbook/catalog";

export interface Finding {
  component: string;
  kind: string;
  detail: string;
}
export interface AuditedComponent {
  name: string;
  symbol: string;
  source: string;
}
export interface Audit {
  version: 2;
  components: AuditedComponent[];
  violations: Finding[];
}
type Violation = Finding;
const root = resolve(import.meta.dir, "../packages/meowtail");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");
const mutable = /^(disabled|readOnly|open|value|checked|pressed|selected|expanded|labels)$/;
const retiredNames = new Set([
  "AddButton",
  "ChoiceGroup",
  "ChoiceSelect",
  "FieldGroup",
  "IconRail",
  "RailItem",
  "RailSection",
  "NavigationRail",
  "NavigationRailDrawer",
  "NavigationRailBrand",
  "NavigationRailItems",
  "NavigationRailFooter",
  "NavigationRailItem",
  "NavigationRailItemIcon",
  "NavigationRailItemLabel",
  "NavigationRailItemMeta",
  "NavigationRailItemIndicator",
  "NavigationRailSection",
  "NavigationRailSectionLabel",
  "NavigationRailSectionShortcut",
  "NavigationRailSectionItems",
  "ShortcutKeys",
  "StateDot",
  "ChatAttachments",
  "ChatComposer",
  "ChatComposerAttachments",
  "ChatComposerHint",
  "ChatComposerSubmitContent",
  "ChatComposerTrailing",
  "ChatConversation",
  "ChatConversationLatest",
  "ChatMessage",
  "ChatMessageActionGroup",
  "ChatMessageActions",
  "ChatMessageAvatar",
  "ChatMessageFooter",
  "ChatMessageHeader",
  "ChatMessageList",
  "ChatMessageListContent",
  "ChatMessageListDate",
  "ChatMessageListItem",
  "ChatQuestion",
  "ChatQuestionActions",
  "ChatQuestionContent",
  "ChatQuestionDescription",
  "ChatQuestionEyebrow",
  "ChatQuestionFeedback",
  "ChatQuestionTitle",
  "ChatReasoning",
  "ChatSources",
  "ChatTask",
  "ChatTaskFooter",
  "ChatToolCall",
  "ChatToolCallDetail",
  "CommandPalette",
  "CommandPaletteContent",
  "CommandPaletteTrigger",
  "DialogActions",
  "DiffBlock",
  "Disclosure",
  "DisclosureSummary",
  "EmptyState",
  "EmptyStateAction",
  "EmptyStateIllustration",
  "IconButton",
  "JsonBlock",
  "ListGroup",
  "ListRow",
  "ListRowActions",
  "ListRowCopy",
  "ListRowDescription",
  "ListRowHeading",
  "ListRowLine",
  "ListRowPanel",
  "ListRowStatus",
  "ListRowTags",
  "ListRowTitle",
  "NavItem",
  "NavItemBadge",
  "NavItemDescription",
  "NavItemIcon",
  "NavItemLabel",
  "NavItemMeta",
  "NavList",
  "NavListGroup",
  "NavListGroupTitle",
  "NavListItem",
  "NavListItemBadge",
  "NavListItemDescription",
  "NavListItemIcon",
  "NavListItemLabel",
  "NavListItemMeta",
  "NavListList",
  "OutputBlock",
  "OutputBlockTitle",
  "Pill",
  "ReadBlock",
  "SearchBlock",
  "Tag",
  "TerminalBlock",
  "TextShimmer",
  "TokenField",
  "TreeView",
  "WebBlock",
]);
const retiredProps = new Set([
  "as",
  "trigger",
  "triggerId",
  "labelledBy",
  "describedBy",
  "descriptionId",
  "errorId",
  "htmlFor",
  "placement",
  "anchorRect",
  "anchorElement",
  "matchTriggerWidth",
]);

/**
 * Props a published release accepted that a symbol no longer takes, as `Symbol` to prop names.
 * Part props accept native and unknown props, so a removed prop would otherwise pass type checking
 * and land on the DOM as an attribute. Each one must stay typed `name?: never` on the symbol's props
 * type, which turns a stale call site into a type error.
 *
 * The map is maintained by hand from a comparison of the exported component declarations of
 * `meowtail@0.4.0-alpha.13` with the current ones. It is not generated from a checked-in copy of the
 * published manifest: the manifest lists no part symbols and drops `never` members, so it cannot
 * name every retired prop, and a copied release snapshot would only age. When a release removes a
 * prop from a symbol that is still exported, add it here in the same change.
 */
export const retiredPropMarkers: Readonly<Record<string, readonly string[]>> = {
  Chart: ["missingLabel", "dataLabel", "categoryLabel", "hint"],
  ResourceCard: ["tone"],
};

/** The name of the props type a component function takes as its first parameter. */
function propsTypeName(body: string): string | undefined {
  const end = body.indexOf("context:");
  const signature = body.slice(0, end < 0 ? body.indexOf(")") + 1 : end);
  return signature.match(/(?:\}|\bprops)\s*:\s*(\w+)\s*[,)]/)?.[1];
}

/** The retired props of a symbol that its props type does not mark `name?: never`. */
export function missingRetiredMarkers(
  symbol: string,
  body: string,
  sources: readonly string[],
  retired: Readonly<Record<string, readonly string[]>> = retiredPropMarkers,
): string[] {
  const names = retired[symbol];
  if (!names?.length) return [];
  const type = propsTypeName(body);
  const declaration = type
    ? sources
        .map((text) => text.match(new RegExp(`interface\\s+${type}\\b[^{]*\\{([\\s\\S]*?)\\n\\}`)))
        .find(Boolean)?.[1]
    : undefined;
  return names.filter(
    (name) =>
      !declaration || !new RegExp(`(?:^|\\n)\\s*${name}\\?\\s*:\\s*never\\s*;`).test(declaration),
  );
}

/** Whether a prop type carries markup: `Child`, `MaybeSignal<Child>` or a union containing one. */
function carriesMarkup(type: string): boolean {
  return !/=>/.test(type) && /\bChild\b/.test(type);
}
/**
 * Reviewed exceptions to the markup-prop rule, as `Symbol.prop`. Keep this list exact and explain
 * each entry in CONTRACT.md "Exceptions":
 * - `AssistantView.headerActions` and `AssistantView.composerTrailing`: host controls slotted into
 *   regions whose wrapper (`ChatHeaderActions`, the composer's trailing choices) the data-driven
 *   Assistant already owns, so a part would only add a second wrapper around the same content.
 * - `Terminal.rows`: data. The pre-rendered lines the block windows with a head and tail
 *   disclosure, not a region of the block.
 * - `Sources.answer`: the search record's own answer content, beside its `items` data.
 */
export const markupPropAllowlist: ReadonlySet<string> = new Set([
  "AssistantView.headerActions",
  "AssistantView.composerTrailing",
  "Terminal.rows",
  "Sources.answer",
]);
/** Boolean props that switch a feature on instead of rendering a part for it. */
const featureBoolean =
  /^(?:searchable|clearable|collapsible|closable|copyable|expandable|resizable|removable|(?:show|hide|with|enable)[A-Z]\w*)$/;
/**
 * Reviewed exceptions to the feature-boolean rule, as `Symbol.prop`. Keep this list exact and
 * explain each entry in CONTRACT.md "Exceptions":
 * - `CodeBlock.showLineNumbers`: the numbers are generated gutter content of the same code
 *   surface, not an element a host composes.
 * - `Tool.collapsible`: it toggles the presentation of parts the row already has.
 */
export const featureBooleanAllowlist: ReadonlySet<string> = new Set([
  "CodeBlock.showLineNumbers",
  "Tool.collapsible",
]);

/**
 * Components with an `on<Key>Change` prop that deliberately have no `create<Name>Controller`, as
 * `Symbol`. Keep this list exact and explain each entry in CONTRACT.md "Exceptions":
 * - `CredentialSource`: a stateless, host-owned form. It holds no state, has no parts and takes
 *   every value as a prop fixed for the mount, so a controller would have nothing to read or
 *   write; its inner Inputs already report agent edits through the callbacks.
 */
export const controllerAllowlist: ReadonlySet<string> = new Set(["CredentialSource"]);

/**
 * Reviewed exceptions to the literal-copy rule, as `path|attribute|text` of the literal without
 * its quotes. Keep this list exact and explain each entry in CONTRACT.md "Exceptions". Every
 * built-in accessible name, placeholder, title and announcement goes through the component's
 * `labels`; the one exception is not built-in copy:
 * - `markdown-blocks.ts` writes the author's own link title into the HTML it renders from
 *   Markdown, an escaped value from the document rather than text the library chose.
 */
export const literalCopyAllowlist: ReadonlySet<string> = new Set([
  "src/components/markdown-blocks.ts|title|${escape(title)}",
]);

/** The attribute names the system or the contract writes; a component source never writes them by hand. */
const reservedAttribute = /^data-(?:tone|variant|active|slot|option-[a-z0-9-]+)$/;
const attributeKey = String.raw`(?:aria-label|aria-roledescription|title|placeholder)`;
const quoted = String.raw`(?:"[^"\n]*"|'[^'\n]*'|` + "`[^`]*`" + `)`;
/** A hand-written data attribute: a JSX attribute, an object key or a DOM attribute call. */
const dataAttributeWrite =
  /(?:[\s{,(]|^)["']?(data-[a-z0-9-]+)["']?\s*(?:=|:(?!:))|(?:setAttribute|toggleAttribute|removeAttribute)\(\s*["'](data-[a-z0-9-]+)["']/gm;
/** A user-visible literal in an accessible name, tooltip, placeholder or live announcement. */
const literalCopy = new RegExp(
  [
    // JSX attribute: aria-label="Text" or aria-label={"Text"}
    String.raw`(?:^|[\s(])(${attributeKey})=(?:(${quoted})|\{\s*(${quoted})\s*\})`,
    // Object binding with a quoted key: "aria-label": "Text"
    String.raw`["'](aria-label|aria-roledescription)["']\s*:\s*(${quoted})`,
    // Live announcement: announce("Text")
    String.raw`\bannounce\(\s*(${quoted})`,
  ].join("|"),
  "gm",
);

/** Capitalized prose, the shape of built-in copy: a capital, a letter and then anything. */
const copyText = String.raw`[A-Z][A-Za-z][^"'\n]*`;
/** The same for a template literal. */
const templateCopy = String.raw`[A-Z][A-Za-z][^` + "`" + String.raw`\n]*`;
/** A quoted or template literal of capitalized prose. */
const copyLiteral = new RegExp(
  String.raw`"(${copyText})"|'(${copyText})'|\`(${templateCopy})\``,
  "g",
);
/** A lookup on `labels`, or on the `words` alias a component resolves them into. */
const labelsLookup = /(?:[lL]abels|\bwords)\b/;
/** A destructured default for a label-like prop: `label = "Text"` or `"aria-label": name = "Text"`. */
const defaultCopy = new RegExp(
  String.raw`(?<=[{,]\s*)(?:"aria-label"\s*:\s*\w+|\w*(?:Label|Title|Placeholder|Text)|label|title|placeholder|text)\s*=\s*"(${copyText})"`,
  "g",
);
/** Prose children written in JSX: `<button>Text</button>`, across lines when needed. */
const jsxCopy = /<[A-Za-z][\w.]*(?:\s[^<>]*)?>\s*([A-Z][A-Za-z][^<>{}]*?)\s*<\//g;
/** Prose written as a JSX expression child: `<b>{"Text"}</b>`. */
const jsxExpressionCopy = new RegExp(String.raw`>\s*\{\s*"(${copyText})"\s*\}\s*<`, "g");
/** A string literal given as `children`. */
const childrenCopy = new RegExp(String.raw`\bchildren\s*[:=]\s*\{?\s*"(${copyText})"`, "g");

/**
 * A media query on the viewport's size. A component lays itself out from its own container (a
 * container query, or an observer on its own element); a viewport query would give two copies
 * of one shell different answers. Preference queries such as `prefers-reduced-motion` stay.
 */
const viewportQuery =
  /\bmatchMedia\(\s*(?:"[^"]*|'[^']*|`[^`]*)\(\s*(?:min|max)-(?:width|height)\b/g;

export interface SourceFinding {
  kind: "reserved-attribute" | "literal-copy" | "viewport-query";
  detail: string;
  /** Offset of the match in the inspected text. */
  index: number;
}

/** Inspect a component source for hand-written system attributes and literal built-in copy. */
export function auditSource(text: string, path = ""): SourceFinding[] {
  const found: SourceFinding[] = [];
  for (const match of text.matchAll(dataAttributeWrite)) {
    const name = match[1] ?? match[2]!;
    if (reservedAttribute.test(name))
      found.push({ kind: "reserved-attribute", detail: name, index: match.index });
  }
  for (const match of text.matchAll(literalCopy)) {
    const attribute = match[1] ?? match[4] ?? "announce";
    const literal = match[2] ?? match[3] ?? match[5] ?? match[6] ?? "";
    const value = literal.slice(1, -1);
    if (literalCopyAllowlist.has(`${path}|${attribute}|${value}`)) continue;
    found.push({ kind: "literal-copy", detail: `${attribute}: ${literal}`, index: match.index });
  }
  for (const match of text.matchAll(viewportQuery))
    found.push({ kind: "viewport-query", detail: "matchMedia", index: match.index });
  const flag = (copy: string, index: number, detail: string) => {
    if (literalCopyAllowlist.has(`${path}|${detail}|${copy}`)) return;
    found.push({ kind: "literal-copy", detail: `${detail}: "${copy}"`, index });
  };
  // A fallback to built-in copy: `value ?? "Text"`, also through a ternary branch. A fallback after
  // a `labels` lookup is the default of that label and stays.
  let lineStart = 0;
  for (const line of text.split("\n")) {
    const operators = [...line.matchAll(/\?\?|\|\|/g)];
    operators.forEach((operator, position) => {
      if (labelsLookup.test(line.slice(0, operator.index))) return;
      const end = operators[position + 1]?.index ?? line.length;
      const tail = line.slice(operator.index + 2, end);
      // `||` guards booleans and key names; only a literal right after it is copy.
      const scope =
        operator[0] === "||" ? tail.match(/^\s*(?:"[^"]*"|'[^']*'|`[^`]*`)/)?.[0] : tail;
      for (const literal of scope?.matchAll(copyLiteral) ?? []) {
        const copy = literal[1] ?? literal[2] ?? literal[3]!;
        flag(copy, lineStart + operator.index, "fallback");
      }
    });
    lineStart += line.length + 1;
  }
  for (const match of text.matchAll(defaultCopy)) flag(match[1]!, match.index, "default");
  for (const match of text.matchAll(jsxCopy)) flag(match[1]!, match.index, "text");
  for (const match of text.matchAll(jsxExpressionCopy)) flag(match[1]!, match.index, "text");
  for (const match of text.matchAll(childrenCopy)) flag(match[1]!, match.index, "children");
  return found.sort((a, b) => a.index - b.index);
}

/** Detect parts that only accept the shared element props and declare no component props. */
export function hasOnlyNativeProps(body: string): boolean {
  const end = body.indexOf("context:");
  const signature = body.slice(0, end < 0 ? body.indexOf(")") + 1 : end);
  return /(?:\}|\b\w+)\s*:\s*Props\s*[,)]/.test(signature);
}

/** Inspect a component's declared props and its own rendered source. */
export function auditComponent(
  component: string,
  symbol: string,
  body: string,
  props: PropDoc[],
  allowlist: ReadonlySet<string> = featureBooleanAllowlist,
  controllers: ReadonlySet<string> | undefined = undefined,
  markupAllowlist: ReadonlySet<string> = markupPropAllowlist,
): Finding[] {
  const findings = new Map<string, Finding>();
  const add = (kind: string, detail: string) =>
    findings.set(`${kind}:${detail}`, { component, kind, detail });
  if (retiredNames.has(symbol)) add("retired-component", symbol);
  for (const { name, type, description } of props) {
    if (
      mutable.test(name) &&
      !/\b(?:MaybeSignal|ReadableSignal|Signal)\b/.test(type) &&
      !/\bfixed\b.*\bmount\b/i.test(description ?? "")
    )
      add("liveness", name);
    if (retiredProps.has(name) || (name === "href" && symbol !== "Link")) add("retired-prop", name);
    if (/^on[A-Z]\w*Change$/.test(name) && /^\([^,)]*\)\s*(?:=>|:)/.test(type))
      add("change-details", name);
    if (name !== "children" && carriesMarkup(type) && !markupAllowlist.has(`${symbol}.${name}`))
      add("markup-prop", name);
    if (name === "label" && /\bstring\b/.test(type) && !/\bChild\b/.test(type))
      add("label-prop", name);
    if (
      featureBoolean.test(name) &&
      /^(?:MaybeSignal<)?boolean\b/.test(type) &&
      !allowlist.has(`${symbol}.${name}`)
    )
      add("feature-boolean", name);
  }
  if (
    controllers &&
    !controllerAllowlist.has(symbol) &&
    !controllers.has(`create${symbol}Controller`) &&
    props.some(({ name }) => /^on[A-Z]\w*Change$/.test(name))
  )
    add("missing-controller", `create${symbol}Controller`);
  if (
    /(?:\bdata-state\s*=|["']data-state["']\s*:|\bsetAttribute\(\s*["']data-state["'])/.test(body)
  )
    add("legacy-state", "data-state");
  return [...findings.values()];
}

export async function audit(readSource = read): Promise<Audit> {
  const props = await readComponentProps(resolve(root, "src"));
  const files = ["components", "chat"].flatMap((dir) =>
    readdirSync(resolve(root, `src/${dir}`))
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => ({ path: `src/${dir}/${file}`, text: readSource(`src/${dir}/${file}`) })),
  );
  const violations: Violation[] = [];
  const components: AuditedComponent[] = [];
  /** Each source file's audited component functions, to name the owner of a source finding. */
  const owners = new Map<string, { name: string; start: number; end: number }[]>();
  const registry = readSource("src/registry/index.ts");
  const entries = registry.match(/export const meowtailComponents\s*=\s*\[([\s\S]*?)\]/)?.[1];
  if (!entries) throw new Error("Cannot read meowtailComponents");
  const registered = entries
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  const registeredSymbols = new Set(registered.map((entry) => entry.split(".").at(-1)));
  const exports = new Map<string, string>();
  const controllers = new Set<string>();
  for (const [indexPath, prefix] of [
    ["src/components/index.ts", "src/components"],
    ["src/chat/index.ts", "src/chat"],
    ["src/content/index.ts", "src/components"],
  ] as const) {
    const index = readSource(indexPath);
    for (const match of index.matchAll(/\b(create\w+Controller)\b/g)) controllers.add(match[1]!);
    for (const match of index.matchAll(
      /export\s*\{([^}]+)\}\s*from\s*["'](?:\.\/|\.\.\/components\/)([^"']+)["']/gs,
    )) {
      for (const name of match[1]!.split(",").map((part) => part.trim())) {
        if (/^[A-Z]\w*$/.test(name) && !registeredSymbols.has(name))
          exports.set(name, `${prefix}/${match[2]}.tsx`);
      }
    }
  }
  for (const entry of [...registered, ...exports.keys()]) {
    const symbol = entry.split(".").at(-1)!;
    if (!/^\w+$/.test(symbol)) throw new Error(`Cannot read registry entry ${entry}`);
    const candidates = files.filter(({ path, text }) =>
      exports.has(symbol)
        ? path === exports.get(symbol)
        : new RegExp(`\\b${symbol}\\.meta\\s*=`).test(text),
    );
    if (candidates.length !== 1) throw new Error(`Cannot resolve registry entry ${entry}`);
    const source = candidates[0]!;
    const target = source.text.match(new RegExp(`\\b${symbol}\\.meta\\s*=\\s*(\\w+)`))?.[1];
    const isMetaReference = target && source.text.includes(`${symbol}.meta = ${target}.meta`);
    const metaOwner = isMetaReference
      ? `\\b${target}\\.meta`
      : target
        ? `(?:const|let)\\s+${target}`
        : `\\b${symbol}\\.meta`;
    const meta = source.text.match(
      new RegExp(`${metaOwner}\\s*=\\s*\\{[\\s\\S]*?\\bname\\s*:\\s*["']([^"']+)["']`),
    );
    const name = meta?.[1] ?? symbol.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
    if (!name) throw new Error(`Cannot resolve metadata for ${entry}`);
    components.push({ name, symbol, source: source.path });

    const declaration = new Map(componentAliases(source.text)).get(symbol) ?? symbol;
    const declarationPattern = new RegExp(`export\\s+function\\s+${declaration}\\s*\\(`);
    const implementations =
      declaration === symbol ? [source] : files.filter(({ text }) => declarationPattern.test(text));
    if (implementations.length !== 1) throw new Error(`Cannot resolve implementation for ${entry}`);
    const implementation = implementations[0]!.text;
    const start = implementation.search(declarationPattern);
    const metaEnd = implementation.search(new RegExp(`\\b${declaration}\\.meta\\s*=`));
    const nextFunction = implementation.slice(start + 1).search(/export\s+function\s+\w+\s*\(/);
    const ends = [metaEnd, nextFunction < 0 ? -1 : start + 1 + nextFunction].filter(
      (end) => end > start,
    );
    const end = ends.length ? Math.min(...ends) : implementation.length;
    if (start < 0 || end < start) throw new Error(`Cannot inspect function for ${entry}`);
    const body = implementation.slice(start, end);
    if (implementations[0]!.path === source.path)
      (owners.get(source.path) ?? owners.set(source.path, []).get(source.path)!).push({
        name,
        start,
        end,
      });
    for (const prop of missingRetiredMarkers(
      symbol,
      body,
      files.map(({ text }) => text),
    ))
      violations.push({ component: name, kind: "retired-marker", detail: prop });
    const documented = props.get(symbol);
    if (!documented && !hasOnlyNativeProps(body))
      violations.push({ component: name, kind: "props-uninspected", detail: symbol });
    else
      violations.push(
        ...auditComponent(
          name,
          symbol,
          body,
          documented?.props ?? [],
          featureBooleanAllowlist,
          controllers,
        ),
      );
  }
  for (const { path, text } of files) {
    const entries = owners.get(path) ?? [];
    for (const { kind, detail, index } of auditSource(text, path)) {
      const owner = entries.find((entry) => index >= entry.start && index < entry.end) ??
        entries[0] ?? { name: path.replace(/^.*\/|\.tsx?$/g, "") };
      violations.push({ component: owner.name, kind, detail });
    }
  }
  return {
    version: 2,
    components: components.sort((a, b) => a.name.localeCompare(b.name)),
    violations: violations.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
  };
}

export function statusMarkdown(current: Audit, oldStatus: string): string {
  const tiers = new Map(
    [...oldStatus.matchAll(/^\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|/gm)].map((m) => [
      m[1]!,
      m[2]!.trim(),
    ]),
  );
  const counts = new Map<string, number>();
  for (const finding of current.violations)
    counts.set(finding.kind, (counts.get(finding.kind) ?? 0) + 1);
  const summary = [...counts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([kind, count]) => `${kind}: ${count}`)
    .join(", ");
  const rows = current.components.map(({ name }) => {
    const findings = current.violations.filter((finding) => finding.component === name);
    const details = findings.length
      ? findings.map((finding) => `${finding.kind}: \`${finding.detail}\``).join("; ")
      : "None detected by these rules";
    return `| \`${name}\` | ${tiers.get(name) ?? "Experimental"} | ${details} |`;
  });
  const findingSummary = summary
    ? `${current.violations.length} findings (${summary})`
    : "no findings";
  return `# Component contract status\n\nThis table is generated from the v2 static audit: ${current.components.length} component entries and ${findingSummary}. The [baseline](tests/unit/contract-baseline.json) tracks existing findings while individual families migrate.\n\nThe audit covers a limited set of statically recognizable legacy names, props, change signatures, liveness, owned JSX state, retired props that must stay typed \`never\` on the symbols that dropped them, markup props, label string props, feature booleans, hand-written system attributes (\`data-tone\`, \`data-variant\`, \`data-active\`, \`data-option-*\`, \`data-slot\`), viewport size media queries and literal built-in copy in accessible names, placeholders, titles, announcements, fallbacks, label-like defaults and JSX text. It does not prove behavior, accessibility, story coverage, documentation, engine use or Stable status. Missing static findings are not evidence of conformance. Tiers are retained from the existing matrix; a new entry defaults to Experimental until reviewed against the [contract](CONTRACT.md).\n\n| Component | Tier | Static v2 findings |\n| --- | --- | --- |\n${rows.join("\n")}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const current = await audit();
  const baseline = resolve(root, "tests/unit/contract-baseline.json");
  const status = resolve(root, "CONTRACT-STATUS.md");
  if (process.argv.includes("--write") || process.argv.includes("--write-status")) {
    if (process.argv.includes("--write"))
      writeFileSync(baseline, `${JSON.stringify(current, null, 2)}\n`);
    const formatted = await format(status, statusMarkdown(current, readFileSync(status, "utf8")));
    if (formatted.errors.length) throw new Error("Cannot format contract status");
    writeFileSync(status, formatted.code);
  } else {
    process.stdout.write(`${JSON.stringify(current, null, 2)}\n`);
  }
}
