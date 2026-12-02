import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { defineStyleProps } from "meowcss/meowjsx";
import { Card } from "./card";
import { sectionLevelContext } from "./heading-level";
import { sectionOptions } from "./section.options";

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

const sectionScope = createContext<{
  parts: Context<typeof Section>["parts"];
  state: SectionState;
} | null>(null);

function useSection() {
  const scope = useContext(sectionScope);
  if (!scope) throw new Error("Section parts require a Section");
  return scope;
}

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
  const section = render ? render(bindings, state) : <section {...bindings} />;
  return variant === "card" ? h(Card, { variant: "surface" }, section) : section;
}
Section.meta = {
  name: "section",
  parts: ["root", "header", "title", "description", "actions", "content", "footer"],
  style: defineStyleProps(sectionOptions, { defaults: { variant: "plain" } }),
} as const;

/** Groups the heading, supporting copy, and actions. */
export function SectionHeader({ render, ref, ...props }: SectionPartProps) {
  const scope = useSection();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.header), ref] };
  return render ? render(bindings, scope.state) : <header {...bindings} />;
}

/** Renders the section's heading at its declared document level. */
export function SectionTitle({ render, ref, ...props }: SectionPartProps) {
  const scope = useSection();
  if (!scope.state.titled) throw new Error("SectionTitle requires a titled Section");
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.title), ref] };
  return render ? render(bindings, scope.state) : h(`h${scope.state.level}`, bindings);
}

export function SectionDescription({ render, ref, ...props }: SectionPartProps) {
  const scope = useSection();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.description), ref] };
  return render ? render(bindings, scope.state) : <p {...bindings} />;
}

export function SectionActions({ render, ref, ...props }: SectionPartProps) {
  const scope = useSection();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.actions), ref] };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}

export function SectionContent({ render, ref, ...props }: SectionPartProps) {
  const scope = useSection();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.content), ref] };
  return render ? render(bindings, scope.state) : <div {...bindings} />;
}

export function SectionFooter({ render, ref, ...props }: SectionPartProps) {
  const scope = useSection();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.footer), ref] };
  return render ? render(bindings, scope.state) : <footer {...bindings} />;
}
