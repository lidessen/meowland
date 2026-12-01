import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { Icon } from "../icons/icon";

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
const linkScope = createContext<Context<typeof ResourceLink>["parts"] | null>(null);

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
  return render ? render(bindings) : <button type="button" {...bindings} />;
}
ResourceLink.meta = {
  name: "resource-link",
  parts: ["root", "icon", "copy", "title", "detail", "trailing"],
} as const;

function resourceLinkPart(
  name: keyof Context<typeof ResourceLink>["parts"],
  { render, ref, ...props }: ResourceLinkPartProps,
  Tag: "span" | "strong" = "span",
) {
  const scope = useContext(linkScope);
  if (!scope) throw new Error("ResourceLink parts require ResourceLink");
  const bindings: Props = { ...props, ref: [composePartRef(scope[name]), ref] };
  return render ? render(bindings) : <Tag {...bindings} />;
}
export function ResourceLinkIcon({ children, ...props }: ResourceLinkPartProps) {
  return resourceLinkPart("icon", {
    ...props,
    "aria-hidden": "true",
    children: children ?? <Icon name="file-text" />,
  });
}
export function ResourceLinkCopy(props: ResourceLinkPartProps) {
  return resourceLinkPart("copy", props);
}
export function ResourceLinkTitle(props: ResourceLinkPartProps) {
  return resourceLinkPart("title", props, "strong");
}
export function ResourceLinkDetail(props: ResourceLinkPartProps) {
  return resourceLinkPart("detail", props);
}
export function ResourceLinkTrailing({ children, ...props }: ResourceLinkPartProps) {
  return resourceLinkPart("trailing", {
    ...props,
    "aria-hidden": "true",
    children: children ?? <Icon name="arrow-up-right" size={16} />,
  });
}
