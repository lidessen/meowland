import { dirname, resolve } from "node:path";
import { blockEnd } from "./code";

interface SourceBindings {
  functions: Map<string, string>;
  imports: Map<string, { file: string; name: string }>;
}

let transpilers: { ts: Bun.Transpiler; tsx: Bun.Transpiler } | undefined;

/**
 * Both transpilers are created on first use, so importing the catalog never requires Bun at
 * module load; `readSourceBindings` is only called from Bun-side catalog reads.
 */
function sourceTranspiler(tsxLoader: boolean): Bun.Transpiler {
  transpilers ??= {
    ts: new Bun.Transpiler({ loader: "ts" }),
    tsx: new Bun.Transpiler({ loader: "tsx" }),
  };
  return tsxLoader ? transpilers.tsx : transpilers.ts;
}

/**
 * JSX and binding objects both become quoted prop keys. Read the emitted functions so
 * JSX comments, TypeScript declarations and selectors in styles do not become DOM props.
 */
export function readSourceBindings(file: string, source: string): SourceBindings {
  const code = sourceTranspiler(file.endsWith(".tsx")).transformSync(source);
  const functions = new Map<string, string>();
  for (const match of code.matchAll(/^(?:export )?(?:async )?function ([\w$]+)\(/gm)) {
    const parameters = blockEnd(code, match.index + match[0].length - 1);
    const opening = /^\s*\{/.exec(code.slice(parameters));
    if (!opening) continue;
    const start = parameters + opening[0].length - 1;
    functions.set(match[1]!, code.slice(start + 1, blockEnd(code, start) - 1));
  }
  const imports = new Map<string, { file: string; name: string }>();
  for (const match of code.matchAll(/import\s*\{([^}]+)\}\s*from\s*["'](\.[^"']+)["']/g)) {
    const target = resolve(dirname(file), match[2]!);
    for (const member of match[1]!.split(",")) {
      const specifier = /^(\w+)(?:\s+as\s+(\w+))?$/.exec(member.trim());
      if (specifier)
        imports.set(specifier[2] ?? specifier[1]!, { file: target, name: specifier[1]! });
    }
  }
  return { functions, imports };
}

/** The nearest DOM part a binding names: the first one after the attribute, else before it. */
function nearestPart(text: string, index: number): string {
  const part = /\bparts\.(\w+)|\bparts\[["'](\w+)["']\]/;
  const after = part.exec(text.slice(index, index + 700));
  const before = [
    ...text.slice(Math.max(0, index - 700), index).matchAll(new RegExp(part, "g")),
  ].at(-1);
  const found = after ?? before;
  return found ? (found[1] ?? found[2]!) : "root";
}

/**
 * The DOM part that carries each data attribute a component writes: the part its binding
 * object or element names nearest to the attribute, or the root when none is named.
 */
export function boundAttributeParts(
  sources: ReadonlyMap<string, SourceBindings>,
): Map<string, Map<string, string>> {
  const result = new Map<string, Map<string, string>>();
  for (const source of sources.values()) {
    for (const [name, body] of source.functions) {
      if (!/^[A-Z]/.test(name)) continue;
      const found = new Map<string, string>();
      const scan = (text: string) => {
        for (const match of text.matchAll(/["'](data-[a-z][\w-]*)["']\s*:/g))
          if (!found.has(match[1]!)) found.set(match[1]!, nearestPart(text, match.index));
      };
      scan(body);
      for (const match of body.matchAll(/\bconst\s*\{[^{}]*\bbindings\b[^{}]*\}\s*=\s*(\w+)\(/g)) {
        const helper = match[1]!;
        const imported = source.imports.get(helper);
        const owner = imported
          ? [imported.file, `${imported.file}.ts`, `${imported.file}.tsx`]
              .map((file) => sources.get(file))
              .find(Boolean)
          : source;
        const helperBody = owner?.functions.get(imported?.name ?? helper);
        if (helperBody) scan(helperBody);
      }
      if (found.size) result.set(name, found);
    }
  }
  return result;
}

/** List the data attributes a component writes directly or obtains from a bindings helper. */
export function boundDataAttributes(
  sources: ReadonlyMap<string, SourceBindings>,
): Map<string, string[]> {
  const attributes = new Map<string, string[]>();
  for (const source of sources.values()) {
    for (const [name, body] of source.functions) {
      if (!/^[A-Z]/.test(name)) continue;
      const bindings = [body];
      for (const match of body.matchAll(/\bconst\s*\{[^{}]*\bbindings\b[^{}]*\}\s*=\s*(\w+)\(/g)) {
        const helper = match[1]!;
        const imported = source.imports.get(helper);
        const owner = imported
          ? [imported.file, `${imported.file}.ts`, `${imported.file}.tsx`]
              .map((file) => sources.get(file))
              .find(Boolean)
          : source;
        const helperBody = owner?.functions.get(imported?.name ?? helper);
        if (helperBody) bindings.push(helperBody);
      }
      const names = new Set(
        bindings.flatMap((binding) =>
          Array.from(
            binding.matchAll(/["'](data-[a-z][\w-]*)["']\s*:/g),
            ([, attribute]) => attribute!,
          ),
        ),
      );
      if (names.size) attributes.set(name, [...names].sort());
    }
  }
  return attributes;
}
