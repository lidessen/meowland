import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { ArrowUpRightIcon, FileTextIcon } from "../internal/chrome-icons";
import { createPartScope } from "../internal/part-scope";
import { attachPartAttributes } from "../internal/part-attributes";

export interface ResourceLinkPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface ResourceLinkProps extends ResourceLinkPartProps {
  href?: never;
  title?: never;
  detail?: never;
  icon?: never;
  trailing?: never;
}
const linkScope = createPartScope<Context<typeof ResourceLink>["parts"]>("ResourceLink");

/**
 * An actionable reference to an openable file, record or artifact.
 * @keyboard Enter, Space | Activate the focused default button.
 * @keyboard Enter | Follow the reference when it renders a native link.
 */
export function ResourceLink(
  { children, ref, render, ...props }: ResourceLinkProps,
  context: Context<typeof ResourceLink>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <linkScope.Provider value={context.parts}>{children}</linkScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <button type="button" {...bindings} />;
}
ResourceLink.meta = {
  name: "resource-link",
  parts: ["root", "icon", "copy", "title", "detail", "trailing"],
} as const;

export function ResourceLinkIcon({ children, ...props }: ResourceLinkPartProps) {
  return linkScope.part("icon", "span", {
    ...props,
    "aria-hidden": "true",
    children: children ?? <FileTextIcon />,
  });
}
export function ResourceLinkCopy(props: ResourceLinkPartProps) {
  return linkScope.part("copy", "span", props);
}
export function ResourceLinkTitle(props: ResourceLinkPartProps) {
  return linkScope.part("title", "strong", props);
}
export function ResourceLinkDetail(props: ResourceLinkPartProps) {
  return linkScope.part("detail", "span", props);
}
export function ResourceLinkTrailing({ children, ...props }: ResourceLinkPartProps) {
  return linkScope.part("trailing", "span", {
    ...props,
    "aria-hidden": "true",
    children: children ?? <ArrowUpRightIcon size={16} />,
  });
}
