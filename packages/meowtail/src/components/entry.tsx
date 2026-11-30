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
import { entryOptions } from "./entry.options";
import { nestedHeadingLevel } from "./heading-level";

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

const entryScope = createContext<Context<typeof Entry>["parts"] | null>(null);

/** A content summary with the list semantics and heading depth of its surrounding region. */
export function Entry(
  {
    title: _title,
    href: _href,
    eyebrow: _eyebrow,
    description: _description,
    meta: _meta,
    children,
    ref,
    render,
    ...props
  }: EntryProps,
  context: Context<typeof Entry>,
) {
  const Root = useContext(entryListContext) ? "li" : "article";
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <entryScope.Provider value={context.parts}>{children}</entryScope.Provider>,
  };
  return render ? render(bindings) : <Root {...bindings} />;
}
Entry.meta = {
  name: "entry",
  parts: ["root", "eyebrow", "title", "link", "description", "meta"],
  style: defineStyleProps(entryOptions, { defaults: { size: "default" } }),
} as const;

function entryPart(
  name: keyof Context<typeof Entry>["parts"],
  Tag: string,
  { render, ref, ...props }: EntryPartProps,
) {
  const scope = useContext(entryScope);
  if (!scope) throw new Error("Entry parts require Entry");
  const bindings: Props = { ...props, ref: [composePartRef(scope[name]), ref] };
  return render ? render(bindings) : <Tag {...bindings} />;
}

export function EntryTitle(props: EntryPartProps) {
  return entryPart("title", `h${nestedHeadingLevel()}`, props);
}
export function EntryEyebrow(props: EntryPartProps) {
  return entryPart("eyebrow", "p", props);
}
export function EntryLink(props: EntryPartProps) {
  return entryPart("link", "a", props);
}
export function EntryDescription(props: EntryPartProps) {
  return entryPart("description", "p", props);
}
export function EntryMeta(props: EntryPartProps) {
  return entryPart("meta", "div", props);
}
