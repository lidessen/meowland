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
  const journalPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/journal.tokens.js"),
  ).href;
  const pinePath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/pine.tokens.js"),
  ).href;
  const irisPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/iris.tokens.js"),
  ).href;
  const meowPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/meow.tokens.js"),
  ).href;
  const ottrPath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/ottr.tokens.js"),
  ).href;
  const doodlePath = pathToFileURL(
    resolve(root, "packages/meowtail/dist/src/theme/doodle.tokens.js"),
  ).href;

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
  const { journalUiTokenValues, journalUiTokens } = await import(journalPath);
  const { pineUiTokenValues, pineUiTokens } = await import(pinePath);
  const { irisUiTokenValues, irisUiTokens } = await import(irisPath);
  const { meowUiTokenValues, meowUiTokens } = await import(meowPath);
  const { ottrUiTokenValues, ottrUiTokens } = await import(ottrPath);
  const { doodleUiTokenValues, doodleUiTokens } = await import(doodlePath);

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
      uiTokens: unknown;
      defaultDensity: "comfortable" | "compact";
      full?: boolean;
    }
  > = {
    standard: {
      values: standardUiTokenValues as unknown as Tree,
      uiTokens: undefined,
      defaultDensity: "comfortable",
      full: true,
    },
    journal: {
      values: journalUiTokenValues as unknown as Tree,
      uiTokens: journalUiTokens,
      defaultDensity: "comfortable",
    },
    pine: {
      values: pineUiTokenValues as unknown as Tree,
      uiTokens: pineUiTokens,
      defaultDensity: "comfortable",
    },
    iris: {
      values: irisUiTokenValues as unknown as Tree,
      uiTokens: irisUiTokens,
      defaultDensity: "compact",
    },
    meow: {
      values: meowUiTokenValues as unknown as Tree,
      uiTokens: meowUiTokens,
      defaultDensity: "comfortable",
    },
    ottr: {
      values: ottrUiTokenValues as unknown as Tree,
      uiTokens: ottrUiTokens,
      defaultDensity: "comfortable",
    },
    doodle: {
      values: doodleUiTokenValues as unknown as Tree,
      uiTokens: doodleUiTokens,
      defaultDensity: "comfortable",
    },
  };

  for (const name of THEME_NAMES) {
    const config = themeConfigs[name];
    const tokenTree = config.full
      ? config.values
      : diffTokenTrees(standardUiTokenValues as unknown as Tree, config.values);
    // If a theme defaults to compact density (Iris), ensure all density-moved roles are emitted
    // in the theme overlay even when their comfortable values match standard.
    const effectiveTree: Tree =
      config.defaultDensity === "compact"
        ? {
            ...tokenTree,
            type: {
              ...(tokenTree.type as Tree | undefined),
              body: (config.values.type as Tree).body,
              leading: (config.values.type as Tree).leading,
              line: {
                ...((tokenTree.type as Tree | undefined)?.line as Tree | undefined),
                body: ((config.values.type as Tree).line as Tree).body,
              },
            },
            control: {
              ...(tokenTree.control as Tree | undefined),
              regular: (config.values.control as Tree).regular,
            },
            space: {
              ...(tokenTree.space as Tree | undefined),
              section: (config.values.space as Tree).section,
              panel: (config.values.space as Tree).panel,
            },
          }
        : tokenTree;

    const blocks: string[] = [compileUiTokenBlock(effectiveTree, config.defaultDensity, false)];
    const responsive = config.uiTokens ? getPresetResponsiveType(config.uiTokens) : undefined;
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
