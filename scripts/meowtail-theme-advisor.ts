import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

type AstNode = { type: string; [key: string]: unknown };
type Entry = { node: AstNode; parent: AstNode | null; key: string | null };
export type ThemeAdvice = {
  safe: boolean;
  groups: string[];
  preset?: string;
  snippet?: string;
  reasons: string[];
};

// Reuse the workspace's pinned `@babel/parser` exactly as `scripts/theme-build.ts` does.
const requireFromMeowbook = createRequire(
  resolve(import.meta.dir, "..", "packages/meowbook/package.json"),
);
const { parse } = requireFromMeowbook("@babel/parser") as {
  parse(source: string, options: object): { program: AstNode };
};

const set = (words: string): Set<string> => new Set(words.split(" "));
const GROUPS =
  "buttonStyleGroup layoutStyleGroup cardStyleGroup pageShellStyleGroup statusStyleGroup tableStyleGroup dataDisplayStyleGroup formStyleGroup".split(
    " ",
  );
const BROAD = set("pageShellStyleGroup dataDisplayStyleGroup formStyleGroup");
const SAFE_PACKAGES = set(
  "meowtail meowtail/theme meowtail/web meowtail/registry meowtail/icons meowtail/content meowjsx meowjsx/signal meowjsx/web meowcss/web",
);
const ESCAPE_PACKAGES = set("meowtail/json meowjsx/json meowtail/chat");
const PRESETS = set(
  "standardPreset journalPreset meowPreset ottrPreset doodlePreset pinePreset irisPreset",
);
const ESCAPE_KEYS = set("overrides replaceComponent data-slot data-meowcss-part");
const FACTORY_NAMES = set("h createElement jsx jsxs jsxDEV");
const IGNORED_KEYS = set(
  "type start end loc extra errors tokens comments leadingComments trailingComments innerComments",
);

// Closed component allowlist: each component names the groups provably able to style it.
const COVER = [
  "buttonStyleGroup,formStyleGroup=Button",
  "layoutStyleGroup,pageShellStyleGroup=Stack Inline Grid Container",
  "cardStyleGroup=Card CardHeader CardTitle CardDescription CardContent CardFooter CardAction",
  "cardStyleGroup,formStyleGroup=ActionRow",
  "pageShellStyleGroup=PageFrame PageFrameFooter PageFrameHeader PageFrameNotice PageFrameToolbar PageHeader PageHeaderCopy PageHeaderHeading PageHeaderLeading PageHeaderTitle PageHeaderDescription PageHeaderActions",
  "statusStyleGroup=Status StatusDot",
  "tableStyleGroup,dataDisplayStyleGroup=Table",
  "tableStyleGroup,dataDisplayStyleGroup,formStyleGroup=Checkbox CheckboxInput CheckboxLabel",
  "dataDisplayStyleGroup=Stat StatLabel StatValue StatDetail Chart",
  "formStyleGroup=Form FormActions Field FieldControl FieldDescription FieldError FieldLabel Fieldset FieldsetContent FieldsetDescription FieldsetLegend Input Textarea NativeSelect NativeSelectOption Select SelectTrigger SelectValue SelectIcon SelectIndicator SelectContent SelectList SelectItem SelectItemLabel SelectItemDescription SelectGroup SelectGroupLabel SelectSearch SelectEmpty Switch SwitchInput SwitchTrack SwitchThumb SwitchLabel RadioGroup RadioGroupLabel RadioGroupItem RadioGroupItemLabel RadioGroupItemDescription Alert AlertTitle AlertDescription AlertIcon AlertActions",
];
const REQUIRED_GROUPS = new Map<string, string[]>();
for (const row of COVER) {
  const [groups, names] = row.split("=");
  for (const name of names!.split(" ")) REQUIRED_GROUPS.set(name, groups!.split(","));
}

const isNode = (value: unknown): value is AstNode =>
  typeof value === "object" && value !== null && typeof (value as AstNode).type === "string";
const keyName = (node: AstNode | undefined): string | undefined =>
  node?.type === "Identifier"
    ? (node.name as string)
    : node?.type === "StringLiteral"
      ? (node.value as string)
      : undefined;

function walk(root: AstNode): Entry[] {
  const entries: Entry[] = [];
  const visit = (node: AstNode, parent: AstNode | null, key: string | null): void => {
    entries.push({ node, parent, key });
    for (const [childKey, value] of Object.entries(node)) {
      if (IGNORED_KEYS.has(childKey)) continue;
      for (const child of Array.isArray(value) ? value : [value]) {
        if (isNode(child)) visit(child, node, childKey);
      }
    }
  };
  visit(root, null, null);
  return entries;
}

function collectPatternBindings(pattern: AstNode | null | undefined, out: Set<string>): void {
  if (!pattern) return;
  switch (pattern.type) {
    case "Identifier":
      out.add(pattern.name as string);
      break;
    case "RestElement":
      collectPatternBindings(pattern.argument as AstNode | undefined, out);
      break;
    case "AssignmentPattern":
      collectPatternBindings(pattern.left as AstNode | undefined, out);
      break;
    case "ArrayPattern":
      for (const el of pattern.elements as (AstNode | null)[]) collectPatternBindings(el, out);
      break;
    case "ObjectPattern":
      for (const prop of pattern.properties as AstNode[]) {
        if (prop.type === "ObjectProperty") {
          collectPatternBindings(prop.value as AstNode | undefined, out);
        } else if (prop.type === "RestElement") {
          collectPatternBindings(prop.argument as AstNode | undefined, out);
        }
      }
      break;
    case "TSParameterProperty":
      collectPatternBindings(pattern.parameter as AstNode | undefined, out);
      break;
  }
}

function bindingNames(entries: Entry[]): Set<string> {
  const names = new Set<string>();
  const functions = set(
    "FunctionDeclaration FunctionExpression ArrowFunctionExpression ObjectMethod ClassMethod ClassPrivateMethod",
  );
  for (const { node } of entries) {
    const type = node.type;
    if (type === "VariableDeclarator") {
      collectPatternBindings(node.id as AstNode | undefined, names);
    } else if (
      type === "FunctionDeclaration" ||
      type === "FunctionExpression" ||
      type === "ClassDeclaration" ||
      type === "ClassExpression" ||
      type === "TSEnumDeclaration" ||
      type === "TSModuleDeclaration"
    ) {
      const id = node.id as AstNode | undefined;
      if (id?.type === "Identifier") names.add(id.name as string);
    } else if (type === "CatchClause") {
      collectPatternBindings(node.param as AstNode | undefined, names);
    }
    if (functions.has(type)) {
      for (const param of (node.params as AstNode[] | undefined) ?? []) {
        collectPatternBindings(param, names);
      }
    }
  }
  return names;
}

function jsxName(node: AstNode | undefined): string {
  if (!node) return "<unknown>";
  if (node.type === "JSXIdentifier") return node.name as string;
  if (node.type === "JSXMemberExpression") {
    return `${jsxName(node.object as AstNode | undefined)}.${jsxName(node.property as AstNode | undefined)}`;
  }
  if (node.type === "JSXNamespacedName") {
    return `${(node.namespace as AstNode).name as string}:${(node.name as AstNode).name as string}`;
  }
  return `<${node.type}>`;
}

function factoryCalleeName(callee: AstNode, factoryLocals: Set<string>): string | undefined {
  if (callee.type === "Identifier") {
    const name = callee.name as string;
    return FACTORY_NAMES.has(name) || factoryLocals.has(name) ? name : undefined;
  }
  if (callee.type === "MemberExpression" || callee.type === "OptionalMemberExpression") {
    if (callee.computed && (callee.property as AstNode).type !== "StringLiteral") {
      return undefined;
    }
    const prop = keyName(callee.property as AstNode);
    return prop && FACTORY_NAMES.has(prop) ? prop : undefined;
  }
  return undefined;
}

function hasMeowClass(node: AstNode | null): boolean {
  if (!node) return false;
  if (node.type === "StringLiteral" && String(node.value).includes("meow-")) return true;
  if (node.type === "TemplateLiteral") {
    const quasis = (node.quasis as AstNode[]).map(
      (q) => (q.value as { cooked?: string }).cooked ?? "",
    );
    if (quasis.some((text) => text.includes("meow-"))) return true;
  }
  for (const [key, value] of Object.entries(node)) {
    if (IGNORED_KEYS.has(key)) continue;
    for (const child of Array.isArray(value) ? value : [value]) {
      if (isNode(child) && hasMeowClass(child)) return true;
    }
  }
  return false;
}

function selectGroups(required: Set<string>): string[] {
  const candidates = [...required].map((name) => REQUIRED_GROUPS.get(name) ?? []);
  let best: { groups: string[]; cost: number } | undefined;
  for (let mask = 0; mask < 1 << GROUPS.length; mask++) {
    const chosen = new Set(GROUPS.filter((_, i) => (mask & (1 << i)) !== 0));
    if (!candidates.every((options) => options.some((group) => chosen.has(group)))) continue;
    const groups = GROUPS.filter((group) => chosen.has(group));
    const cost = groups.reduce((sum, group) => sum + (BROAD.has(group) ? 2 : 1), 0);
    if (
      !best ||
      groups.length < best.groups.length ||
      (groups.length === best.groups.length && cost < best.cost)
    )
      best = { groups, cost };
  }
  return best?.groups ?? [];
}

function snippetFor(groups: readonly string[], preset: string | undefined): string {
  const names = ["assembleMeowtailTheme", ...(preset ? [preset] : []), ...groups];
  const body = [
    ...(preset ? [`  preset: ${preset},`] : []),
    groups.length
      ? `  groups: [\n${groups.map((g) => `    ${g},`).join("\n")}\n  ],`
      : "  groups: [],",
  ];
  return `import { ${names.join(", ")} } from "meowtail/theme";\n\nconst theme = assembleMeowtailTheme({\n${body.join("\n")}\n});`;
}

/** Advises whether a single self-contained `.tsx` page can use `assembleMeowtailTheme`. */
export function analyzeMeowtailThemePage(source: string): ThemeAdvice {
  const reasons: string[] = [];
  const fail = (reason: string): void => {
    if (!reasons.includes(reason)) reasons.push(reason);
  };
  let program: AstNode;
  try {
    program = parse(source, { sourceType: "module", plugins: ["typescript", "jsx"] }).program;
  } catch (error) {
    return {
      safe: false,
      groups: [],
      reasons: [`parse error: ${error instanceof Error ? error.message : String(error)}`],
    };
  }

  const required = new Set<string>();
  const componentLocals = new Set<string>();
  const createMeowtailLocals = new Set<string>();
  const createRuntimeLocals = new Set<string>();
  const factoryLocals = new Set<string>();
  const presetBindings = new Map<string, string>();
  let defineImported = false;

  for (const stmt of program.body as AstNode[]) {
    if (stmt.type === "TSImportEqualsDeclaration") {
      fail("unsupported import-equals declaration");
      continue;
    }
    const src = stmt.source as AstNode | undefined;
    if (stmt.type === "ExportNamedDeclaration" || stmt.type === "ExportAllDeclaration") {
      if (src?.type === "StringLiteral") fail(`module re-export from "${src.value as string}"`);
      continue;
    }
    if (stmt.type !== "ImportDeclaration") continue;
    const specifier = src?.type === "StringLiteral" ? (src.value as string) : "";
    if (
      specifier.startsWith(".") ||
      specifier.startsWith("/") ||
      specifier.startsWith("file:") ||
      /^[A-Za-z]:[\\/]/.test(specifier)
    ) {
      fail(`local multi-file import "${specifier}"`);
    } else if (ESCAPE_PACKAGES.has(specifier)) fail(`escape-hatch module import "${specifier}"`);
    else if (!SAFE_PACKAGES.has(specifier)) fail(`opaque dependency import "${specifier}"`);
    else {
      const specs = stmt.specifiers as AstNode[];
      if (specs.length === 0) fail(`side-effect-only import from "${specifier}"`);
      for (const s of specs) {
        if (s.type === "ImportNamespaceSpecifier") {
          fail(`namespace import from "${specifier}"`);
          continue;
        }
        if (s.type !== "ImportSpecifier") {
          fail(`default import from "${specifier}"`);
          continue;
        }
        const imported = s.imported as AstNode;
        const name =
          imported.type === "Identifier" ? (imported.name as string) : String(imported.value ?? "");
        const local = (s.local as AstNode).name as string;
        if (stmt.importKind === "type" || s.importKind === "type") continue;
        if (specifier === "meowtail") {
          if (REQUIRED_GROUPS.has(name)) {
            required.add(name);
            componentLocals.add(local);
          } else fail(`uncovered Meowtail component or export "${name}"`);
        } else if (specifier === "meowtail/registry") {
          if (name === "createMeowtail") createMeowtailLocals.add(local);
          else fail(`unsupported meowtail/registry export "${name}"`);
        } else if (specifier === "meowtail/icons") {
          if (name === "Icon") componentLocals.add(local);
          else if (name !== "iconNames") fail(`unsupported meowtail/icons export "${name}"`);
        } else if (specifier === "meowtail/content") {
          if (REQUIRED_GROUPS.has(name)) {
            required.add(name);
            componentLocals.add(local);
          } else fail(`uncovered meowtail/content component "${name}"`);
        } else if (specifier === "meowtail/theme") {
          if (name === "defineMeowtailTheme") {
            if (local !== "defineMeowtailTheme")
              fail(`aliased defineMeowtailTheme import "${local}"`);
            else defineImported = true;
          } else if (PRESETS.has(name)) presetBindings.set(local, name);
          else if (name !== "uiTokens" && name !== "logoTokens")
            fail(`unsupported meowtail/theme export "${name}"`);
        } else {
          if (specifier === "meowjsx" && name === "createRuntime") createRuntimeLocals.add(local);
          if (FACTORY_NAMES.has(name)) factoryLocals.add(local);
        }
      }
    }
  }

  const entries = walk(program);
  const bindings = bindingNames(entries);
  const cleanCreateCalls = new Set<AstNode>();
  const createRefs: Entry[] = [];
  const defineCalls: AstNode[] = [];

  for (const local of componentLocals) {
    if (bindings.has(local)) fail(`shadowed component import "${local}"`);
  }
  for (const local of factoryLocals) {
    if (bindings.has(local)) fail(`shadowed JSX factory binding "${local}"`);
  }

  for (const entry of entries) {
    const { node, parent, key } = entry;
    if (node.type === "CallExpression" || node.type === "OptionalCallExpression") {
      const callee = node.callee as AstNode;
      const args = node.arguments as AstNode[];
      const factoryName = factoryCalleeName(callee, factoryLocals);
      if (callee.type === "Import") fail("dynamic import(...)");
      else if (callee.type === "Identifier" && createRuntimeLocals.has(callee.name as string)) {
        if (bindings.has(callee.name as string)) fail("shadowed createRuntime binding");
        const config = args[0];
        if (args.length !== 1 || config?.type !== "ObjectExpression") {
          fail("non-literal createRuntime configuration");
        } else {
          for (const prop of config.properties as AstNode[]) {
            if (prop.type === "SpreadElement") {
              fail("createRuntime configuration spread");
              continue;
            }
            if (
              prop.type !== "ObjectProperty" ||
              prop.computed ||
              keyName(prop.key as AstNode) !== "plugins"
            )
              continue;
            const value = prop.value as AstNode;
            const elements =
              value.type === "ArrayExpression" ? (value.elements as (AstNode | null)[]) : [];
            const el = elements.length === 1 ? elements[0] : null;
            const pluginCallee = el?.type === "CallExpression" ? (el.callee as AstNode) : null;
            const clean =
              el?.type === "CallExpression" &&
              pluginCallee?.type === "Identifier" &&
              createMeowtailLocals.has(pluginCallee.name as string) &&
              (el.arguments as AstNode[]).length === 0;
            if (clean) cleanCreateCalls.add(el);
            else fail("createRuntime plugins must be [createMeowtail()]");
          }
        }
      } else if (factoryName) {
        const first = args[0];
        const ok =
          first?.type === "StringLiteral" ||
          (first?.type === "Identifier" &&
            componentLocals.has(first.name as string) &&
            !bindings.has(first.name as string));
        if (!ok || args.some((arg) => arg.type === "SpreadElement")) {
          fail(`dynamic ${factoryName}(...) call`);
        }
      } else if (callee.type === "Identifier") {
        const name = callee.name as string;
        if (name === "require") fail("dynamic require(...)");
        else if (name === "raw") fail("raw(...) escape hatch");
      }
    } else if (node.type === "ImportExpression") fail("dynamic import(...)");
    else if (node.type === "JSXOpeningElement") {
      const nameNode = node.name as AstNode | undefined;
      if (nameNode?.type === "JSXIdentifier") {
        const name = nameNode.name as string;
        const isIntrinsic = /^[a-z]/.test(name);
        if (!isIntrinsic && !componentLocals.has(name)) {
          fail(`unrecognized JSX component "<${name}>"`);
        }
      } else if (nameNode?.type === "JSXMemberExpression") {
        fail(`member-expression JSX component "<${jsxName(nameNode)}>"`);
      } else {
        fail(`unsupported JSX element "<${jsxName(nameNode)}>"`);
      }
    } else if (node.type === "JSXSpreadAttribute") fail("JSX spread {...props}");
    else if (node.type === "JSXAttribute") {
      const rawName = node.name as AstNode | undefined;
      const name =
        rawName?.type === "JSXIdentifier"
          ? (rawName.name as string)
          : rawName?.type === "JSXNamespacedName"
            ? `${(rawName.namespace as AstNode).name}:${(rawName.name as AstNode).name}`
            : undefined;
      if (name === "data-slot" || name === "data-meowcss-part") fail(`direct ${name} attribute`);
      else if (name === "dangerouslySetInnerHTML") fail("dangerouslySetInnerHTML escape hatch");
      else if (
        (name === "class" || name === "className") &&
        hasMeowClass(node.value as AstNode | null)
      )
        fail("direct meow-* class attribute");
    } else if (node.type === "ObjectProperty" && (node.key as AstNode).type === "StringLiteral") {
      const name = keyName(node.key as AstNode);
      if (name && ESCAPE_KEYS.has(name)) fail(`${name} escape hatch`);
    } else if (node.type === "MemberExpression" || node.type === "OptionalMemberExpression") {
      const prop = node.property as AstNode;
      if (!node.computed && prop.type === "Identifier" && ESCAPE_KEYS.has(prop.name as string))
        fail(`${prop.name as string} escape hatch`);
    } else if (node.type === "Identifier") {
      const name = node.name as string;
      if (ESCAPE_KEYS.has(name)) fail(`${name} escape hatch`);
      else if (name === "dangerouslySetInnerHTML" || name === "innerHTML")
        fail(`${name} escape hatch`);
      else if (createMeowtailLocals.has(name) && !(parent?.type.startsWith("Import") ?? false))
        createRefs.push(entry);
      else if (name === "defineMeowtailTheme" && !(parent?.type.startsWith("Import") ?? false)) {
        if (!parent || parent.type !== "CallExpression" || key !== "callee")
          fail("aliased or non-direct defineMeowtailTheme reference");
        else defineCalls.push(parent);
      }
    }
  }

  for (const { parent, key } of createRefs) {
    if (
      parent?.type !== "CallExpression" ||
      key !== "callee" ||
      (parent.arguments as AstNode[]).length !== 0 ||
      !cleanCreateCalls.has(parent)
    )
      fail("createMeowtail used outside createRuntime({ plugins: [createMeowtail()] })");
  }

  if (!defineImported)
    fail('missing direct value import of defineMeowtailTheme from "meowtail/theme"');
  if (bindings.has("defineMeowtailTheme")) fail("shadowed defineMeowtailTheme binding");
  if (defineCalls.length !== 1)
    fail(`expected exactly one defineMeowtailTheme call, found ${defineCalls.length}`);

  let preset: string | undefined;
  if (defineCalls.length === 1) {
    const args = defineCalls[0]!.arguments as AstNode[];
    if (args.length === 0) {
      // Bare `defineMeowtailTheme()` uses the standard preset.
    } else if (args.length === 1 && args[0]!.type === "ObjectExpression") {
      const props = args[0]!.properties as AstNode[];
      if (props.length !== 1) {
        const keys = props.map((p) =>
          p.type === "ObjectProperty" ? (keyName(p.key as AstNode) ?? "computed") : p.type,
        );
        fail(`complex defineMeowtailTheme configuration: ${keys.join(", ")}`);
      } else {
        const prop = props[0]!;
        const propKey = prop.type === "ObjectProperty" ? keyName(prop.key as AstNode) : undefined;
        if (prop.type !== "ObjectProperty" || prop.computed || prop.method) {
          fail("non-literal defineMeowtailTheme configuration");
        } else if (propKey !== "preset") {
          fail(`complex defineMeowtailTheme configuration: ${propKey ?? "computed"}`);
        } else {
          const value = prop.value as AstNode;
          const canonical =
            value.type === "Identifier" ? presetBindings.get(value.name as string) : undefined;
          if (!canonical) fail("custom or unknown preset configuration");
          else if (bindings.has(value.name as string)) fail("shadowed preset binding");
          else preset = canonical;
        }
      }
    } else fail("non-literal defineMeowtailTheme configuration");
  }

  if (reasons.length > 0) return { safe: false, groups: [], reasons };
  const groups = selectGroups(required);
  return {
    safe: true,
    groups,
    ...(preset ? { preset } : {}),
    snippet: snippetFor(groups, preset),
    reasons: [],
  };
}

export function formatThemeAdvice(advice: ThemeAdvice): string {
  if (!advice.safe) {
    return [
      "Keep defineMeowtailTheme (full theme); static analysis could not confirm a minimal group set:",
      ...advice.reasons.map((reason) => `- ${reason}`),
    ].join("\n");
  }
  return [
    "Candidate for assembleMeowtailTheme based on static analysis (not a guarantee of absolute safety).",
    "Still inspect any content, components, or markup supplied dynamically by the host before migrating.",
    `Groups: ${advice.groups.join(", ") || "(none)"}`,
    `Preset: ${advice.preset ?? "standard (default)"}`,
    "",
    advice.snippet ?? "",
  ].join("\n");
}

if (import.meta.main) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: bun scripts/meowtail-theme-advisor.ts <file.tsx>");
    process.exitCode = 2;
  } else {
    try {
      console.log(
        formatThemeAdvice(analyzeMeowtailThemePage(await readFile(resolve(file), "utf8"))),
      );
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 2;
    }
  }
}
