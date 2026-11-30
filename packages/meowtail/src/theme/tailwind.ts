import type { ScannedRule } from "meowcss/web";
import { uiTokens } from "./tokens";

export { cx as cn } from "meowcss";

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

/** Resolve the supported Tailwind/shadcn utility vocabulary without accessing the DOM. */
export function resolveTailwindClass(token: string): ScannedRule | null {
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
