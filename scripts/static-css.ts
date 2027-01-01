import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import meowtail from "../packages/meowtail/package.json";
import { pathToFileURL } from "node:url";

const STATIC_LAYERS = [
  "meowtail.base",
  "meowtail.components",
  "meowtail.theme",
  "meowtail.utilities",
] as const;

const themePrefix = "./themes/";
const themeNames = Object.keys(meowtail.exports)
  .filter((key) => key.startsWith(themePrefix) && key.endsWith(".css"))
  .map((key) => key.slice(themePrefix.length, -4));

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
  const themesDistPath = (name: string) =>
    pathToFileURL(resolve(root, "packages/meowtail/dist/src/themes", `${name}.js`)).href;

  const meowcss = await import(meowcssPath);
  const { DEFAULT_THEME_ROOT, compileTokens, defineTokens, layer, layerOrder } = meowcss;
  const {
    getPresetResponsiveType,
    getPresetDecorationStyles,
    standardCompactDensity,
    standardOptions,
    standardResponsiveType,
    getPresetUiTokenValues,
  } = await import(tokensPath);
  const { baseStyles, cornerShapeStyles, foundationStyles, responsiveTypeStyles } = await import(
    baseStylesPath
  );
  const { coreComponentStyles } = await import(coreStylesPath);
  // Rich content component fragments served incrementally by `meowtail/content.css` and excluded
  // from each core stylesheet. They remain inside `coreComponentStyles` so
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
  const { baseCode, baseChart } = await import(themeDistPath("shared/base-content.js"));
  const { chartTokenValues } = await import(chartTokensPath);
  const { codeHighlightTokenValues } = await import(codeHighlightTokensPath);
  const { stateBadgeStyles } = await import(stateBadgePath);
  const { actionRowStyles } = await import(actionRowPath);
  const { alertOptions } = await import(alertOptionsPath);
  const rootSelector = `:where(${DEFAULT_THEME_ROOT})`;
  const boundarySelector = ":where([data-meowcss-boundary])";
  const explicitSelector =
    ":where(:root, [data-meowcss-theme], [data-meowcss-scope]):where(:scope,*)";
  const scopeBlock = (body: string) =>
    body.trim() ? `@scope (${rootSelector}) to (${boundarySelector}) {\n${body}\n}` : "";
  const orderDecl = layerOrder(...STATIC_LAYERS).text;

  function compileUiTokenBlock(values: Tree, defaultDensity: "comfortable" | "compact"): string {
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

    sections.push(":where(:scope) {\n  color-scheme: light dark;\n}");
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

  const stylesBaseBody = [
    alertCss,
    rewriteThemeRootSelectors(foundationStyles.text),
    cornerShapeStyles.text,
    rewriteThemeRootSelectors(baseStyles.text),
  ]
    .filter((block) => block.trim().length > 0)
    .join("\n");

  // meowtail/content.css — incremental content tokens & component rules.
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

  // meowtail/chat.css — incremental chat tokens & family rules.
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

  for (const name of themeNames) {
    const module = await import(themesDistPath(name));
    const preset = module[name + "Preset"];
    const values = getPresetUiTokenValues(preset.ui);
    if (!values) throw new Error("Missing token values for " + name);
    const responsive = getPresetResponsiveType(preset.ui) ?? standardResponsiveType;
    // Foundation media rules must follow the defaults in the same layer.
    const base = compileUiTokenBlock(values, preset.defaults.density) + "\n" + stylesBaseBody;
    const blocks = [
      rewriteThemeRootSelectors(getPresetDecorationStyles(preset.ui)?.text ?? ""),
      rewriteThemeRootSelectors(responsiveTypeStyles(responsive).text),
      compileSingleSchemeDefaults(
        "code-highlight",
        name === "base" ? baseCode : codeHighlightTokenValues,
        compileTokens,
        defineTokens,
        explicitSelector,
      ),
    ];
    if (name === "base")
      blocks.push(
        compileSingleSchemeDefaults(
          "chart",
          baseChart,
          compileTokens,
          defineTokens,
          explicitSelector,
        ),
      );
    const themeCss = formatStaticStylesheet(
      orderDecl,
      [
        { name: "meowtail.base", body: scopeBlock(base) },
        { name: "meowtail.components", body: scopeBlock(uiKitComponentTexts.join("\n")) },
        { name: "meowtail.theme", body: scopeBlock(blocks.join("\n")) },
        { name: "meowtail.utilities", body: scopeBlock(utilityStyles.text) },
      ],
      layer,
    );
    await writeFile(join(themesDir, `${name}.css`), themeCss);
  }
}

if (import.meta.main) {
  await buildMeowtailStaticCss(resolve(import.meta.dir, ".."));
}
