import { readdir, readFile } from "node:fs/promises";
import { join, resolve as resolvePath } from "node:path";
import { blockEnd, splitTopLevel, statementEnd } from "./code";
import { boundAttributeParts, boundDataAttributes, readSourceBindings } from "./dom-attributes";

/** One prop a component declares, as its source spells it. */
export interface PropDoc {
  name: string;
  /** The declared type, on one line. */
  type: string;
  optional: boolean;
  /** The default its setup destructures, when it gives one. */
  default?: string;
  /** The JSDoc written on the member. */
  description?: string;
}

export interface KeyboardBinding {
  keys: string[];
  action: string;
}

/** The props a component documents, and what its props interface extends. */
export interface ComponentProps {
  props: PropDoc[];
  /** The `extends` clause, one entry per extended type. */
  extends: string[];
  /** The JSDoc written on the component's declaration: what it is, in a sentence or two. */
  summary?: string;
  controller?: { name: string; members: PropDoc[] };
  reasons?: { callback: string; values: string[] }[];
  renderState?: PropDoc[];
  dataAttributes?: string[];
  /** Each data attribute with the part that carries it and what it says. */
  dataAttributeDetails?: DataAttributeDoc[];
  keyboard?: KeyboardBinding[];
}

/** One data attribute a component writes, with the DOM part that carries it. */
export interface DataAttributeDoc {
  name: string;
  /** The DOM part the attribute is written on; `root` when the binding names none. */
  part: string;
  meaning: string;
}

/** What the attributes of the shared vocabulary say; any other reads from its own name. */
const attributeMeanings: Record<string, string> = {
  "data-disabled": "Present while the part is disabled.",
  "data-invalid": "Present while the value fails validation.",
  "data-readonly":
    "Present while the value is read-only: focusable and submitted, but not editable.",
  "data-required": "Present while a value is required.",
  "data-pending": "Present while an action is waiting for its result.",
  "data-error": "Present after an action or load failed, until the next attempt.",
  "data-current": "Present on the item for the current page or step.",
  "data-selected": "Present on a selected item.",
  "data-checked": "Present while the control is checked.",
  "data-indeterminate": "Present while the checkbox is neither checked nor unchecked.",
  "data-pressed": "Present while the toggle is pressed.",
  "data-open": "Present while the part is open or expanded.",
  "data-closed": "Present while the part is closed or collapsed.",
  "data-highlighted": "Present on the item the keyboard or pointer is on, or that the host marked.",
  "data-orientation": "The layout axis: horizontal or vertical.",
  "data-align": "The alignment of the cell content or the region.",
  "data-side": "The edge of the viewport the region sits on.",
  "data-status": "The status of the work or record the part shows.",
  "data-wrap": "Whether long lines wrap: true or false.",
  "data-copied": "Whether the last copy succeeded: true or false.",
  "data-copy-state": "The state of the copy control: idle, copied or failed.",
  "data-failed": "Present while the last copy failed.",
  "data-decorated": "Present when lines carry numbers, highlights or diff marks.",
  "data-line-numbers": "Present when a line number gutter is shown.",
  "data-line": "Marks one line of the code; its value is the line number when numbered.",
  "data-line-text": "Marks the text of one line.",
  "data-diff": "Marks a line as added or removed in the diff.",
  "data-diff-kind": "The kind of a semantic diff row: added, removed or context.",
  "data-diff-path": "Marks the path row that leads the rows of one file.",
  "data-fold-open": "Marks the disclosure text shown while the folded lines are open.",
  "data-fold-closed": "Marks the disclosure text shown while the folded lines are hidden.",
  "data-ansi-color": "The ANSI color code of a span of terminal output.",
  "data-ansi-bold": "Present on a bold span of terminal output.",
  "data-output-wrap": "Present when the output wraps instead of scrolling sideways.",
  "data-terminal-body": "Whether the terminal has output to show: true or false.",
  "data-terminal-error": "Present when the command failed.",
  "data-removable": "Present when the badge shows a remove control.",
  "data-json-type": "The JSON type of the value: object, string, number, boolean or null.",
  "data-image-state": "The load state of the image: loading, ready or failed.",
  "data-ready": "Present once the diagram has rendered.",
  "data-source": "The diagram source the part was rendered from.",
  "data-streaming": "Present while the message is still arriving.",
  "data-presence": "The presence state: online, away or offline.",
  "data-chat-role": "Who wrote the message: user, assistant or system.",
  "data-chat-continuation": "Present on a reply that continues the previous turn.",
  "data-chat-input": "Marks the field that takes the draft.",
  "data-chat-status-label": "Marks the text of the connection status.",
  "data-tool-collapsible": "Present when the tool call can fold its detail.",
  "data-tool-interactive": "Present when the tool call has an action to press.",
  "data-process-icon": "Present when the process row shows a custom icon.",
  "data-reasoning-dot": "Present while the reasoning row shows an activity dot.",
  "data-work-card-status": "The status of the work the card points to.",
  "data-priority": "The urgency of the notice: normal or high.",
  "data-modal": "Present while the layer holds the page inert.",
  "data-presentation": "How the layer presents: popup or sheet.",
  "data-ending-style": "Present while the layer plays its exit.",
  "data-halo": "Present when the status dot draws a halo.",
  "data-dot": "Present when the item shows a marker dot.",
  "data-icon": "The icon the frame shows.",
  "data-kind": "The kind of file or attachment.",
  "data-pattern": "The layout pattern the panel takes.",
  "data-region": "The name of the workspace region.",
  "data-row-id": "The id of the table row.",
  "data-table-select": "Marks the cell that selects its row.",
  "data-tree-id": "The id of the tree item.",
  "data-series": "The id of the chart series the mark belongs to.",
  "data-zero": "Present when the chart value is zero.",
  "data-separator": "Marks a separator between keys.",
  "data-card-depth": "How many cards the card sits inside.",
  "data-agent-hidden": "Present when the agent bridge skips the part.",
  "data-overlay-host": "Marks the element that hosts overlays.",
  "data-activity-open": "Present while the activity panel is open.",
  "data-history-open": "Present while the history panel is open.",
  "data-assistant-back": "Marks the control that leaves a panel.",
  "data-assistant-dialog": "Marks the dialog that holds a panel.",
  "data-assistant-panel": "Marks a panel of the assistant view.",
};

/** The meaning of a data attribute: the shared vocabulary's, else its own name in words. */
export function attributeMeaning(attribute: string): string {
  return (
    attributeMeanings[attribute] ??
    `Carries the ${attribute.replace(/^data-/, "").replace(/-/g, " ")} of the part.`
  );
}

interface ComponentDoc {
  propsName: string;
  defaults: Map<string, string>;
  summary?: string;
  keyboardNotes?: (KeyboardBinding | string)[];
  dataAttributesFrom?: string;
}

interface InterfaceDoc {
  members: PropDoc[];
  extends: string[];
}

function commentLines(comment: string): string[] {
  return comment
    .replace(/^\/\*\*|\*\/$/g, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\*\s?/, "").trim())
    .filter(Boolean);
}

/** The text of a JSDoc block, without its markers. */
function commentText(comment: string): string {
  return commentLines(comment).join(" ");
}

/** Read the members of an interface body: name, optional mark, type and JSDoc. */
export function interfaceMembers(body: string): PropDoc[] {
  const members: PropDoc[] = [];
  for (const part of splitTopLevel(body, ";")) {
    const docs = [...part.matchAll(/\/\*\*[\s\S]*?\*\//g)];
    const code = part
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/[^\n]*/g, "")
      .trim();
    const match = /^(?:readonly\s+)?([\w$]+|"[^"]+")(\?)?\s*([:(])([\s\S]*)$/.exec(code);
    if (!match) continue;
    const [, name, optional, kind, rest] = match;
    const type = (kind === ":" ? rest! : `(${rest!}`).replace(/\s+/g, " ").trim();
    const description = docs.length ? commentText(docs[docs.length - 1]![0]) : undefined;
    members.push({
      name: name!.replace(/"/g, ""),
      type,
      optional: optional === "?",
      ...(description ? { description } : {}),
    });
  }
  return members;
}

function unionMembers(type: string): PropDoc[] {
  if (!type.startsWith("(") || !type.endsWith(")")) return [];
  const variants = splitTopLevel(type.slice(1, -1), "|");
  if (variants.length < 2 || variants.some((variant) => !variant.startsWith("{"))) return [];
  const declarations = variants.map((variant) => interfaceMembers(variant.slice(1, -1)));
  const names = new Set(declarations.flatMap((members) => members.map(({ name }) => name)));
  return Array.from(names, (name) => {
    const definitions = declarations.flatMap((members) =>
      members.filter((member) => member.name === name),
    );
    const types = [...new Set(definitions.map((member) => member.type))];
    return {
      ...definitions[0]!,
      type:
        types.length === 1
          ? types[0]!
          : types.map((entry) => (entry.startsWith("(") ? `(${entry})` : entry)).join(" | "),
      optional:
        definitions.length !== variants.length || definitions.some((entry) => entry.optional),
    };
  });
}

/** Read the summary and contract notes on a component declaration. */
function docBefore(
  source: string,
  index: number,
  name: string,
): Pick<ComponentDoc, "summary" | "keyboardNotes" | "dataAttributesFrom"> {
  const comment = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*$/.exec(source.slice(0, index));
  if (!comment) return {};
  const summary: string[] = [];
  const keyboardNotes: NonNullable<ComponentDoc["keyboardNotes"]> = [];
  let dataAttributesFrom: string | undefined;
  for (const line of commentLines(comment[0].trim())) {
    if (/^@keyboardFrom\b/.test(line)) {
      const target = /^@keyboardFrom\s+([A-Z][\w$]*)$/.exec(line)?.[1];
      if (!target) throw new Error(`Invalid @keyboardFrom on ${name}: ${line}`);
      keyboardNotes.push(target);
    } else if (/^@keyboard\b/.test(line)) {
      const row = /^@keyboard\s+([^|]+?)\s*\|\s*(.+)$/.exec(line);
      const keys = row?.[1]?.split(",").map((key) => key.trim()) ?? [];
      const action = row?.[2]?.trim();
      if (!keys.length || keys.some((key) => !key) || !action)
        throw new Error(`Invalid @keyboard on ${name}: ${line}`);
      keyboardNotes.push({ keys, action });
    } else if (/^@dataAttributesFrom\b/.test(line)) {
      const target = /^@dataAttributesFrom\s+([A-Z][\w$]*)$/.exec(line)?.[1];
      if (!target || dataAttributesFrom)
        throw new Error(`Invalid @dataAttributesFrom on ${name}: ${line}`);
      dataAttributesFrom = target;
    } else summary.push(line);
  }
  return {
    ...(summary.length ? { summary: summary.join(" ") } : {}),
    ...(keyboardNotes.length ? { keyboardNotes } : {}),
    ...(dataAttributesFrom ? { dataAttributesFrom } : {}),
  };
}

/** The first sentence of a JSDoc text, and what follows it. */
export function splitSummary(text: string): { summary: string; rest?: string } {
  const match = /^([\s\S]+?[.!?])(?:\s+([\s\S]+))?$/.exec(text.trim());
  if (!match) return { summary: text.trim() };
  return match[2] ? { summary: match[1]!, rest: match[2] } : { summary: match[1]! };
}

/** The defaults an object destructuring pattern gives, by prop name. */
export function patternDefaults(pattern: string): Map<string, string> {
  const defaults = new Map<string, string>();
  for (const entry of splitTopLevel(pattern, ",")) {
    const match = /^([\w$]+)\s*(?::\s*[\w$]+\s*)?=\s*([\s\S]+)$/.exec(entry);
    if (match) defaults.set(match[1]!, match[2]!.replace(/\s+/g, " ").trim());
  }
  return defaults;
}

export function componentAliases(source: string): [string, string][] {
  return Array.from(
    source.matchAll(/^export const ([A-Z]\w*)\s*=\s*([A-Z]\w*);/gm),
    ([, name, target]) => [name!, target!],
  );
}

/** Read the props interfaces and component defaults of one source file. */
export function readPropsSource(
  source: string,
  interfaces: Map<string, InterfaceDoc>,
  components: Map<string, ComponentDoc>,
): void {
  const declaration = /(?:export )?interface ([\w$]+)(?:<[^{]*?>)?\s*(?:extends\s+([^{]+?))?\s*\{/g;
  for (const match of source.matchAll(declaration)) {
    const brace = match.index + match[0].length - 1;
    const body = source.slice(brace + 1, blockEnd(source, brace) - 1);
    interfaces.set(match[1]!, {
      members: interfaceMembers(body),
      extends: match[2]
        ? splitTopLevel(match[2], ",").map((entry) => entry.replace(/\s+/g, " "))
        : [],
    });
  }
  // `type XProps = Props & { … }`: the object literal holds the members, the rest is inherited.
  for (const match of source.matchAll(/export type ([\w$]+Props)(?:<[^=]*?>)?\s*=/g)) {
    const start = match.index + match[0].length;
    const parts = splitTopLevel(source.slice(start, statementEnd(source, start) - 1), "&");
    const members = parts.map((part) =>
      part.startsWith("{") ? interfaceMembers(part.slice(1, -1)) : unionMembers(part),
    );
    interfaces.set(match[1]!, {
      members: members.flat(),
      extends: parts
        .filter((part, index) => !part.startsWith("{") && !members[index]!.length)
        .map((part) => part.replace(/\s+/g, " ")),
    });
  }
  const declared = /export function ([A-Z][\w$]*)\s*\(\s*\{/g;
  for (const match of source.matchAll(declared)) {
    const brace = source.indexOf("{", match.index + match[0].length - 1);
    const end = blockEnd(source, brace);
    const propsName = /^\s*:\s*([\w$]+)/.exec(source.slice(end))?.[1];
    if (!propsName) continue;
    components.set(match[1]!, {
      propsName,
      defaults: patternDefaults(source.slice(brace + 1, end - 1)),
      ...docBefore(source, match.index, match[1]!),
    });
  }
  const namedArgument = /export function ([A-Z][\w$]*)\s*\(\s*[\w$]+\s*:\s*([\w$]+)/g;
  for (const match of source.matchAll(namedArgument)) {
    components.set(match[1]!, {
      propsName: match[2]!,
      defaults: new Map(),
      ...docBefore(source, match.index, match[1]!),
    });
  }
  // Any other exported component still has its JSDoc, even when its props are not destructured.
  for (const match of source.matchAll(/^export (?:const|function) ([A-Z][\w$]*)\b/gm)) {
    const docs = docBefore(source, match.index, match[1]!);
    const known = components.get(match[1]!);
    if (known) Object.assign(known, docs);
    else if (docs.summary || docs.keyboardNotes || docs.dataAttributesFrom)
      components.set(match[1]!, { propsName: `${match[1]}Props`, defaults: new Map(), ...docs });
  }
}

async function sourceFiles(directory: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await sourceFiles(path)));
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")) files.push(path);
  }
  return files;
}

/**
 * The props each component of a package documents, read from its source: the members of its
 * props interface with their JSDoc, and the defaults its setup destructures. Inherited element
 * props are not listed one by one; `extends` names where they come from. The JSDoc on the
 * component's own declaration becomes its summary.
 */
export async function readComponentProps(
  directory: string,
  filesByComponent?: Map<string, string>,
): Promise<Map<string, ComponentProps>> {
  const interfaces = new Map<string, InterfaceDoc>();
  const components = new Map<string, ComponentDoc>();
  const aliases = new Map<string, string>();
  const reasonAliases = new Map<string, string>();
  const bindings = new Map<string, ReturnType<typeof readSourceBindings>>();
  for (const file of await sourceFiles(resolvePath(directory))) {
    const source = await readFile(file, "utf8");
    const sourceBindings = readSourceBindings(file, source);
    bindings.set(file, sourceBindings);
    if (filesByComponent)
      for (const name of sourceBindings.functions.keys()) filesByComponent.set(name, file);
    readPropsSource(source, interfaces, components);
    for (const [name, target] of componentAliases(source)) {
      aliases.set(name, target);
      filesByComponent?.set(name, file);
    }
    for (const match of source.matchAll(/\btype (\w+Reason)\s*=\s*/g)) {
      const start = match.index + match[0].length;
      reasonAliases.set(match[1]!, source.slice(start, statementEnd(source, start) - 1).trim());
    }
  }
  const dom = boundDataAttributes(bindings);
  const domParts = boundAttributeParts(bindings);
  const reasonValues = (name: string, path: ReadonlySet<string> = new Set()): string[] => {
    const source = reasonAliases.get(name);
    if (!source || path.has(name)) return [];
    const visited = new Set([...path, name]);
    return source.split("|").flatMap((part) => {
      const value = part.trim();
      const literal = /^"([\w-]+)"$/.exec(value);
      return literal ? [literal[1]!] : reasonValues(value, visited);
    });
  };
  /** Members of an interface with those of the local props interfaces it extends; own ones win. */
  const resolve = (name: string, seen: Set<string>): InterfaceDoc | undefined => {
    const declared = interfaces.get(name);
    if (!declared || seen.has(name)) return declared;
    seen.add(name);
    const members = new Map<string, PropDoc>();
    const outside: string[] = [];
    for (const entry of declared.extends) {
      const match = /^(?:Omit<\s*)?([\w$]+)(?:\s*,\s*([^>]+)>)?$/.exec(entry);
      const base = match && match[1] !== "Props" ? resolve(match[1]!, seen) : undefined;
      if (!base) {
        outside.push(entry);
        continue;
      }
      const omitted = new Set([...(match![2] ?? "").matchAll(/"([^"]+)"/g)].map((key) => key[1]));
      for (const member of base.members)
        if (!omitted.has(member.name)) members.set(member.name, member);
      outside.push(...base.extends.filter((inherited) => !outside.includes(inherited)));
    }
    for (const member of declared.members) {
      if (member.type === "never") members.delete(member.name);
      else members.set(member.name, member);
    }
    return { members: [...members.values()], extends: outside };
  };
  const result = new Map<string, ComponentProps>();
  const keyboardFor = (name: string, path: string[] = []): KeyboardBinding[] => {
    if (path.includes(name))
      throw new Error(`Circular @keyboardFrom: ${[...path, name].join(" -> ")}`);
    const notes = components.get(name)?.keyboardNotes;
    const alias = aliases.get(name);
    return (notes ?? (alias ? [alias] : [])).flatMap((note) => {
      if (typeof note !== "string") return [note];
      const rows = keyboardFor(note, [...path, name]);
      if (notes && !rows.length) throw new Error(`@keyboardFrom ${note} on ${name} has no rows`);
      return rows;
    });
  };
  const dataAttributesFor = (name: string, path: string[] = []): string[] => {
    if (path.includes(name))
      throw new Error(`Circular @dataAttributesFrom: ${[...path, name].join(" -> ")}`);
    const attributes = dom.get(name) ?? [];
    const describedOwner = components.get(name)?.dataAttributesFrom;
    const owner = describedOwner ?? aliases.get(name);
    if (!owner) return attributes;
    const inherited = dataAttributesFor(owner, [...path, name]);
    if (describedOwner && !inherited.length)
      throw new Error(`@dataAttributesFrom ${owner} on ${name} has no DOM bindings`);
    return [...new Set([...attributes, ...inherited])].sort();
  };
  const names = new Set([
    ...components.keys(),
    ...[...interfaces.keys()]
      .filter((name) => name.endsWith("Props"))
      .map((name) => name.slice(0, -5)),
  ]);
  for (const name of names) {
    const component = components.get(name);
    const keyboard = keyboardFor(name);
    const declared = resolve(component?.propsName ?? `${name}Props`, new Set()) ?? {
      members: [],
      extends: [],
    };
    if (
      !declared.members.length &&
      !declared.extends.length &&
      !component?.summary &&
      !keyboard.length
    )
      continue;
    const controllerName = declared.members.find((member) => member.name === "controller")?.type;
    const controller = controllerName && resolve(controllerName, new Set());
    const render = declared.members.find((member) => member.name === "render")?.type;
    const stateName = render && /,\s*state:\s*(\w+)\s*\)/.exec(render)?.[1];
    const renderState = stateName && resolve(stateName, new Set());
    const dataAttributes = dataAttributesFor(name);
    const partOf = (attribute: string, path: string[] = []): string => {
      const own = domParts.get(name)?.get(attribute);
      if (own) return own;
      const owner = components.get(name)?.dataAttributesFrom ?? aliases.get(name);
      if (!owner || path.includes(owner)) return "root";
      return domParts.get(owner)?.get(attribute) ?? "root";
    };
    const reasons = declared.members.flatMap((member) => {
      const values = [
        ...new Set(
          Array.from(member.type.matchAll(/\bChangeDetails<\s*(\w+)\s*>/g), ([, alias]) =>
            reasonValues(alias!),
          ).flat(),
        ),
      ];
      return values.length ? [{ callback: member.name, values }] : [];
    });
    result.set(name, {
      props: declared.members.map((member) => {
        const value = component?.defaults.get(member.name);
        return value === undefined ? member : { ...member, default: value };
      }),
      extends: declared.extends,
      ...(component?.summary ? { summary: component.summary } : {}),
      ...(controller && controllerName
        ? { controller: { name: controllerName, members: controller.members } }
        : {}),
      ...(reasons.length ? { reasons } : {}),
      ...(renderState ? { renderState: renderState.members } : {}),
      ...(dataAttributes.length
        ? {
            dataAttributes,
            dataAttributeDetails: dataAttributes.map((attribute) => ({
              name: attribute,
              part: partOf(attribute),
              meaning: attributeMeaning(attribute),
            })),
          }
        : {}),
      ...(keyboard.length ? { keyboard } : {}),
    });
  }
  for (const [name, target] of aliases) {
    const shared = result.get(target);
    if (shared) {
      const keyboard = keyboardFor(name);
      result.set(name, keyboard.length ? { ...shared, keyboard } : shared);
    }
  }
  return result;
}
