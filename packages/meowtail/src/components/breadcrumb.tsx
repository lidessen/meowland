import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";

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
const breadcrumbContext = createContext<Context<typeof Breadcrumb>["parts"] | null>(null);
function useParts() {
  const parts = useContext(breadcrumbContext);
  if (!parts) throw new Error("Breadcrumb parts require a Breadcrumb");
  return parts;
}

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
    children: (
      <breadcrumbContext.Provider value={context.parts}>{children}</breadcrumbContext.Provider>
    ),
  };
  return render ? render(bindings) : <nav {...bindings} />;
}
Breadcrumb.meta = {
  name: "breadcrumb",
  parts: ["root", "list", "item", "link", "current", "separator"],
} as const;

export function BreadcrumbList({ render, ref, ...props }: BreadcrumbPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.list), ref] };
  return render ? render(bindings) : <ol {...bindings} />;
}
export function BreadcrumbItem({ render, ref, ...props }: BreadcrumbPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.item), ref] };
  return render ? render(bindings) : <li {...bindings} />;
}
export function BreadcrumbLink({ current = false, render, ref, ...props }: BreadcrumbLinkProps) {
  const parts = useParts();
  const bindings: Props = {
    ...props,
    "aria-current": derived(
      () => unwrap(props["aria-current"]) ?? (unwrap(current) ? "page" : undefined),
    ),
    ref: [composePartRef(parts.link), ref],
  };
  return render(bindings);
}
export function BreadcrumbCurrent({ render, ref, ...props }: BreadcrumbPartProps) {
  const parts = useParts();
  const bindings: Props = {
    ...props,
    "aria-current": props["aria-current"] ?? "page",
    ref: [composePartRef(parts.current), ref],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
export function BreadcrumbSeparator({
  children = "/",
  render,
  ref,
  ...props
}: BreadcrumbPartProps) {
  const parts = useParts();
  const bindings: Props = {
    ...props,
    "aria-hidden": "true",
    children,
    ref: [composePartRef(parts.separator), ref],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
