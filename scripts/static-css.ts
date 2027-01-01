import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const STATIC_LAYERS = [
  "meowtail.base",
  "meowtail.components",
  "meowtail.theme",
  "meowtail.utilities",
] as const;

const THEME_NAMES = ["standard", "journal", "pine", "iris", "meow", "ottr", "doodle"] as const;
type ThemeName = (typeof THEME_NAMES)[number];

type Tree = Record<string, unknown>;

function isPair(value: unknown): value is readonly [string, string] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === "string" &&
    typeof value[1] === "string"
  );
}

function isPlainObject(value: unknown): value is Tree {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function diffTokenTrees(base: Tree, target: Tree): Tree {
  const out: Tree = {};
  for (const key of Object.keys(target)) {
    const b = base[key];
    const t = target[key];
    if (typeof t === "string" || Array.isArray(t)) {
      if (JSON.stringify(b) !== JSON.stringify(t)) out[key] = t;
    } else if (isPlainObject(t)) {
      const sub = diffTokenTrees(isPlainObject(b) ? b : {}, t);
      if (Object.keys(sub).length > 0) out[key] = sub;
    }
  }
  return out;
}

function collectDensityOverrides(source: Tree, compactShape: Tree): Tree {
  const out: Tree = {};
  for (const key of Object.keys(compactShape)) {
    const spec = compactShape[key];
    const value = source[key];
    if (typeof spec === "string") {
      if (value !== undefined) out[key] = value;
    } else if (isPlainObject(spec) && isPlainObject(value)) {
      const sub = collectDensityOverrides(value, spec);
      if (Object.keys(sub).length > 0) out[key] = sub;
    }
  }
  return out;
}

function mergeTokenTrees(base: Tree, overlay: Tree): Tree {
  const out: Tree = { ...base };
  for (const key of Object.keys(overlay)) {
    const b = out[key];
    const o = overlay[key];
    out[key] = isPlainObject(b) && isPlainObject(o) ? mergeTokenTrees(b, o) : o;
  }
  return out;
}

function lookupPath(tree: unknown, path: readonly string[]): unknown {
  let cursor = tree;
  for (const key of path) {
    if (!isPlainObject(cursor)) return undefined;
    cursor = cursor[key];
  }
  return cursor;
}

function rewriteThemeRootSelectors(text: string): string {
  const rewritten = text
    .replace(
      /:where\(\s*\[data-meowcss-theme="meowtail"\],\s*:scope\[data-meowcss-theme="meowtail"\],\s*\[data-meowcss-theme="meowtail"\]\s*\*,\s*\[data-meowcss-theme="meowtail"\]\s*::before,\s*\[data-meowcss-theme="meowtail"\]\s*::after\s*\)/g,
      ":where(:scope, :scope *, :scope ::before, :scope ::after)",
    )
    .replace(
      /:where\(\s*\[data-meowcss-theme="meowtail"\],\s*:scope\[data-meowcss-theme="meowtail"\],\s*\[data-meowcss-theme="meowtail"\]\s*\*\s*\)/g,
      ":where(:scope, :scope *)",
    )
    .replace(
      /:where\(\s*\[data-meowcss-theme="meowtail"\],\s*:scope\[data-meowcss-theme="meowtail"\],\s*\[data-meowcss-theme="meowtail"\]\s*\[data-meowcss-scope\]:not\(\[data-meowcss-theme\]:not\(\[data-meowcss-theme="meowtail"\]\)\)\s*\)/g,
      ":where(:scope, [data-meowcss-scope]:not([data-meowcss-theme]))",
    )
    .replace(
      /:where\(\s*\[data-meowcss-theme="meowtail"\]:not\(\[data-meowcss-theme\]\s*\*\),\s*:scope\[data-meowcss-theme="meowtail"\]:not\(\[data-meowcss-theme\]\s*\*\)\s*\)/g,
      ":where(:scope:not([data-meowcss-theme] *))",
    )
    .replace(
      /:where\(\s*\[data-meowcss-theme="meowtail"\],\s*:scope\[data-meowcss-theme="meowtail"\]\s*\)/g,
      ":where(:scope)",
    )
    .replaceAll(`:where([data-meowcss-theme="meowtail"]) ::selection`, `:where(:scope) ::selection`)
    .replaceAll(`:where([data-meowcss-theme="meowtail"] `, `:where(`);

  if (rewritten.includes('data-meowcss-theme="meowtail"')) {
    throw new Error(
      'Failed to rewrite all [data-meowcss-theme="meowtail"] selectors for static CSS output',
    );
  }
  return rewritten;
}

function splitTokensForStaticDefaults(
  tree: Tree,
  compactTree: Tree,
  defaultDensity: "comfortable" | "compact",
  densityBy: (values: { comfortable: string; compact: string }) => unknown,
  path: string[] = [],
): {
  lightDefaults: Tree;
  darkDefaults: Tree;
  conditional: Tree;
} {
  const lightDefaults: Tree = {};
  const darkDefaults: Tree = {};
  const conditional: Tree = {};
  for (const key of Object.keys(tree)) {
    const value = tree[key];
    const nextPath = [...path, key];
    if (typeof value === "string") {
      const compactValue = lookupPath(compactTree, nextPath);
      if (typeof compactValue === "string") {
        lightDefaults[key] = defaultDensity === "compact" ? compactValue : value;
        conditional[key] = densityBy({ comfortable: value, compact: compactValue });
      } else {
        lightDefaults[key] = value;
      }
    } else if (isPair(value)) {
      lightDefaults[key] = value[0];
      if (value[1] !== value[0]) darkDefaults[key] = value[1];
      conditional[key] = value;
    } else if (isPlainObject(value)) {
      const sub = splitTokensForStaticDefaults(
        value,
        compactTree,
        defaultDensity,
        densityBy,
        nextPath,
      );
      if (Object.keys(sub.lightDefaults).length > 0) lightDefaults[key] = sub.lightDefaults;
      if (Object.keys(sub.darkDefaults).length > 0) darkDefaults[key] = sub.darkDefaults;
      if (Object.keys(sub.conditional).length > 0) conditional[key] = sub.conditional;
    }
  }
  return { lightDefaults, darkDefaults, conditional };
}

function hasEntries(tree: Tree): boolean {
  return Object.keys(tree).length > 0;
}

function compileSingleSchemeDefaults(
  namespace: string,
  tree: Tree,
  compileTokens: (tokens: unknown, binding: unknown) => string,
  defineTokens: (namespace: string, tree: Tree) => unknown,
  explicitSelector: string,
): string {
  const light: Tree = {};
  const dark: Tree = {};
  const pairs: Tree = {};
  for (const key of Object.keys(tree)) {
    const value = tree[key];
    if (typeof value === "string") {
      light[key] = value;
    } else if (isPair(value)) {
      light[key] = value[0];
      if (value[1] !== value[0]) dark[key] = value[1];
      pairs[key] = value;
    }
  }
  const parts: string[] = [];
  if (hasEntries(light)) {
    parts.push(
      compileTokens(defineTokens(namespace, light), {
        constants: ":where(:scope)",
        sources: [],
      }),
    );
  }
  if (hasEntries(dark)) {
    parts.push(
      `@media (prefers-color-scheme: dark) {\n${compileTokens(defineTokens(namespace, dark), {
        constants: ":where(:scope)",
        sources: [],
      })}\n}`,
    );
  }
  if (hasEntries(pairs)) {
    parts.push(
      compileTokens(defineTokens(namespace, pairs), {
        constants: ":where(:scope)",
        sources: [{ options: "scheme", selector: explicitSelector }],
      }),
    );
  }
  return parts.filter(Boolean).join("\n");
}

function formatStaticStylesheet(
  declaration: string,
  layers: readonly { name: string; body: string }[],
  wrapLayer: (name: string, content: string) => { text: string },
): string {
  const blocks = layers
    .filter((entry) => entry.body.trim().length > 0)
    .map((entry) => wrapLayer(entry.name, entry.body).text);
  return `${declaration}\n${blocks.join("\n")}\n`;
}

/**
 * Compile prebuilt static CSS subpaths for `meowtail` using the built `meowcss` compiler
 * and `meowtail` theme modules so there is exactly one CSS source of truth.
 */
export async function buildMeowtailStaticCss(root: string): Promise<void> {
  const meowcssPath = pathToFileURL(resolve(root, "packages/meowcss/dist/src/index.js")).href;
  const tokensPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/tokens.js"),
  ).href;
  const baseStylesPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/base.styles.js"),
  ).href;
  const themeDistPath = (path: string) =>
    pathToFileURL(resolve(root, "packages/meowtail/dist/src/theme", path)).href;
  const coreStylesPath = themeDistPath("core-styles.js");
  const utilitiesPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/utilities.js"),
  ).href;
  const chatFamilyPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/chat/family.js"),
  ).href;
  const chatTokensPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/chat/tokens.js"),
  ).href;
  const alertTokensPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/shared/alert.tokens.js"),
  ).href;
  const chartTokensPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/shared/chart.tokens.js"),
  ).href;
  const codeHighlightTokensPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/shared/code-highlight.tokens.js"),
  ).href;
  const stateBadgePath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/shared/state-badge.styles.js"),
  ).href;
  const actionRowPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/shared/action-row.styles.js"),
  ).href;
  const alertOptionsPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/components/alert.options.js"),
  ).href;
  const themesDistPath = (name: ThemeName) =>
    pathToFileURL(resolve(root, "packages/meowtail/dist/src/themes", `${name}.js`)).href;

  const meowcss = await import(meowcssPath);
  const { DEFAULT_THEME_ROOT, compileTokens, defineTokens, layer, layerOrder } = meowcss;
  const {
    getPresetResponsiveType,
    standardCompactDensity,
    standardOptions,
    standardResponsiveType,
    standardUiTokenValues,
  } = await import(tokensPath);
  const { baseStyles, cornerShapeStyles, foundationStyles, responsiveTypeStyles } = await import(
    baseStylesPath
  );
  const { coreComponentStyles } = await import(coreStylesPath);
  // Rich content component fragments served incrementally by `meowtail/content.css` and excluded
  // from `meowtail/styles.css`. They remain inside `coreComponentStyles` so
  // `defineMeowtailTheme()` keeps its exact canonical cascade order.
  const { codeHighlightStyles } = await import(themeDistPath("shared/code-highlight.styles.js"));
  const { sourcesStyles } = await import(themeDistPath("components/sources.styles.js"));
  const { jsonStyles } = await import(themeDistPath("components/json.styles.js"));
  const { terminalStyles } = await import(themeDistPath("components/terminal.styles.js"));
  const { codeBlockStyles } = await import(themeDistPath("components/code-block.styles.js"));
  const { mermaidDiagramStyles } = await import(
    themeDistPath("components/mermaid-diagram.styles.js")
  );
  const { markdownStyles } = await import(themeDistPath("components/markdown.styles.js"));
  const { chartStyles } = await import(themeDistPath("components/chart.styles.js"));
  const contentComponentStyles = new Set([
    codeHighlightStyles,
    sourcesStyles,
    jsonStyles,
    terminalStyles,
    codeBlockStyles,
    mermaidDiagramStyles,
    markdownStyles,
    chartStyles,
  ]);
  const { utilityStyles } = await import(utilitiesPath);
  const { chatStyles } = await import(chatFamilyPath);
  const { chatTokens } = await import(chatTokensPath);
  const { alertTokens } = await import(alertTokensPath);
  const { chartTokenValues } = await import(chartTokensPath);
  const { codeHighlightTokenValues } = await import(codeHighlightTokensPath);
  const { stateBadgeStyles } = await import(stateBadgePath);
  const { actionRowStyles } = await import(actionRowPath);
  const { alertOptions } = await import(alertOptionsPath);
  const standardThemeModule = await import(themesDistPath("standard"));
  const journalThemeModule = await import(themesDistPath("journal"));
  const pineThemeModule = await import(themesDistPath("pine"));
  const irisThemeModule = await import(themesDistPath("iris"));
  const meowThemeModule = await import(themesDistPath("meow"));
  const ottrThemeModule = await import(themesDistPath("ottr"));
  const doodleThemeModule = await import(themesDistPath("doodle"));

  const rootSelector = `:where(${DEFAULT_THEME_ROOT})`;
  const boundarySelector = ":where([data-meowcss-boundary])";
  const explicitSelector =
    ":where(:root, [data-meowcss-theme], [data-meowcss-scope]):where(:scope,*)";
  const scopeBlock = (body: string) =>
    body.trim() ? `@scope (${rootSelector}) to (${boundarySelector}) {\n${body}\n}` : "";
  const orderDecl = layerOrder(...STATIC_LAYERS).text;

  function compileUiTokenBlock(
    values: Tree,
    defaultDensity: "comfortable" | "compact",
    emitDefaultColorScheme: boolean,
  ): string {
    const split = splitTokensForStaticDefaults(
      values,
      standardCompactDensity as unknown as Tree,
      defaultDensity,
      standardOptions.by.density,
    );
    const sections: string[] = [];
    if (hasEntries(split.lightDefaults)) {
      sections.push(
        compileTokens(defineTokens("ui", split.lightDefaults), {
          constants: ":where(:scope)",
          sources: [],
        }),
      );
    }
    if (emitDefaultColorScheme) {
      sections.push(":where(:scope) {\n  color-scheme: light dark;\n}");
    }
    if (hasEntries(split.darkDefaults)) {
      sections.push(
        `@media (prefers-color-scheme: dark) {\n${compileTokens(
          defineTokens("ui", split.darkDefaults),
          {
            constants: ":where(:scope)",
            sources: [],
          },
        )}\n}`,
      );
    }
    if (hasEntries(split.conditional)) {
      sections.push(
        compileTokens(defineTokens("ui", split.conditional), {
          constants: ":where(:scope)",
          sources: [
            { options: standardOptions, selector: explicitSelector },
            { options: "scheme", selector: explicitSelector },
          ],
        }),
      );
    }
    return sections.filter(Boolean).join("\n");
  }

  const alertCss = compileTokens([alertTokens], {
    constants: ":where(:scope)",
    sources: [
      {
        options: alertOptions,
        selector: ':where([data-slot="alert"], [data-meowcss-part~="alert"])',
      },
    ],
  });

  // Separate coreComponentStyles into foundation/corner (base), UI kit components, and content components.
  const baseFragments = new Set([foundationStyles, cornerShapeStyles]);
  const uiKitComponentTexts: string[] = [];
  const contentComponentTexts: string[] = [];
  for (const frag of coreComponentStyles) {
    if (baseFragments.has(frag)) continue;
    if (contentComponentStyles.has(frag)) contentComponentTexts.push(frag.text);
    else uiKitComponentTexts.push(frag.text);
  }
  uiKitComponentTexts.push(stateBadgeStyles.text, actionRowStyles.text);

  const distDir = resolve(root, "packages/meowtail/dist");
  const themesDir = join(distDir, "themes");
  await mkdir(themesDir, { recursive: true });

  // 1. meowtail/styles.css — neutral baseline tokens + core UI Kit (excluding chat & content).
  const stylesBaseBody = [
    compileUiTokenBlock(standardUiTokenValues as unknown as Tree, "comfortable", true),
    compileSingleSchemeDefaults(
      "code-highlight",
      codeHighlightTokenValues as unknown as Tree,
      compileTokens,
      defineTokens,
      explicitSelector,
    ),
    alertCss,
    rewriteThemeRootSelectors(responsiveTypeStyles(standardResponsiveType).text),
    rewriteThemeRootSelectors(foundationStyles.text),
    cornerShapeStyles.text,
    rewriteThemeRootSelectors(baseStyles.text),
  ]
    .filter((block) => block.trim().length > 0)
    .join("\n");

  const stylesCss = formatStaticStylesheet(
    orderDecl,
    [
      { name: "meowtail.base", body: scopeBlock(stylesBaseBody) },
      { name: "meowtail.components", body: scopeBlock(uiKitComponentTexts.join("\n")) },
      { name: "meowtail.utilities", body: scopeBlock(utilityStyles.text) },
    ],
    layer,
  );
  await writeFile(join(distDir, "styles.css"), stylesCss);

  // 2. meowtail/content.css — incremental content tokens & component rules.
  const contentBaseBody = [
    compileSingleSchemeDefaults(
      "code-highlight",
      codeHighlightTokenValues as unknown as Tree,
      compileTokens,
      defineTokens,
      explicitSelector,
    ),
    compileSingleSchemeDefaults(
      "chart",
      chartTokenValues as unknown as Tree,
      compileTokens,
      defineTokens,
      explicitSelector,
    ),
    compileTokens([chatTokens], { constants: ":where(:scope)", sources: [] }),
  ]
    .filter(Boolean)
    .join("\n");

  const contentCss = formatStaticStylesheet(
    orderDecl,
    [
      { name: "meowtail.base", body: scopeBlock(contentBaseBody) },
      { name: "meowtail.components", body: scopeBlock(contentComponentTexts.join("\n")) },
    ],
    layer,
  );
  await writeFile(join(distDir, "content.css"), contentCss);

  // 3. meowtail/chat.css — incremental chat tokens & family rules.
  const chatBaseBody = compileTokens([chatTokens], { constants: ":where(:scope)", sources: [] });
  const chatComponentsBody = [
    ...chatStyles.components,
    ...chatStyles.shared,
    ...chatStyles.composites,
  ]
    .map((frag) => frag.text)
    .join("\n");

  const chatCss = formatStaticStylesheet(
    orderDecl,
    [
      { name: "meowtail.base", body: scopeBlock(chatBaseBody) },
      { name: "meowtail.components", body: scopeBlock(chatComponentsBody) },
    ],
    layer,
  );
  await writeFile(join(distDir, "chat.css"), chatCss);

  // 4. meowtail/themes/<name>.css — pure token deltas (+ responsive type delta) in @layer meowtail.theme.
  const themeConfigs: Record<
    ThemeName,
    {
      values: Tree;
      preset: { ui: unknown; defaults: { density: "comfortable" | "compact" } };
      full?: boolean;
    }
  > = {
    standard: {
      values: standardUiTokenValues as unknown as Tree,
      preset: standardThemeModule.standardPreset,
      full: true,
    },
    journal: {
      values: journalThemeModule.journalUiTokenValues as unknown as Tree,
      preset: journalThemeModule.journalPreset,
    },
    pine: {
      values: pineThemeModule.pineUiTokenValues as unknown as Tree,
      preset: pineThemeModule.pinePreset,
    },
    iris: {
      values: irisThemeModule.irisUiTokenValues as unknown as Tree,
      preset: irisThemeModule.irisPreset,
    },
    meow: {
      values: meowThemeModule.meowUiTokenValues as unknown as Tree,
      preset: meowThemeModule.meowPreset,
    },
    ottr: {
      values: ottrThemeModule.ottrUiTokenValues as unknown as Tree,
      preset: ottrThemeModule.ottrPreset,
    },
    doodle: {
      values: doodleThemeModule.doodleUiTokenValues as unknown as Tree,
      preset: doodleThemeModule.doodlePreset,
    },
  };

  for (const name of THEME_NAMES) {
    const config = themeConfigs[name];
    const defaultDensity = config.preset.defaults.density;
    const tokenTree = config.full
      ? config.values
      : diffTokenTrees(standardUiTokenValues as unknown as Tree, config.values);
    // If a theme defaults to compact density, ensure every role listed in standardCompactDensity
    // is emitted in the theme overlay even when its comfortable value matches standard.
    const effectiveTree: Tree =
      defaultDensity === "compact"
        ? mergeTokenTrees(
            tokenTree,
            collectDensityOverrides(config.values, standardCompactDensity as unknown as Tree),
          )
        : tokenTree;

    const blocks: string[] = [compileUiTokenBlock(effectiveTree, defaultDensity, false)];
    const responsive = config.full ? undefined : getPresetResponsiveType(config.preset.ui);
    if (responsive && JSON.stringify(responsive) !== JSON.stringify(standardResponsiveType)) {
      blocks.push(rewriteThemeRootSelectors(responsiveTypeStyles(responsive).text));
    }
    const themeCss = formatStaticStylesheet(
      orderDecl,
      [{ name: "meowtail.theme", body: scopeBlock(blocks.filter(Boolean).join("\n")) }],
      layer,
    );
    await writeFile(join(themesDir, `${name}.css`), themeCss);
  }
}

if (import.meta.main) {
  await buildMeowtailStaticCss(resolve(import.meta.dir, ".."));
}
