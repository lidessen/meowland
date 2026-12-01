import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type PartDescriptor,
  type Props,
} from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type ReadableSignal } from "meowjsx/signal";
import { deferStaticAttribute } from "meowjsx/web";
import { elementId } from "../shared/element-id";

type NavItemParts = {
  [K in keyof Context<typeof NavItem>["parts"]]: PartDescriptor<string, string>;
};
export interface NavItemState {
  readonly current: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
}
export interface NavItemProps extends Props {
  current?: MaybeSignal<boolean>;
  disabled?: MaybeSignal<boolean>;
  active?: never;
  label?: never;
  icon?: never;
  badge?: never;
  href?: never;
  as?: never;
  render?: (props: Props, state: NavItemState) => Child;
}
export interface NavItemPartProps extends Props {
  render?: (props: Props, state: NavItemState) => Child;
}
export interface NavItemBadgeProps extends NavItemPartProps {
  tone?: "neutral" | "accent";
}
interface ItemScope {
  parts: NavItemParts;
  state: NavItemState;
  labels: ReturnType<typeof signal<readonly MaybeSignal<string>[]>>;
  descriptions: ReturnType<typeof signal<readonly MaybeSignal<string>[]>>;
  add(target: "labels" | "descriptions", id: MaybeSignal<string>): () => void;
}
export const navItemPresentation = createContext<NavItemParts | null>(null);
const itemContext = createContext<ItemScope | null>(null);
function useItem(): ItemScope {
  const item = useContext(itemContext);
  if (!item) throw new Error("NavItem parts require a NavItem");
  return item;
}

/**
 * A native action or rendered link identifying the host's current location.
 * @keyboard Enter, Space | Activate an enabled default navigation button.
 * @keyboard Enter | Follow an enabled item rendered as a native link.
 */
export function NavItem(
  { children, current = false, disabled = false, render, ref, ...props }: NavItemProps,
  context: Context<typeof NavItem>,
) {
  const parts = useContext(navItemPresentation) ?? context.parts;
  const state: NavItemState = {
    current: derived(() => !!unwrap(current)),
    disabled: derived(() => !!unwrap(disabled)),
  };
  const labels = signal<readonly MaybeSignal<string>[]>([]);
  const descriptions = signal<readonly MaybeSignal<string>[]>([]);
  const scope: ItemScope = {
    parts,
    state,
    labels,
    descriptions,
    add(target, id) {
      const store = target === "labels" ? labels : descriptions;
      store.value = [...store.value, id];
      return () => {
        store.value = store.value.filter((entry) => entry !== id);
      };
    },
  };
  const onClick = (event: MouseEvent) => {
    if (state.disabled.value) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (typeof props.onClick === "function") props.onClick(event);
  };
  const label = props["aria-label"];
  const labelledBy = props["aria-labelledby"];
  const describedBy = props["aria-describedby"];
  const bindings: Props = {
    ...props,
    "aria-current": derived(
      () => unwrap(props["aria-current"]) ?? (state.current.value ? "page" : undefined),
    ),
    "aria-labelledby": deferStaticAttribute(
      derived(
        () =>
          unwrap(labelledBy) ??
          (unwrap(label)
            ? undefined
            : labels.value.map(unwrap).filter(Boolean).join(" ") || undefined),
      ),
    ),
    "aria-describedby": deferStaticAttribute(
      derived(
        () =>
          [unwrap(describedBy), ...descriptions.value.map(unwrap)].filter(Boolean).join(" ") ||
          undefined,
      ),
    ),
    "data-current": derived(() => (state.current.value ? "" : undefined)),
    "data-disabled": derived(() => (state.disabled.value ? "" : undefined)),
    onClick,
    ref: [composePartRef(parts.root), ref],
    children: (
      <navItemPresentation.Provider value={null}>
        <itemContext.Provider value={scope}>{children}</itemContext.Provider>
      </navItemPresentation.Provider>
    ),
  };
  if (render)
    return render(
      {
        ...bindings,
        "aria-disabled": derived(() =>
          state.disabled.value ? "true" : unwrap(props["aria-disabled"]),
        ),
        tabIndex: derived(() => (state.disabled.value ? -1 : unwrap(props.tabIndex))),
      },
      state,
    );
  return <button {...bindings} type={props.type ?? "button"} disabled={state.disabled} />;
}
NavItem.meta = {
  name: "nav-item",
  parts: ["root", "icon", "label", "description", "badge", "meta"],
} as const;

function part(
  name: "icon" | "badge" | "meta",
  props: NavItemPartProps & { tone?: "neutral" | "accent" },
) {
  const item = useItem();
  const { render, ref, tone, ...rest } = props;
  const bindings: Props = {
    ...rest,
    ...(name === "icon" ? { "aria-hidden": "true" } : {}),
    ...(tone ? { "data-tone": tone } : {}),
    ref: [composePartRef(item.parts[name]), ref],
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function NavItemIcon(props: NavItemPartProps) {
  return part("icon", props);
}
export function NavItemBadge(props: NavItemBadgeProps) {
  return part("badge", props);
}
export function NavItemMeta(props: NavItemPartProps) {
  return part("meta", props);
}
function textPart(name: "label" | "description", { render, ref, id, ...props }: NavItemPartProps) {
  const item = useItem();
  const idValue = (id ?? elementId(`nav-item-${name}`)) as MaybeSignal<string>;
  const release = item.add(name === "label" ? "labels" : "descriptions", idValue);
  const bindings: Props = {
    ...props,
    id: idValue,
    ref: [composePartRef(item.parts[name]), () => release, ref],
  };
  try {
    return render ? render(bindings, item.state) : <span {...bindings} />;
  } catch (error) {
    release();
    throw error;
  }
}
export function NavItemLabel(props: NavItemPartProps) {
  return textPart("label", props);
}
export function NavItemDescription(props: NavItemPartProps) {
  return textPart("description", props);
}
