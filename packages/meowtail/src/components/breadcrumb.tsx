import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { createPartScope } from "../internal/part-scope";
import { attachPartAttributes } from "../internal/part-attributes";

export interface BreadcrumbLabels {
  /** The navigation landmark's accessible name when no `aria-label` or `aria-labelledby` is given. Defaults to "Current location". */
  navigation?: string;
}
export interface BreadcrumbProps extends Props {
  /** Live built-in copy for the landmark. */
  labels?: MaybeSignal<BreadcrumbLabels>;
  items?: never;
  label?: never;
  render?: (props: Props) => Child;
}
export interface BreadcrumbPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface BreadcrumbLinkProps extends Props {
  current?: MaybeSignal<boolean>;
  href?: never;
  as?: never;
  /** Forward the bindings to a native anchor with its destination. */
  render: (props: Props) => Child;
}
const breadcrumbScope = createPartScope<Context<typeof Breadcrumb>["parts"]>("Breadcrumb");

/** An explicitly named path to the current location. */
export function Breadcrumb(
  { children, labels, render, ref, ...props }: BreadcrumbProps,
  context: Context<typeof Breadcrumb>,
) {
  const bindings: Props = {
    ...props,
    "aria-label":
      props["aria-label"] ??
      (props["aria-labelledby"]
        ? undefined
        : derived(() => unwrap(labels)?.navigation ?? "Current location")),
    ref: [composePartRef(context.parts.root), ref],
    children: <breadcrumbScope.Provider value={context.parts}>{children}</breadcrumbScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <nav {...bindings} />;
}
Breadcrumb.meta = {
  name: "breadcrumb",
  parts: ["root", "list", "item", "link", "current", "separator"],
} as const;

export function BreadcrumbList(props: BreadcrumbPartProps) {
  return breadcrumbScope.part("list", "ol", props);
}
export function BreadcrumbItem(props: BreadcrumbPartProps) {
  return breadcrumbScope.part("item", "li", props);
}
export function BreadcrumbLink({ current = false, render, ref, ...props }: BreadcrumbLinkProps) {
  return breadcrumbScope.part("link", "span", {
    ...props,
    "aria-current": derived(
      () => unwrap(props["aria-current"]) ?? (unwrap(current) ? "page" : undefined),
    ),
    render,
    ref,
  });
}
export function BreadcrumbCurrent(props: BreadcrumbPartProps) {
  return breadcrumbScope.part("current", "span", {
    ...props,
    "aria-current": props["aria-current"] ?? "page",
  });
}
export function BreadcrumbSeparator({
  children = "/",
  render,
  ref,
  ...props
}: BreadcrumbPartProps) {
  return breadcrumbScope.part("separator", "span", {
    ...props,
    "aria-hidden": "true",
    children,
    render,
    ref,
  });
}
