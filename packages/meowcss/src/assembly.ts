import type { CSSFragment } from "./fragments";
import {
  compileTokens,
  isTokenSet,
  type Options,
  type Selection,
  type TokenBinding,
  type TokenSet,
} from "./values";

type Defaults<O extends Options<any>> = {
  [K in keyof O["axes"]]: O["axes"][K][number];
} & { scheme: "light" | "dark" | "auto" };

export interface ThemeDefinition {
  readonly name: string;
  readonly defaults: Selection;
  readonly cssText: string;
}

/** An explicit selector resets constants; conditional values follow their source binding. */
export interface ScopedTokens {
  readonly at: string;
  readonly values: TokenSet;
}

/** Content accepted by `layer`: fragments, theme definitions, CSS text or nested lists. */
export type LayerContent = string | CSSFragment | ThemeDefinition | readonly LayerContent[];

export interface ThemeAssemblyConfig<O extends Options<any>> {
  readonly options: O;
  readonly defaults: Defaults<NoInfer<O>>;
  readonly tokens: readonly (TokenSet | ScopedTokens)[];
  readonly styles: CSSFragment | readonly CSSFragment[];
  readonly sources?: TokenBinding["sources"];
  /** Explicit @scope root selector; defaults to `[data-meowcss-theme="<options name>"]`. */
  readonly root?: string;
  /** Cascade layer that wraps the assembled stylesheet. */
  readonly layer?: string;
  /** Cascade layer order declaration emitted before the stylesheet. */
  readonly layerOrder?: readonly string[];
}

/** Generalized theme root covering the document root and any themed element. */
export const DEFAULT_THEME_ROOT = ":root, [data-meowcss-theme]";

function assertLayerName(name: string): string {
  if (!/^-?[a-zA-Z_][a-zA-Z0-9_-]*(\.[a-zA-Z_][a-zA-Z0-9_-]*)*$/.test(name))
    throw new Error(`Invalid CSS layer name: ${name}`);
  return name;
}

function layerText(content: LayerContent): string {
  if (typeof content === "string") return content;
  if ("cssText" in content) return content.cssText;
  if ("text" in content) return content.text;
  return content.map(layerText).filter(Boolean).join("\n");
}

function fragment(text: string): CSSFragment {
  return Object.freeze({ text, toString: () => text });
}

/** Declare the cascade order once, before any rule uses a named layer. */
/* @__NO_SIDE_EFFECTS__ */
export function layerOrder(...names: (string | readonly string[])[]): CSSFragment {
  const flattened = names.flatMap((name) => (typeof name === "string" ? [name] : name));
  if (!flattened.length) throw new Error("Expected at least one CSS layer name");
  return fragment(`@layer ${flattened.map(assertLayerName).join(", ")};`);
}

/** Wrap assembled CSS blocks in one named cascade layer. */
/* @__NO_SIDE_EFFECTS__ */
export function layer(name: string, content: LayerContent): CSSFragment {
  const body = layerText(content);
  return fragment(
    body.trim()
      ? `@layer ${assertLayerName(name)} {\n${body}\n}`
      : `@layer ${assertLayerName(name)} {}`,
  );
}

function resolveRoot(options: Options<any>, root: string | undefined): string {
  if (root !== undefined) {
    const explicit = root.trim();
    if (!explicit) throw new Error("Missing theme root selector");
    return explicit;
  }
  return `[data-meowcss-theme="${options.name}"]`;
}

function assembleTheme<O extends Options<any>>(
  config: ThemeAssemblyConfig<O>,
  resolveSource?: TokenBinding["resolveSource"],
): ThemeDefinition {
  for (const field of ["scheme", ...Object.keys(config.options.axes)]) {
    if (!Object.hasOwn(config.defaults, field)) throw new Error(`Missing theme default: ${field}`);
  }
  const defaults = config.options.select(config.defaults);
  const fragments = Array.isArray(config.styles) ? config.styles : [config.styles];
  const constantScopes = new Map<TokenSet, string>();
  const groups = config.tokens.map((entry) => {
    if (isTokenSet(entry)) return entry;
    if (!entry || typeof entry.at !== "string" || !entry.at.trim() || !isTokenSet(entry.values))
      throw new Error("Expected tokens or an explicit scoped token definition");
    constantScopes.set(entry.values, entry.at);
    return entry.values;
  });
  const scope = ":where([data-meowcss-scope]):where(:scope,*)";
  const root = resolveRoot(config.options, config.root);
  const rootScope = `:where(${root})`;
  const declarations = compileTokens(groups, {
    constants: `${rootScope}:where(:scope,*)`,
    constantScopes,
    sources: [
      { options: config.options, selector: scope },
      { options: "scheme", selector: scope },
      ...(config.sources ?? []),
    ],
    resolveSource,
  });
  let cssText = `@scope (${rootScope}) to (:where([data-meowcss-boundary])) {\n${[
    declarations,
    ...fragments.map((fragment) => fragment.text),
  ].join("\n")}\n}`;
  if (config.layer !== undefined) cssText = layer(config.layer, cssText).text;
  if (config.layerOrder) cssText = `${layerOrder(...config.layerOrder).text}\n${cssText}`;
  return Object.freeze({
    name: config.options.name,
    defaults,
    cssText,
  });
}

/** A static attribute snapshot; no subscriptions, JSX runtime or DOM access. */
/* @__NO_SIDE_EFFECTS__ */
export function themeAttributes(
  theme?: ThemeDefinition,
  config?: Selection,
): Record<string, string> {
  return {
    "data-meowcss-scope": "",
    ...(theme ? { "data-meowcss-theme": theme.name } : {}),
    ...theme?.defaults.attributes,
    ...config?.attributes,
  };
}

/* @__NO_SIDE_EFFECTS__ */
export function defineTheme<O extends Options<any>>(
  config: ThemeAssemblyConfig<O>,
): ThemeDefinition {
  return assembleTheme(config);
}

/** Internal bridge for the JSX adapter's option-attribute source lookup. */
export function defineThemeWithSourceResolver<O extends Options<any>>(
  config: ThemeAssemblyConfig<O>,
  resolver: NonNullable<TokenBinding["resolveSource"]>,
): ThemeDefinition {
  return assembleTheme(config, resolver);
}
