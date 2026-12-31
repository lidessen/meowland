import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { createPartScope } from "../internal/part-scope";
import { attachPartAttributes } from "../internal/part-attributes";
export interface PageHeaderProps extends Props {
  title?: never;
  description?: never;
  titleId?: never;
  leading?: never;
  actions?: never;
  render?: (props: Props) => Child;
}
export interface PageHeaderPartProps extends Props {
  render?: (props: Props) => Child;
}
const headerScope = createPartScope<Context<typeof PageHeader>["parts"]>("PageHeader");
/** A page-level title block; heading depth stays owned by the surrounding Page and Section. */
export function PageHeader(
  { children, render, ref, ...props }: PageHeaderProps,
  context: Context<typeof PageHeader>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <headerScope.Provider value={context.parts}>{children}</headerScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <header {...bindings} />;
}
PageHeader.meta = {
  name: "page-header",
  parts: ["root", "copy", "heading", "leading", "title", "description", "actions"],
} as const;
export function PageHeaderCopy(props: PageHeaderPartProps) {
  return headerScope.part("copy", "div", props);
}
export function PageHeaderHeading(props: PageHeaderPartProps) {
  return headerScope.part("heading", "div", props);
}
export function PageHeaderLeading(props: PageHeaderPartProps) {
  return headerScope.part("leading", "div", props);
}
export function PageHeaderTitle(props: PageHeaderPartProps) {
  return headerScope.part("title", "h1", props);
}
export function PageHeaderDescription(props: PageHeaderPartProps) {
  return headerScope.part("description", "p", props);
}
export function PageHeaderActions(props: PageHeaderPartProps) {
  return headerScope.part("actions", "div", props);
}
