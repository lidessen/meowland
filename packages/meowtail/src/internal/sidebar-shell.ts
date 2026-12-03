import { createContext, useContext } from "meowjsx";
import type { ReadableSignal, WritableSignal } from "meowjsx/signal";
import type { ChangeSource, PopupChangeReason } from "../shared/change-details";

/** Read-only state a `SidebarProvider` passes to its `render` and to `SidebarInset` and `SidebarTrigger`. */
export interface SidebarProviderState {
  /** The sidebar is open in its inline presentation. */
  readonly open: ReadableSignal<boolean>;
  /** The provider is narrower than the theme's compact breakpoint. */
  readonly compact: ReadableSignal<boolean>;
  /** The modal drawer is open. Always `false` unless the layout is compact. */
  readonly drawerOpen: ReadableSignal<boolean>;
}

/** The shell one `SidebarProvider` shares with its `Sidebar`, `SidebarInset`, `SidebarTrigger` and menu buttons. */
export interface SidebarShell {
  readonly state: SidebarProviderState;
  /** `compactLayout` is `"drawer"`: the one sidebar moves into a modal drawer when compact. */
  readonly drawerLayout: boolean;
  /** The aside lives in the drawer's dialog right now. */
  readonly presented: ReadableSignal<boolean>;
  /** The default accessible name of a `SidebarTrigger`, from the provider's `labels`. */
  readonly triggerLabel: ReadableSignal<string>;
  readonly collapsible: WritableSignal<"offcanvas" | "icon" | "none">;
  /**
   * The inline sidebar is collapsed: hidden for `"offcanvas"`, narrowed to its icon column for
   * `"icon"`. Never true in the drawer or for `"none"`.
   */
  readonly collapsed: ReadableSignal<boolean>;
  readonly asideId: WritableSignal<string | undefined>;
  readonly label: WritableSignal<string | undefined>;
  registerAside(element: HTMLElement): () => void;
  registerTrigger(element: HTMLElement): () => void;
  /** Ask for the sidebar to be open or closed in its current presentation. */
  request(next: boolean, reason: PopupChangeReason, event?: Event, source?: ChangeSource): boolean;
  /** A `SidebarTrigger` was pressed: toggle in the current presentation and remember it as the focus return. */
  pressTrigger(trigger: HTMLElement, event: Event): boolean;
  /** A `SidebarMenuButton` was activated: an open drawer closes with `item-press`. */
  itemPress(event: Event): void;
}

export const sidebarShellContext = createContext<SidebarShell | null>(null);

/** The enclosing provider's shell, or `null` for a sidebar used on its own. */
export function useSidebarShell(): SidebarShell | null {
  return useContext(sidebarShellContext);
}
