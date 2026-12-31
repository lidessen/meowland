import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { createPartScope } from "../internal/part-scope";
import { entryOptions } from "./entry.options";
import { nestedHeadingLevel } from "./heading-level";
import { attachPartAttributes } from "../internal/part-attributes";

/** Whether an Entry sits directly in an EntryList, which makes it a list item. */
const entryListContext = createContext(false);

export interface EntryListProps extends Props {
  className?: Props["className"];
}

/**
 * A run of content entries, such as posts, notes or releases. Entries are separated by hairlines
 * and sit on the surrounding surface; there is no box around the run.
 */
export function EntryList(
  { className, children, ref, ...props }: EntryListProps,
  context: Context<typeof EntryList>,
) {
  return (
    <ul {...props} className={className} ref={[context.parts.root, ref]}>
      <entryListContext.Provider value={true}>{children}</entryListContext.Provider>
    </ul>
  );
}
EntryList.meta = { name: "entry-list", parts: ["root"] } as const;

export interface EntryPartProps extends Props {
  render?: (props: Props) => Child;
}

export interface EntryProps extends EntryPartProps, ThemedProps<typeof entryOptions> {
  title?: never;
  href?: never;
  eyebrow?: never;
  description?: never;
  meta?: never;
}

const entryScope = createPartScope<Context<typeof Entry>["parts"]>("Entry");

/** A content summary with the list semantics and heading depth of its surrounding region. */
export function Entry(
  { children, size: _size, ref, render, ...props }: EntryProps,
  context: Context<typeof Entry>,
) {
  const Root = useContext(entryListContext) ? "li" : "article";
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <entryScope.Provider value={context.parts}>{children}</entryScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <Root {...bindings} />;
}
Entry.meta = {
  name: "entry",
  parts: ["root", "eyebrow", "title", "link", "description", "meta"],
  style: defineStyleProps(entryOptions, { defaults: { size: "default" } }),
} as const;

export function EntryTitle(props: EntryPartProps) {
  return entryScope.part("title", `h${nestedHeadingLevel()}`, props);
}
export function EntryEyebrow(props: EntryPartProps) {
  return entryScope.part("eyebrow", "p", props);
}
export function EntryLink(props: EntryPartProps) {
  return entryScope.part("link", "a", props);
}
export function EntryDescription(props: EntryPartProps) {
  return entryScope.part("description", "p", props);
}
export function EntryMeta(props: EntryPartProps) {
  return entryScope.part("meta", "div", props);
}
