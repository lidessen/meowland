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
import { development } from "../internal/part-scope";
import { useSidebarShell } from "../internal/sidebar-shell";
import { useSidebarMenuParts } from "./sidebar-content";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

type MenuButtonParts = {
  [K in keyof Context<typeof SidebarMenuButton>["parts"]]: PartDescriptor<string, string>;
};
export interface SidebarMenuButtonState {
  readonly current: ReadableSignal<boolean>;
  readonly disabled: ReadableSignal<boolean>;
}
export interface SidebarMenuButtonProps extends Props {
  current?: MaybeSignal<boolean>;
  disabled?: MaybeSignal<boolean>;
  active?: never;
  label?: never;
  icon?: never;
  badge?: never;
  href?: never;
  as?: never;
  render?: (props: Props, state: SidebarMenuButtonState) => Child;
}
export interface SidebarMenuPartProps extends Props {
  render?: (props: Props, state: SidebarMenuButtonState) => Child;
}
interface ItemScope {
  parts: MenuButtonParts;
  state: SidebarMenuButtonState;
  labels: ReturnType<typeof signal<readonly MaybeSignal<string>[]>>;
  descriptions: ReturnType<typeof signal<readonly MaybeSignal<string>[]>>;
  /** The mounted label element, read when a collapsed item shows its tooltip. */
  labelElement: HTMLElement | undefined;
  hasIcon: boolean;
  add(target: "labels" | "descriptions", id: MaybeSignal<string>): () => void;
}
const itemContext = createContext<ItemScope | null>(null);
function useItem(): ItemScope {
  const item = useContext(itemContext);
  if (!item) throw new Error("SidebarMenuButton parts require a SidebarMenuButton");
  return item;
}

/**
 * A native action or rendered link identifying the host's current location. Inside a
 * `SidebarProvider`, activating it closes an open drawer with the reason `item-press`. In a
 * `Sidebar collapsible="icon"` that is collapsed, the item shows only its icon, keeps its name from
 * the label and shows the label in a tooltip on hover and keyboard focus; it needs a
 * `SidebarMenuIcon`, and development builds warn when it has none.
 * @keyboard Enter, Space | Activate an enabled default navigation button.
 * @keyboard Enter | Follow an enabled item rendered as a native link.
 */
export function SidebarMenuButton(
  { children, current = false, disabled = false, render, ref, ...props }: SidebarMenuButtonProps,
  context: Context<typeof SidebarMenuButton>,
) {
  const parts = useSidebarMenuParts() ?? context.parts;
  const shell = useSidebarShell();
  const state: SidebarMenuButtonState = {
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
    labelElement: undefined,
    hasIcon: false,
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
    // Choosing a destination closes the shell's drawer.
    if (!event.defaultPrevented) shell?.itemPress(event);
  };
  // Fixed for the mount, like `collapsible`: only an icon sidebar's items carry a tooltip.
  const withTooltip = shell?.collapsible.value === "icon";
  const tooltipText = signal("");
  const showName = () => {
    tooltipText.value =
      scope.labelElement?.textContent?.trim() || String(unwrap(props["aria-label"]) ?? "");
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
    ...(withTooltip
      ? {
          onPointerEnter(event: PointerEvent) {
            if (typeof props.onPointerEnter === "function") props.onPointerEnter(event);
            showName();
          },
          onFocus(event: FocusEvent) {
            if (typeof props.onFocus === "function") props.onFocus(event);
            showName();
          },
        }
      : {}),
    ref: [
      composePartRef(parts.root),
      ref,
      withTooltip
        ? () => {
            // The button's children mount after its ref runs.
            if (development())
              queueMicrotask(() => {
                if (!scope.hasIcon)
                  console.warn(
                    'A SidebarMenuButton in a Sidebar with collapsible="icon" needs a SidebarMenuIcon: the collapsed sidebar shows only the icon.',
                  );
              });
          }
        : undefined,
    ],
    children: <itemContext.Provider value={scope}>{children}</itemContext.Provider>,
  };
  const element = (own: Props) =>
    render ? (
      render(
        {
          ...own,
          "aria-disabled": derived(() =>
            state.disabled.value ? "true" : unwrap(props["aria-disabled"]),
          ),
          tabIndex: derived(() => (state.disabled.value ? -1 : unwrap(props.tabIndex))),
        },
        state,
      )
    ) : (
      <button {...own} type={props.type ?? "button"} disabled={state.disabled} />
    );
  if (!withTooltip || !shell) return element(bindings);
  const iconCollapsed = derived(() => shell.collapsed.value && shell.collapsible.value === "icon");
  return (
    <Tooltip disabled={derived(() => !iconCollapsed.value)}>
      <TooltipTrigger
        render={(trigger) =>
          // The tooltip repeats the label, which already names the item, so it is not a description.
          element({ ...bindings, ref: [trigger.ref, bindings.ref] })
        }
      />
      <TooltipContent side="right" align="center">
        {tooltipText}
      </TooltipContent>
    </Tooltip>
  );
}
SidebarMenuButton.meta = {
  name: "sidebar-menu-button",
  parts: ["root", "icon", "label", "description", "badge", "meta"],
} as const;

function part(name: "icon" | "badge" | "meta", props: SidebarMenuPartProps) {
  const item = useItem();
  const { render, ref, ...rest } = props;
  if (name === "icon") item.hasIcon = true;
  const bindings: Props = {
    ...rest,
    ...(name === "icon" ? { "aria-hidden": "true" } : {}),
    ref: [composePartRef(item.parts[name]), ref],
  };
  return render ? render(bindings, item.state) : <span {...bindings} />;
}
export function SidebarMenuIcon(props: SidebarMenuPartProps) {
  return part("icon", props);
}
export function SidebarMenuBadge(props: SidebarMenuPartProps) {
  return part("badge", props);
}
export function SidebarMenuMeta(props: SidebarMenuPartProps) {
  return part("meta", props);
}
function textPart(
  name: "label" | "description",
  { render, ref, id, ...props }: SidebarMenuPartProps,
) {
  const item = useItem();
  const idValue = (id ?? elementId(`sidebar-menu-button-${name}`)) as MaybeSignal<string>;
  const release = item.add(name === "label" ? "labels" : "descriptions", idValue);
  const bindings: Props = {
    ...props,
    id: idValue,
    ref: [
      composePartRef(item.parts[name]),
      () => release,
      name === "label"
        ? (element: HTMLElement) => {
            item.labelElement = element;
            return () => {
              if (item.labelElement === element) item.labelElement = undefined;
            };
          }
        : undefined,
      ref,
    ],
  };
  try {
    return render ? render(bindings, item.state) : <span {...bindings} />;
  } catch (error) {
    release();
    throw error;
  }
}
export function SidebarMenuLabel(props: SidebarMenuPartProps) {
  return textPart("label", props);
}
export function SidebarMenuDescription(props: SidebarMenuPartProps) {
  return textPart("description", props);
}
