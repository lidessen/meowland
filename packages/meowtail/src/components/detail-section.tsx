import { createContext, useContext, type Props, type Context, h } from "meowjsx";
import { nestedHeadingLevel, sectionLevelContext } from "./heading-level";
import { createPartScope, type PartProps } from "../internal/part-scope";

export interface DetailSectionProps extends Props {
  title?: never;
  aside?: never;
  className?: Props["className"];
}

const section = createPartScope<Context<typeof DetailSection>["parts"]>("DetailSection");
/** The heading level the section's title renders, which nested sections continue from. */
const levelContext = createContext(2);

/**
 * One titled block inside a detail surface (a side panel or a full-screen reader). Compose it from
 * `DetailSectionHeader` (`DetailSectionTitle` and an optional `DetailSectionAside`) and
 * `DetailSectionBody`. Blocks are separated by a hairline; the heading is a small label, not a
 * page title. Its level sits one below the surrounding `Page` or `Section` heading, and nested
 * sections continue from it.
 */
export function DetailSection(
  { className, children, ...props }: DetailSectionProps,
  context: Context<typeof DetailSection>,
) {
  const level = nestedHeadingLevel();
  return (
    <section {...props} className={className} ref={[context.parts.root, props.ref]}>
      <section.Provider value={context.parts}>
        <levelContext.Provider value={level}>{children}</levelContext.Provider>
      </section.Provider>
    </section>
  );
}
DetailSection.meta = {
  name: "detail-section",
  parts: ["root", "header", "title", "aside", "body"],
} as const;

/** The heading line: the title and an optional quiet fact. */
export function DetailSectionHeader(props: PartProps) {
  return section.part("header", "div", props);
}
/** The section's heading, one level below the surrounding region. */
export function DetailSectionTitle(props: PartProps) {
  return section.part("title", `h${useContext(levelContext)}`, props);
}
/** A quiet fact on the heading line, such as a count or a caveat. */
export function DetailSectionAside(props: PartProps) {
  return section.part("aside", "span", props);
}
/** The block's content; nested sections continue from the title's level. */
export function DetailSectionBody({ children, ...props }: PartProps) {
  const level = useContext(levelContext);
  return section.part("body", "div", {
    ...props,
    children: <sectionLevelContext.Provider value={level}>{children}</sectionLevelContext.Provider>,
  });
}
