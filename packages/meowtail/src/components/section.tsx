import { composePartRef, h, useContext, type Child, type Context, type Props } from "meowjsx";
import { defineStyleProps } from "meowcss/meowjsx";
import { Card } from "./card";
import { sectionLevelContext } from "./heading-level";
import { createStatePartScope } from "../internal/part-scope";
import { sectionOptions } from "./section.options";
import { attachPartAttributes } from "../internal/part-attributes";

export { sectionOptions } from "./section.options";

export { sectionLevelContext } from "./heading-level";

export type SectionVariant = (typeof sectionOptions.axes.variant)[number];

export interface SectionState {
  /** The heading level granted to this section, fixed for the mount. */
  readonly level: number;
  readonly titled: boolean;
}

export interface SectionProps extends Props {
  /** Declare a heading so nested sections advance one level. Fixed for the mount. */
  titled?: boolean;
  /**
   * `card` wraps the section in a Card surface and the theme writes the option on the section.
   * Fixed for the mount, because it changes the element tree.
   */
  variant?: SectionVariant;
  render?: (props: Props, state: SectionState) => Child;
}

export interface SectionPartProps extends Props {
  render?: (props: Props, state: SectionState) => Child;
}

const sectionScope = createStatePartScope<{
  parts: Context<typeof Section>["parts"];
  state: SectionState;
}>("Section");

/** A content region; declare `titled` when it has a SectionTitle. */
export function Section(
  { titled = false, variant = "plain", render, children, className, ref, ...props }: SectionProps,
  context: Context<typeof Section>,
) {
  const parentLevel = useContext(sectionLevelContext);
  const level = titled ? Math.min(parentLevel + 1, 6) : parentLevel;
  const state = { level, titled };
  const bindings: Props = {
    ...props,
    className,
    ref: [composePartRef(context.parts.root), ref],
    children: (
      <sectionScope.Provider value={{ parts: context.parts, state }}>
        <sectionLevelContext.Provider value={level}>{children}</sectionLevelContext.Provider>
      </sectionScope.Provider>
    ),
  };
  attachPartAttributes(bindings);
  const section = render ? render(bindings, state) : <section {...bindings} />;
  return variant === "card" ? h(Card, { variant: "surface" }, section) : section;
}
Section.meta = {
  name: "section",
  parts: ["root", "header", "title", "description", "actions", "content", "footer"],
  style: defineStyleProps(sectionOptions, { defaults: { variant: "plain" } }),
} as const;

/** Groups the heading, supporting copy, and actions. */
export function SectionHeader(props: SectionPartProps) {
  return sectionScope.part("header", "header", props);
}

/** Renders the section's heading at its declared document level. */
export function SectionTitle(props: SectionPartProps) {
  const scope = sectionScope.use();
  if (!scope.state.titled) throw new Error("SectionTitle requires a titled Section");
  return sectionScope.part("title", `h${scope.state.level}`, props);
}

export function SectionDescription(props: SectionPartProps) {
  return sectionScope.part("description", "p", props);
}

export function SectionActions(props: SectionPartProps) {
  return sectionScope.part("actions", "div", props);
}

export function SectionContent(props: SectionPartProps) {
  return sectionScope.part("content", "div", props);
}

export function SectionFooter(props: SectionPartProps) {
  return sectionScope.part("footer", "footer", props);
}
