import { css, defineClassValue, type ClassValue, type CSSFragment } from "meowcss";
import { uiTokens } from "./tokens";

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
