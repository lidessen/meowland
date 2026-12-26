import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";

interface TextEdit {
  start: number;
  end: number;
  text: string;
}

interface OptionsLike {
  when(values: Record<string, string>): { toString(): string };
  attribute(axis: string): string;
}

interface AstNode {
  type: string;
  start: number;
  end: number;
  [key: string]: unknown;
}

type ParseFn = (
  source: string,
  options: { sourceType: "module" },
) => {
  program: { body: AstNode[] };
};

// TypeScript 7.0.2 no longer exposes `ts.createSourceFile`; reuse the workspace's pinned
// `@babel/parser` (declared in `packages/meowbook/package.json`) so root build scripts stay free
// of extra dependencies and lockfile changes.
const requireFromMeowbook = createRequire(
  resolve(import.meta.dir, "..", "packages/meowbook/package.json"),
);
const { parse } = requireFromMeowbook("@babel/parser") as { parse: ParseFn };

const IGNORED_KEYS = new Set([
  "loc",
  "start",
  "end",
  "leadingComments",
  "trailingComments",
  "innerComments",
]);

function isAstNode(value: unknown): value is AstNode {
  return typeof value === "object" && value !== null && typeof (value as AstNode).type === "string";
}

function forEachChild(
  node: AstNode,
  visitor: (child: AstNode, parent: AstNode, key: string) => void,
): void {
  for (const [key, value] of Object.entries(node)) {
    if (IGNORED_KEYS.has(key)) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (isAstNode(item)) visitor(item, node, key);
      }
    } else if (isAstNode(value)) {
      visitor(value, node, key);
    }
  }
}

function parseModule(source: string): AstNode {
  return parse(source, { sourceType: "module" }).program as unknown as AstNode;
}

function applyEdits(source: string, edits: TextEdit[]): string {
  if (!edits.length) return source;
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  let out = source;
  for (const edit of sorted) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  }
  return out;
}

function escapeTemplateText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

function isCssTag(node: AstNode): node is AstNode & { tag: AstNode; quasi: AstNode } {
  return (
    node.type === "TaggedTemplateExpression" &&
    isAstNode(node.tag) &&
    node.tag.type === "Identifier" &&
    node.tag.name === "css" &&
    isAstNode(node.quasi) &&
    node.quasi.type === "TemplateLiteral"
  );
}

function staticStringValue(node: AstNode): string | undefined {
  if (node.type === "StringLiteral") return node.value as string;
  if (
    node.type === "TemplateLiteral" &&
    Array.isArray(node.expressions) &&
    node.expressions.length === 0 &&
    Array.isArray(node.quasis) &&
    node.quasis.length === 1
  ) {
    const quasi = node.quasis[0] as { value?: { cooked?: string | null } };
    return typeof quasi.value?.cooked === "string" ? quasi.value.cooked : undefined;
  }
  return undefined;
}

function staticObjectLiteral(node: AstNode): Record<string, string> | undefined {
  if (node.type !== "ObjectExpression" || !Array.isArray(node.properties)) return undefined;
  const result: Record<string, string> = Object.create(null);
  for (const prop of node.properties) {
    if (!isAstNode(prop) || prop.type !== "ObjectProperty" || prop.computed) return undefined;
    const keyNode = prop.key as AstNode;
    let key: string | undefined;
    if (keyNode.type === "Identifier") key = keyNode.name as string;
    else if (keyNode.type === "StringLiteral") key = keyNode.value as string;
    else return undefined;
    const value = staticStringValue(prop.value as AstNode);
    if (value === undefined) return undefined;
    result[key] = value;
  }
  return result;
}

function isFunctionLikeBoundary(node: AstNode): boolean {
  return (
    node.type === "FunctionDeclaration" ||
    node.type === "FunctionExpression" ||
    node.type === "ArrowFunctionExpression" ||
    node.type === "ObjectMethod" ||
    node.type === "ClassMethod" ||
    node.type === "ClassPrivateMethod" ||
    node.type === "ClassDeclaration" ||
    node.type === "ClassExpression"
  );
}

function isIdentifierReference(node: AstNode, parent: AstNode | null, key: string | null): boolean {
  if (!parent) return true;
  if (
    parent.type === "ImportSpecifier" ||
    parent.type === "ImportDefaultSpecifier" ||
    parent.type === "ImportNamespaceSpecifier"
  )
    return false;
  if (parent.type === "MemberExpression" && key === "property" && !parent.computed) return false;
  if (parent.type === "OptionalMemberExpression" && key === "property" && !parent.computed)
    return false;
  if (parent.type === "ObjectProperty" && key === "key" && !parent.computed) return false;
  if (parent.type === "VariableDeclarator" && key === "id") return false;
  if (parent.type === "ObjectMethod" && key === "key" && !parent.computed) return false;
  if (parent.type === "ClassMethod" && key === "key" && !parent.computed) return false;
  if (
    (parent.type === "ExportSpecifier" && key === "exported") ||
    (parent.type === "FunctionDeclaration" && key === "id") ||
    (parent.type === "ClassDeclaration" && key === "id")
  )
    return false;
  return node.type === "Identifier";
}

function collectOptionImports(
  program: AstNode,
): { local: string; imported: string; specifier: string }[] {
  const found: { local: string; imported: string; specifier: string }[] = [];
  const body = program.body as AstNode[];
  for (const stmt of body) {
    if (stmt.type !== "ImportDeclaration") continue;
    const sourceNode = stmt.source as AstNode | undefined;
    const specifier =
      sourceNode?.type === "StringLiteral" ? (sourceNode.value as string) : undefined;
    if (!specifier || !specifier.endsWith(".options.js")) continue;
    for (const spec of stmt.specifiers as AstNode[]) {
      if (spec.type !== "ImportSpecifier") continue;
      if (spec.importKind === "type") continue;
      const imported = spec.imported as AstNode;
      const local = spec.local as AstNode;
      const importedName =
        imported.type === "Identifier" ? (imported.name as string) : (imported.value as string);
      found.push({
        local: local.name as string,
        imported: importedName,
        specifier,
      });
    }
  }
  return found;
}

function resolveOptionCall(
  expr: AstNode,
  optionsMap: ReadonlyMap<string, OptionsLike>,
): string | undefined {
  if (expr.type !== "CallExpression") return undefined;
  const args = expr.arguments as AstNode[];
  if (args.length !== 1) return undefined;
  const callee = expr.callee as AstNode;
  if (callee.type !== "MemberExpression" || callee.computed) return undefined;
  const obj = callee.object as AstNode;
  const prop = callee.property as AstNode;
  if (obj.type !== "Identifier" || prop.type !== "Identifier") return undefined;
  const opt = optionsMap.get(obj.name as string);
  if (!opt) return undefined;
  const method = prop.name as string;
  const arg = args[0]!;
  try {
    if (method === "attribute") {
      const axis = staticStringValue(arg);
      if (axis === undefined) return undefined;
      return String(opt.attribute(axis));
    }
    if (method === "when") {
      const choices = staticObjectLiteral(arg);
      if (!choices) return undefined;
      return String(opt.when(choices));
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function rebuildTemplateWithInlinedOptions(
  source: string,
  quasi: AstNode,
  optionsMap: ReadonlyMap<string, OptionsLike>,
): string | undefined {
  const expressions = quasi.expressions as AstNode[];
  const quasis = quasi.quasis as (AstNode & { value: { cooked: string | null; raw: string } })[];
  if (!expressions.length) return undefined;

  const firstText = quasis[0]!.value.cooked ?? quasis[0]!.value.raw;
  const parts: ({ kind: "text"; text: string } | { kind: "expr"; raw: string })[] = [
    { kind: "text", text: firstText },
  ];
  let changed = false;
  for (let i = 0; i < expressions.length; i++) {
    const expr = expressions[i]!;
    const tail = quasis[i + 1]!;
    const tailText = tail.value.cooked ?? tail.value.raw;
    const resolved = resolveOptionCall(expr, optionsMap);
    if (resolved !== undefined) {
      changed = true;
      const last = parts.at(-1)!;
      if (last.kind === "text") last.text += resolved + tailText;
      else parts.push({ kind: "text", text: resolved + tailText });
    } else {
      parts.push({ kind: "expr", raw: source.slice(expr.start, expr.end) });
      parts.push({ kind: "text", text: tailText });
    }
  }
  if (!changed) return undefined;
  let out = "`";
  for (const part of parts) {
    if (part.kind === "text") out += escapeTemplateText(part.text);
    else out += `\${${part.raw}}`;
  }
  return out + "`";
}

function pruneUnusedNamedImports(
  source: string,
  matchesSpecifier: (specifier: string) => boolean,
  names: Set<string>,
): string {
  if (!names.size) return source;
  const program = parseModule(source);
  const used = new Set<string>();
  const visit = (node: AstNode, parent: AstNode | null, key: string | null) => {
    if (
      node.type === "Identifier" &&
      names.has(node.name as string) &&
      isIdentifierReference(node, parent, key)
    ) {
      used.add(node.name as string);
    }
    forEachChild(node, visit);
  };
  visit(program, null, null);

  const edits: TextEdit[] = [];
  for (const stmt of program.body as AstNode[]) {
    if (stmt.type !== "ImportDeclaration") continue;
    const sourceNode = stmt.source as AstNode | undefined;
    if (sourceNode?.type !== "StringLiteral" || !matchesSpecifier(sourceNode.value as string))
      continue;
    const specifiers = stmt.specifiers as AstNode[];
    const named = specifiers.filter((s) => s.type === "ImportSpecifier");
    if (!named.length) continue;
    const kept = specifiers.filter((s) => {
      if (s.type !== "ImportSpecifier") return true;
      const localName = (s.local as AstNode).name as string;
      return !names.has(localName) || used.has(localName);
    });
    if (kept.length === specifiers.length) continue;
    if (kept.length === 0) {
      let end = stmt.end;
      if (source[end] === "\r") end++;
      if (source[end] === "\n") end++;
      edits.push({ start: stmt.start, end, text: "" });
    } else {
      const hasDefault = kept.some((s) => s.type !== "ImportSpecifier");
      const keptNamed = kept.filter((s) => s.type === "ImportSpecifier");
      const firstNamed = named[0]!;
      const lastNamed = named.at(-1)!;
      if (keptNamed.length === 0 && hasDefault) {
        // Drop `, { ... }` before `from`.
        const before = source.lastIndexOf(",", firstNamed.start);
        const after = source.indexOf("}", lastNamed.end);
        if (before >= 0 && after >= 0) edits.push({ start: before, end: after + 1, text: "" });
      } else {
        const open = source.lastIndexOf("{", firstNamed.start);
        const close = source.indexOf("}", lastNamed.end);
        if (open >= 0 && close >= 0) {
          const text = keptNamed.map((s) => source.slice(s.start, s.end)).join(", ");
          edits.push({ start: open + 1, end: close, text: ` ${text} ` });
        }
      }
    }
  }
  return applyEdits(source, edits);
}

function pruneUnusedOptionImports(source: string, names: Set<string>): string {
  return pruneUnusedNamedImports(source, (specifier) => specifier.endsWith(".options.js"), names);
}

// A module initializer can only introduce a shadowing binding inside a function or class.
function visitModuleInitializers(program: AstNode, visit: (node: AstNode) => boolean): void {
  const walk = (node: AstNode) => {
    if (isFunctionLikeBoundary(node) || visit(node)) return;
    forEachChild(node, walk);
  };
  for (const statement of program.body as AstNode[]) {
    const declaration =
      statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
    if (!isAstNode(declaration) || declaration.type !== "VariableDeclaration") continue;
    for (const { init } of declaration.declarations as AstNode[]) {
      if (isAstNode(init)) walk(init);
    }
  }
}

/**
 * Inlines static option selectors in module-scope initializers. Only css template
 * interpolations can inline when(), whose result is a Condition rather than a string.
 */
export async function inlineStaticOptionsCalls(
  fileName: string,
  source: string,
  resolveOptions?: (specifier: string, exportName: string) => Promise<OptionsLike | undefined>,
): Promise<string> {
  if (!source.includes(".options.js")) return source;
  const program = parseModule(source);
  const imports = collectOptionImports(program);
  if (!imports.length) return source;

  const optionsMap = new Map<string, OptionsLike>();
  const moduleCache = new Map<string, Record<string, unknown>>();
  for (const entry of imports) {
    let candidate: OptionsLike | undefined;
    if (resolveOptions) {
      candidate = await resolveOptions(entry.specifier, entry.imported);
    } else {
      const target = resolve(dirname(fileName), entry.specifier);
      let mod = moduleCache.get(target);
      if (!mod) {
        mod = (await import(target)) as Record<string, unknown>;
        moduleCache.set(target, mod);
      }
      const value = mod[entry.imported] as Partial<OptionsLike> | undefined;
      if (value && typeof value.when === "function" && typeof value.attribute === "function") {
        candidate = value as OptionsLike;
      }
    }
    if (candidate) optionsMap.set(entry.local, candidate);
  }
  if (!optionsMap.size) return source;

  const edits: TextEdit[] = [];
  visitModuleInitializers(program, (node) => {
    if (!isCssTag(node)) return false;
    const rebuilt = rebuildTemplateWithInlinedOptions(source, node.quasi, optionsMap);
    if (rebuilt === undefined) return false;
    edits.push({ start: node.quasi.start, end: node.quasi.end, text: rebuilt });
    return true;
  });

  const updated = applyEdits(source, edits);
  const attributeEdits: TextEdit[] = [];
  visitModuleInitializers(edits.length ? parseModule(updated) : program, (node) => {
    const callee = node.type === "CallExpression" ? node.callee : undefined;
    if (!isAstNode(callee) || callee.type !== "MemberExpression") return false;
    const property = callee.property;
    if (!isAstNode(property) || property.type !== "Identifier" || property.name !== "attribute") {
      return false;
    }
    const resolved = resolveOptionCall(node, optionsMap);
    if (resolved === undefined) return false;
    attributeEdits.push({ start: node.start, end: node.end, text: JSON.stringify(resolved) });
    return true;
  });
  if (!edits.length && !attributeEdits.length) return source;
  return pruneUnusedOptionImports(applyEdits(updated, attributeEdits), new Set(optionsMap.keys()));
}

function findUiTokensLocal(program: AstNode): string | undefined {
  for (const stmt of program.body as AstNode[]) {
    if (stmt.type !== "ImportDeclaration") continue;
    const sourceNode = stmt.source as AstNode | undefined;
    const spec = sourceNode?.type === "StringLiteral" ? (sourceNode.value as string) : undefined;
    if (!spec || (spec !== "./tokens.js" && !spec.endsWith("/tokens.js"))) continue;
    for (const s of stmt.specifiers as AstNode[]) {
      if (s.type !== "ImportSpecifier" || s.importKind === "type") continue;
      const imported = s.imported as AstNode;
      const name =
        imported.type === "Identifier" ? (imported.name as string) : (imported.value as string);
      if (name === "uiTokens") return (s.local as AstNode).name as string;
    }
  }
  return undefined;
}

function staticTokenChain(
  node: AstNode,
  parent: AstNode | null,
  key: string | null,
  rootName: string,
): { chain: string; node: AstNode } | undefined {
  if (node.type !== "MemberExpression" || node.computed) return undefined;
  // Only match the maximal static chain, and exclude dynamic indexing or direct method calls.
  if (parent && parent.type === "MemberExpression" && key === "object") return undefined;
  if (parent && parent.type === "OptionalMemberExpression" && key === "object") return undefined;
  if (parent && parent.type === "CallExpression" && key === "callee") return undefined;

  const parts: string[] = [];
  let cursor: AstNode = node;
  while (cursor.type === "MemberExpression" && !cursor.computed) {
    const prop = cursor.property as AstNode;
    if (prop.type !== "Identifier") return undefined;
    parts.unshift(prop.name as string);
    cursor = cursor.object as AstNode;
  }
  if (cursor.type !== "Identifier" || cursor.name !== rootName || parts.length === 0)
    return undefined;
  // Skip `.name` property reads (raw custom property strings rather than token refs).
  if (parts.at(-1) === "name") return undefined;
  return { chain: parts.join("."), node };
}

function collectTopLevelTokenChains(program: AstNode, local: string): Map<string, AstNode[]> {
  const occurrences = new Map<string, AstNode[]>();
  const collectInExpr = (node: AstNode, parent: AstNode | null, key: string | null) => {
    if (isFunctionLikeBoundary(node)) return;
    const match = staticTokenChain(node, parent, key, local);
    if (match) {
      const list = occurrences.get(match.chain);
      if (list) list.push(match.node);
      else occurrences.set(match.chain, [match.node]);
      return;
    }
    forEachChild(node, collectInExpr);
  };
  const visitTopLevel = (node: AstNode) => {
    if (isFunctionLikeBoundary(node)) return;
    if (isCssTag(node)) {
      for (const expr of node.quasi.expressions as AstNode[])
        collectInExpr(expr, node.quasi, "expressions");
      return;
    }
    forEachChild(node, visitTopLevel);
  };
  for (const stmt of program.body as AstNode[]) visitTopLevel(stmt);
  return occurrences;
}

function collectAllIdentifiers(program: AstNode): Set<string> {
  const ids = new Set<string>();
  const visit = (node: AstNode) => {
    if (node.type === "Identifier") ids.add(node.name as string);
    forEachChild(node, visit);
  };
  visit(program);
  return ids;
}

function insertAfterImports(source: string, program: AstNode, text: string): TextEdit {
  let lastImportEnd = 0;
  for (const stmt of program.body as AstNode[]) {
    if (stmt.type === "ImportDeclaration") lastImportEnd = stmt.end;
    else break;
  }
  if (lastImportEnd > 0) {
    let insertAt = lastImportEnd;
    if (source[insertAt] === "\r") insertAt++;
    if (source[insertAt] === "\n") insertAt++;
    return { start: insertAt, end: insertAt, text };
  }
  return { start: 0, end: 0, text };
}

/**
 * Hoists pure static `uiTokens.*` property-access chains used at least `minOccurrences` times
 * across top-level `css` tagged templates into one shared `_token-refs.js` module so every theme
 * file uses the same canonical binding (preserving gzip dictionary matches and tree-shaking with
 * `sideEffects: false`). Dynamic indexing, nested functions/classes, and `.name` reads are
 * excluded.
 */
export async function hoistSharedUiTokenRefs(
  themeDir: string,
  jsFiles: readonly string[],
  minOccurrences = 3,
): Promise<{ helperFile?: string; hoistedCount: number; updatedFiles: number }> {
  interface FileEntry {
    file: string;
    source: string;
    program: AstNode;
    local: string;
    occurrences: Map<string, AstNode[]>;
  }
  const entries: FileEntry[] = [];
  const totalCounts = new Map<string, number>();

  for (const file of [...jsFiles].sort()) {
    if (!file.endsWith(".styles.js")) continue;
    const source = await readFile(file, "utf8");
    if (!source.includes("tokens.js")) continue;
    const program = parseModule(source);
    const local = findUiTokensLocal(program);
    if (!local) continue;
    const occurrences = collectTopLevelTokenChains(program, local);
    if (!occurrences.size) continue;
    entries.push({ file, source, program, local, occurrences });
    for (const [chain, nodes] of occurrences) {
      totalCounts.set(chain, (totalCounts.get(chain) ?? 0) + nodes.length);
    }
  }

  const hoisted = [...totalCounts.entries()]
    .filter(([, count]) => count >= minOccurrences)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"));
  if (!hoisted.length) return { hoistedCount: 0, updatedFiles: 0 };

  const helperName = "_token-refs.js";
  const helperFile = resolve(themeDir, helperName);
  const chainToExport = new Map<string, string>();
  const exportLines = ['import { uiTokens as _u } from "./tokens.js";'];
  hoisted.forEach(([chain], index) => {
    const id = `t${index}`;
    chainToExport.set(chain, id);
    exportLines.push(`export const ${id} = _u.${chain};`);
  });

  let updatedFiles = 0;
  for (const entry of entries) {
    const edits: TextEdit[] = [];
    const usedIds = collectAllIdentifiers(entry.program);
    const importSpecs: string[] = [];
    let counter = 0;
    const nextAlias = (preferred: string): string => {
      let candidate = preferred;
      while (usedIds.has(candidate)) candidate = `_t${counter++}`;
      usedIds.add(candidate);
      return candidate;
    };

    for (const [chain, nodes] of entry.occurrences) {
      const exportId = chainToExport.get(chain);
      if (!exportId) continue;
      const localAlias = nextAlias(`_${exportId}`);
      importSpecs.push(localAlias === exportId ? exportId : `${exportId} as ${localAlias}`);
      for (const node of nodes) {
        edits.push({ start: node.start, end: node.end, text: localAlias });
      }
    }
    if (!importSpecs.length) continue;

    let rel = relative(dirname(entry.file), helperFile).replace(/\\/g, "/");
    if (!rel.startsWith(".")) rel = `./${rel}`;
    edits.push(
      insertAfterImports(
        entry.source,
        entry.program,
        `import { ${importSpecs.join(", ")} } from ${JSON.stringify(rel)};\n`,
      ),
    );
    await writeFile(entry.file, applyEdits(entry.source, edits));
    updatedFiles++;
  }

  if (updatedFiles > 0) {
    await writeFile(helperFile, exportLines.join("\n") + "\n");
    return { helperFile, hoistedCount: hoisted.length, updatedFiles };
  }
  return { hoistedCount: 0, updatedFiles: 0 };
}

function findPartsLocal(program: AstNode): string | undefined {
  for (const stmt of program.body as AstNode[]) {
    if (stmt.type !== "ImportDeclaration") continue;
    const sourceNode = stmt.source as AstNode | undefined;
    if (sourceNode?.type !== "StringLiteral" || sourceNode.value !== "meowcss/meowjsx") continue;
    for (const spec of stmt.specifiers as AstNode[]) {
      if (spec.type !== "ImportSpecifier" || spec.importKind === "type") continue;
      const imported = spec.imported as AstNode;
      const name =
        imported.type === "Identifier" ? (imported.name as string) : (imported.value as string);
      if (name === "parts") return (spec.local as AstNode).name as string;
    }
  }
  return undefined;
}

/**
 * Hoists module-scope static `parts("<name>")` calls from theme `.styles.js` files into one shared
 * `_part-refs.js` module with `@__PURE__` annotations. Sharing one module eliminates
 * duplicate `parts()` calls, keeps style templates contiguous for gzip, and preserves full
 * tree-shaking for on-demand consumers.
 */
export async function hoistSharedPartRefs(
  themeDir: string,
  jsFiles: readonly string[],
): Promise<{ helperFile?: string; hoistedCount: number; updatedFiles: number }> {
  const entries: {
    file: string;
    source: string;
    program: AstNode;
    local: string;
    calls: { name: string; node: AstNode; bindingName?: string; declaratorStmt?: AstNode }[];
  }[] = [];
  const counts = new Map<string, number>();

  for (const file of [...jsFiles].sort()) {
    if (!file.endsWith(".styles.js")) continue;
    const source = await readFile(file, "utf8");
    if (!source.includes("meowcss/meowjsx")) continue;
    const program = parseModule(source);
    const local = findPartsLocal(program);
    if (!local) continue;
    const calls: { name: string; node: AstNode; bindingName?: string; declaratorStmt?: AstNode }[] =
      [];
    for (const stmt of program.body as AstNode[]) {
      const declaration = stmt.type === "ExportNamedDeclaration" ? stmt.declaration : stmt;
      if (
        isAstNode(declaration) &&
        declaration.type === "VariableDeclaration" &&
        declaration.kind === "const" &&
        Array.isArray(declaration.declarations) &&
        declaration.declarations.length === 1
      ) {
        const declarator = declaration.declarations[0] as AstNode;
        const id = declarator.id as AstNode | undefined;
        const init = declarator.init as AstNode | undefined;
        if (
          stmt.type !== "ExportNamedDeclaration" &&
          id?.type === "Identifier" &&
          init?.type === "CallExpression"
        ) {
          const callee = init.callee as AstNode;
          const args = init.arguments as AstNode[];
          if (callee.type === "Identifier" && callee.name === local && args.length === 1) {
            const componentName = staticStringValue(args[0]!);
            if (componentName !== undefined) {
              calls.push({
                name: componentName,
                node: init,
                bindingName: id.name as string,
                declaratorStmt: stmt,
              });
              continue;
            }
          }
        }
      }
      const walk = (node: AstNode) => {
        if (isFunctionLikeBoundary(node)) return;
        if (node.type === "CallExpression") {
          const callee = node.callee as AstNode;
          const args = node.arguments as AstNode[];
          if (callee.type === "Identifier" && callee.name === local && args.length === 1) {
            const componentName = staticStringValue(args[0]!);
            if (componentName !== undefined) {
              calls.push({ name: componentName, node });
              return;
            }
          }
        }
        forEachChild(node, walk);
      };
      if (isAstNode(declaration) && declaration.type === "VariableDeclaration") {
        for (const { init } of declaration.declarations as AstNode[]) {
          if (isAstNode(init)) walk(init);
        }
      }
    }
    if (!calls.length) continue;
    entries.push({ file, source, program, local, calls });
    for (const call of calls) counts.set(call.name, (counts.get(call.name) ?? 0) + 1);
  }

  const hoisted = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "en"),
  );
  if (!hoisted.length) return { hoistedCount: 0, updatedFiles: 0 };

  const helperFile = resolve(themeDir, "_part-refs.js");
  const nameToExport = new Map<string, string>();
  const exportLines = ['import { parts as _p } from "meowcss/meowjsx";'];
  hoisted.forEach(([name], index) => {
    const id = `p${index}`;
    nameToExport.set(name, id);
    exportLines.push(`export const ${id} = /* @__PURE__ */ _p(${JSON.stringify(name)});`);
  });

  let updatedFiles = 0;
  for (const entry of entries) {
    const edits: TextEdit[] = [];
    const usedIds = collectAllIdentifiers(entry.program);
    const aliasByName = new Map<string, string>();
    const importedBindings = new Set<string>();
    const importSpecs: string[] = [];
    let counter = 0;
    const nextAlias = (preferred: string): string => {
      let candidate = preferred;
      while (usedIds.has(candidate)) candidate = `_p${counter++}`;
      usedIds.add(candidate);
      return candidate;
    };

    for (const call of entry.calls) {
      const exportId = nameToExport.get(call.name);
      if (!exportId) continue;
      if (call.bindingName && call.declaratorStmt && !importedBindings.has(call.bindingName)) {
        // Reuse the file's own const identifier as the import alias to avoid an extra binding.
        importedBindings.add(call.bindingName);
        if (!aliasByName.has(call.name)) aliasByName.set(call.name, call.bindingName);
        importSpecs.push(`${exportId} as ${call.bindingName}`);
        let end = call.declaratorStmt.end;
        if (entry.source[end] === "\r") end++;
        if (entry.source[end] === "\n") end++;
        edits.push({ start: call.declaratorStmt.start, end, text: "" });
      } else {
        let localAlias = aliasByName.get(call.name);
        if (!localAlias) {
          localAlias = nextAlias(`_${exportId}`);
          aliasByName.set(call.name, localAlias);
          importSpecs.push(`${exportId} as ${localAlias}`);
        }
        edits.push({ start: call.node.start, end: call.node.end, text: localAlias });
      }
    }
    if (!importSpecs.length) continue;

    let rel = relative(dirname(entry.file), helperFile).replace(/\\/g, "/");
    if (!rel.startsWith(".")) rel = `./${rel}`;
    edits.push(
      insertAfterImports(
        entry.source,
        entry.program,
        `import { ${importSpecs.join(", ")} } from ${JSON.stringify(rel)};\n`,
      ),
    );
    const updated = pruneUnusedNamedImports(
      applyEdits(entry.source, edits),
      (specifier) => specifier === "meowcss/meowjsx",
      new Set([entry.local]),
    );
    await writeFile(entry.file, updated);
    updatedFiles++;
  }

  if (updatedFiles > 0) {
    await writeFile(helperFile, exportLines.join("\n") + "\n");
    return { helperFile, hoistedCount: hoisted.length, updatedFiles };
  }
  return { hoistedCount: 0, updatedFiles: 0 };
}

const RGB_PERCENT_LITERAL = /^rgb\((\d{1,3}) (\d{1,3}) (\d{1,3}) \/ (\d+(?:\.\d+)?)%\)$/;

/**
 * Rewrites standalone `"rgb(R G B / A%)"` string literals inside `palettes.js` to calls to a local
 * hex-alpha formatter so repeated `rgb(... / ...%)` syntax shrinks while producing byte-for-byte
 * identical runtime CSS color strings.
 */
export function compactPaletteRgb(source: string): { source: string; replacedCount: number } {
  if (!source.includes("rgb(")) return { source, replacedCount: 0 };
  const program = parseModule(source);
  const usedIds = collectAllIdentifiers(program);
  let helperName = "_a";
  let suffix = 0;
  while (usedIds.has(helperName)) helperName = `_a${suffix++}`;

  const edits: TextEdit[] = [];
  const visit = (node: AstNode, parent: AstNode | null, key: string | null) => {
    if (
      node.type === "StringLiteral" &&
      !(parent?.type === "ObjectProperty" && key === "key" && !parent.computed) &&
      parent?.type !== "ImportDeclaration"
    ) {
      const value = node.value as string;
      const match = RGB_PERCENT_LITERAL.exec(value);
      if (match) {
        const r = Number(match[1]);
        const g = Number(match[2]);
        const b = Number(match[3]);
        const alpha = match[4]!;
        if (r <= 255 && g <= 255 && b <= 255) {
          const hex =
            "#" + [r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("");
          edits.push({
            start: node.start,
            end: node.end,
            text: `${helperName}(${JSON.stringify(hex)},${alpha})`,
          });
        }
      }
      return;
    }
    forEachChild(node, visit);
  };
  visit(program, null, null);
  if (!edits.length) return { source, replacedCount: 0 };

  edits.push(
    insertAfterImports(
      source,
      program,
      `/* @__NO_SIDE_EFFECTS__ */ function ${helperName}(h,a){const n=parseInt(h.slice(1),16);return \`rgb(\${n>>16} \${n>>8&255} \${n&255} / \${a}%)\`;}\n`,
    ),
  );
  return { source: applyEdits(source, edits), replacedCount: edits.length - 1 };
}
