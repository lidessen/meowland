import { css, defineClassValue, type ClassValue, type CSSFragment } from "meowcss";
import type { ScannedRule } from "meowcss/web";
import { uiTokens } from "./tokens";

export { cx as cn } from "meowcss";

const declarations = {
  flex: "display: flex;",
  flexCol: "flex-direction: column;",
  flexRow: "flex-direction: row;",
  flexWrap: "flex-wrap: wrap;",
  flex1: "flex: 1 1 0%;",
  itemsCenter: "align-items: center;",
  itemsStart: "align-items: flex-start;",
  justifyBetween: "justify-content: space-between;",
  justifyEnd: "justify-content: flex-end;",
  grid: "display: grid;",
  gridCols2: "grid-template-columns: repeat(2, minmax(0, 1fr));",
  gridCols3: "grid-template-columns: repeat(3, minmax(0, 1fr));",
  minW0: "min-width: 0;",
  minH0: "min-height: 0;",
  wFull: "width: 100%;",
  gap1: `gap: ${uiTokens.space.group};`,
  gap2: `gap: ${uiTokens.space.group};`,
  gap3: `gap: ${uiTokens.space.section};`,
  gap4: `gap: ${uiTokens.space.panel};`,
  p2: `padding: ${uiTokens.space.group};`,
  p3: `padding: ${uiTokens.space.section};`,
  p4: `padding: ${uiTokens.space.panel};`,
  p6: `padding: ${uiTokens.space.insetInline};`,
  px3: `padding-inline: ${uiTokens.space.section};`,
  px4: `padding-inline: ${uiTokens.space.panel};`,
  py2: `padding-block: ${uiTokens.space.group};`,
  py3: `padding-block: ${uiTokens.space.section};`,
  textXs: `font-size: ${uiTokens.type.caption};`,
  textSm: `font-size: ${uiTokens.type.label};`,
  textBase: `font-size: ${uiTokens.type.body};`,
  textLg: `font-size: ${uiTokens.type.title};`,
  fontMedium: `font-weight: ${uiTokens.type.weight.medium};`,
  fontSemibold: `font-weight: ${uiTokens.type.weight.semibold};`,
  fontMono: `font-family: ${uiTokens.type.mono};`,
  textPrimary: `color: ${uiTokens.ink.primary};`,
  textMuted: `color: ${uiTokens.ink.secondary};`,
  bgBackground: `background-color: ${uiTokens.surface.canvas};`,
  bgPopover: `background-color: ${uiTokens.surface.overlay};`,
  bgGlass: `background-color: ${uiTokens.surface.glass};`,
  bgPrimary: `background-color: ${uiTokens.action.primary};`,
  bgSecondary: `background-color: ${uiTokens.surface.fill};`,
  textForeground: `color: ${uiTokens.ink.primary};`,
  textMutedForeground: `color: ${uiTokens.ink.secondary};`,
  textSubtle: `color: ${uiTokens.ink.tertiary};`,
  textPrimaryForeground: `color: ${uiTokens.action.onPrimary};`,
  borderBorder: `border-color: ${uiTokens.line.edge};`,
  borderInput: `border-color: ${uiTokens.line.control};`,
  ringRing: `outline: 2px solid ${uiTokens.state.focus}; outline-offset: 2px;`,
  bgCanvas: `background-color: ${uiTokens.surface.canvas};`,
  bgCard: `background-color: ${uiTokens.surface.raised};`,
  bgMuted: `background-color: ${uiTokens.surface.fill};`,
  bgOverlay: `background-color: ${uiTokens.surface.overlay};`,
  border: `border: ${uiTokens.line.width} solid ${uiTokens.line.edge};`,
  borderB: `border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.divider};`,
  roundedSm: `border-radius: ${uiTokens.radius.sm};`,
  roundedMd: `border-radius: ${uiTokens.radius.md};`,
  roundedLg: `border-radius: ${uiTokens.radius.lg};`,
} as const;

const utilityDeclarations: Readonly<Record<string, string>> = {
  "bg-background": `background-color: ${uiTokens.surface.canvas};`,
  "bg-card": `background-color: ${uiTokens.surface.raised};`,
  "bg-popover": `background-color: ${uiTokens.surface.overlay};`,
  "bg-muted": `background-color: ${uiTokens.surface.fill};`,
  "bg-glass": `background-color: ${uiTokens.surface.glass};`,
  "bg-primary": `background-color: ${uiTokens.action.primary};`,
  "bg-secondary": `background-color: ${uiTokens.surface.fill};`,
  "text-foreground": `color: ${uiTokens.ink.primary};`,
  "text-muted-foreground": `color: ${uiTokens.ink.secondary};`,
  "text-subtle": `color: ${uiTokens.ink.tertiary};`,
  "text-primary": `color: ${uiTokens.accent.ink};`,
  "text-primary-foreground": `color: ${uiTokens.action.onPrimary};`,
  border: `border: 1px solid ${uiTokens.line.edge};`,
  "border-t": `border-top: 1px solid ${uiTokens.line.edge};`,
  "border-b": `border-bottom: 1px solid ${uiTokens.line.edge};`,
  "border-l": `border-left: 1px solid ${uiTokens.line.edge};`,
  "border-r": `border-right: 1px solid ${uiTokens.line.edge};`,
  "border-border": `border-color: ${uiTokens.line.edge};`,
  "border-input": `border-color: ${uiTokens.line.control};`,
  "ring-ring": `outline: 2px solid ${uiTokens.state.focus}; outline-offset: 2px;`,
  "rounded-none": "border-radius: 0;",
  "rounded-sm": `border-radius: ${uiTokens.radius.sm};`,
  "rounded-md": `border-radius: ${uiTokens.radius.md};`,
  "rounded-lg": `border-radius: ${uiTokens.radius.lg};`,
  "rounded-full": "border-radius: 9999px;",
  flex: "display: flex;",
  "inline-flex": "display: inline-flex;",
  "flex-col": "flex-direction: column;",
  "flex-row": "flex-direction: row;",
  "flex-wrap": "flex-wrap: wrap;",
  "flex-1": "flex: 1 1 0%;",
  "shrink-0": "flex-shrink: 0;",
  grid: "display: grid;",
  "items-center": "align-items: center;",
  "items-start": "align-items: flex-start;",
  "items-end": "align-items: flex-end;",
  "items-stretch": "align-items: stretch;",
  "justify-between": "justify-content: space-between;",
  "justify-center": "justify-content: center;",
  "justify-start": "justify-content: flex-start;",
  "justify-end": "justify-content: flex-end;",
  "min-w-0": "min-width: 0;",
  "min-h-0": "min-height: 0;",
  "w-full": "width: 100%;",
  "h-full": "height: 100%;",
  "overflow-hidden": "overflow: hidden;",
  "overflow-y-auto": "overflow-y: auto;",
  truncate: "overflow: hidden; text-overflow: ellipsis; white-space: nowrap;",
  "text-xs": `font-size: ${uiTokens.type.caption};`,
  "text-sm": `font-size: ${uiTokens.type.label};`,
  "text-base": `font-size: ${uiTokens.type.body};`,
  "text-lg": `font-size: ${uiTokens.type.title};`,
  "text-xl": `font-size: ${uiTokens.type.heading};`,
  "font-normal": `font-weight: ${uiTokens.type.weight.regular};`,
  "font-medium": `font-weight: ${uiTokens.type.weight.medium};`,
  "font-semibold": `font-weight: ${uiTokens.type.weight.semibold};`,
  "font-mono": `font-family: ${uiTokens.type.mono};`,
  "font-sans": `font-family: ${uiTokens.type.sans};`,
  "tabular-nums": "font-variant-numeric: tabular-nums;",
  "leading-tight": `line-height: ${uiTokens.type.line.title};`,
  "leading-normal": `line-height: ${uiTokens.type.leading};`,
};

const spacing: Readonly<Record<string, string>> = {
  "0": "0",
  "1": `${uiTokens.space.group}`,
  "2": `${uiTokens.space.group}`,
  "3": `${uiTokens.space.section}`,
  "4": `${uiTokens.space.panel}`,
  "5": `${uiTokens.space.prose}`,
  "6": `${uiTokens.space.insetInline}`,
  "8": `${uiTokens.space.pageBlock}`,
};
const spacingProperties: Readonly<Record<string, string>> = {
  p: "padding",
  px: "padding-inline",
  py: "padding-block",
  pt: "padding-top",
  pb: "padding-bottom",
  pl: "padding-left",
  pr: "padding-right",
  m: "margin",
  mx: "margin-inline",
  my: "margin-block",
  mt: "margin-top",
  mb: "margin-bottom",
  gap: "gap",
  "gap-x": "column-gap",
  "gap-y": "row-gap",
};

/** Resolve the supported utility vocabulary without accessing the DOM. */
export function resolveMeowUtility(token: string): ScannedRule | null {
  let value = Object.hasOwn(utilityDeclarations, token) ? utilityDeclarations[token] : undefined;
  let bucket = 0;
  const columns = /^grid-cols-([1-4])$/.exec(token);
  if (columns) value = `grid-template-columns: repeat(${columns[1]}, minmax(0, 1fr));`;
  const match = /^(p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|gap|gap-x|gap-y)-(0|1|2|3|4|5|6|8)$/.exec(
    token,
  );
  if (match) {
    const property = spacingProperties[match[1]!]!;
    value = `${property}: ${spacing[match[2]!]};`;
    bucket =
      match[1]!.length === 1 || match[1] === "gap"
        ? 0
        : ["px", "py", "mx", "my"].includes(match[1]!)
          ? 1
          : 2;
  }
  if (!value) return null;
  if (token === "border-border" || token === "border-input") bucket = 1;
  return { declarations: value, bucket, order: token };
}

/* @__NO_SIDE_EFFECTS__ */
function createCatalog(): Readonly<Record<keyof typeof declarations, ClassValue>> {
  const identity = {};
  const values = Object.create(null) as Record<keyof typeof declarations, ClassValue>;
  for (const [order, key] of (
    Object.keys(declarations) as (keyof typeof declarations)[]
  ).entries()) {
    const name = key
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/([a-z])([0-9])/g, "$1-$2")
      .toLowerCase();
    values[key] = defineClassValue(`ui-tw-${name}`, order, declarations[key], identity);
  }
  return Object.freeze(values);
}

/** Tailwind-familiar class values backed by Meowtail tokens. */
export const tw = /* @__PURE__ */ createCatalog();

/* @__NO_SIDE_EFFECTS__ */
function catalogStyles(catalog: Readonly<Record<string, ClassValue>>): CSSFragment {
  const values = Object.values(catalog);
  const strings = values.map((value, index) =>
    index === 0 ? `.${value.className} {\n` : `\n}\n.${value.className} {\n`,
  );
  strings.push("\n}");
  Object.defineProperty(strings, "raw", { value: strings });
  return css(strings as unknown as TemplateStringsArray, ...values);
}

export const twStyles: CSSFragment = /* @__PURE__ */ catalogStyles(tw);
