import { createClassScanner, type ClassEngine, type ClassScanner } from "meowcss/web";
import { uiTokens } from "../theme/tokens";

/**
 * Tailwind theme variables that take Meowland tokens: shadcn's color names, the type sizes with
 * their line boxes, radii, fonts and the two smallest shadows. Everything else stays Tailwind's.
 */
export const tailwindTokens: Readonly<Record<string, string>> = {
  "color-background": `${uiTokens.surface.canvas}`,
  "color-foreground": `${uiTokens.ink.primary}`,
  "color-card": `${uiTokens.surface.raised}`,
  "color-card-foreground": `${uiTokens.ink.primary}`,
  "color-popover": `${uiTokens.surface.overlay}`,
  "color-popover-foreground": `${uiTokens.ink.primary}`,
  "color-primary": `${uiTokens.action.primary}`,
  "color-primary-foreground": `${uiTokens.action.onPrimary}`,
  "color-secondary": `${uiTokens.surface.fill}`,
  "color-secondary-foreground": `${uiTokens.ink.primary}`,
  "color-muted": `${uiTokens.surface.fill}`,
  "color-muted-foreground": `${uiTokens.ink.secondary}`,
  "color-accent": `${uiTokens.state.hover}`,
  "color-accent-foreground": `${uiTokens.ink.primary}`,
  "color-destructive": `${uiTokens.action.danger}`,
  "color-destructive-foreground": `${uiTokens.action.onDanger}`,
  "color-border": `${uiTokens.line.edge}`,
  "color-input": `${uiTokens.line.control}`,
  "color-ring": `${uiTokens.state.focus}`,
  "font-sans": `${uiTokens.type.sans}`,
  "font-mono": `${uiTokens.type.mono}`,
  "text-xs": `${uiTokens.type.caption}`,
  "text-xs--line-height": `${uiTokens.type.line.caption}`,
  "text-sm": `${uiTokens.type.body}`,
  "text-sm--line-height": `${uiTokens.type.line.body}`,
  "text-base": `${uiTokens.type.title}`,
  "text-base--line-height": `${uiTokens.type.line.title}`,
  "text-xl": `${uiTokens.type.heading}`,
  "text-xl--line-height": `${uiTokens.type.line.heading}`,
  "text-2xl": `${uiTokens.type.pageTitle}`,
  "text-2xl--line-height": `${uiTokens.type.line.pageTitle}`,
  "radius-xs": `${uiTokens.radius.xs}`,
  "radius-sm": `${uiTokens.radius.sm}`,
  "radius-md": `${uiTokens.radius.md}`,
  "radius-lg": `${uiTokens.radius.lg}`,
  "radius-xl": `${uiTokens.radius.xl}`,
  "radius-2xl": `${uiTokens.radius.xxl}`,
  "shadow-xs": `${uiTokens.shadow.field}`,
  "shadow-sm": `${uiTokens.shadow.action}`,
};

const dark = `[data-meowcss-color-scheme="dark"]`;
const auto = `[data-meowcss-color-scheme="auto"]`;

/**
 * The input Tailwind compiles, generated from `tailwindTokens`: its default theme as the lowest
 * layer, the token mapping, and utilities unlayered so they meet the theme's unlayered part rules
 * on equal terms and win by coming later. Tailwind's preflight stays out; Meowland's foundation
 * resets elements inside the theme root.
 */
export const tailwindInput = [
  `@import "tailwindcss/theme.css" layer(theme);`,
  `@tailwind utilities;`,
  `@custom-variant dark {`,
  `  &:where(${dark}, ${dark} *) { @slot; }`,
  `  @media (prefers-color-scheme: dark) { &:where(${auto}, ${auto} *) { @slot; } }`,
  `}`,
  `@theme inline {`,
  ...Object.entries(tailwindTokens).map(([name, value]) => `  --${name}: ${value};`),
  `}`,
  ``,
].join("\n");

let shared: ClassEngine | undefined;

/**
 * The page's one Tailwind compiler. Loading starts on the first call and builds cumulatively, so
 * every mount shares one stylesheet. It never rejects: if Tailwind cannot load, it reports once
 * and utilities render without CSS while components keep their theme.
 */
export function tailwindEngine(): ClassEngine {
  if (shared) return shared;
  let compiler: { build(candidates: string[]): string } | undefined;
  // Tailwind's compiler and default theme load on demand, outside the entry chunk.
  const ready = Promise.all([import("tailwindcss"), import("../web/tailwind-theme.generated")])
    .then(([{ compile }, { tailwindThemeCss }]) =>
      compile(tailwindInput, {
        async loadStylesheet(id) {
          if (id !== "tailwindcss/theme.css")
            throw new Error(`meowtail's Tailwind engine only loads tailwindcss/theme.css: ${id}`);
          return { path: id, base: "", content: tailwindThemeCss };
        },
      }),
    )
    .then(
      (loaded) => {
        compiler = loaded;
      },
      (error: unknown) => {
        console.error("meowtail could not start Tailwind; utility classes have no CSS", error);
      },
    );
  return (shared = {
    ready,
    build: (candidates) => compiler?.build([...candidates]) ?? "",
  });
}

/**
 * A runtime plugin that gives Tailwind utility classes on rendered elements their CSS. Install it
 * next to the theme plugin; static output renders with it, awaits `ready` and inlines `cssText()`.
 */
export function createTailwind(): ClassScanner {
  return createClassScanner({ engine: tailwindEngine(), attribute: "data-meowtail-tailwind" });
}
