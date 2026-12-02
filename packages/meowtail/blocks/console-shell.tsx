import {
  NavigationData,
  type BlockNavigationGroup as SidebarGroup,
  type BlockNavigationItem,
} from "./navigation-data";
import { h, type Child, type ComponentRenderContext } from "meowjsx";
import { isSignal, mapSignal, signal, type MaybeSignal } from "meowjsx/signal";
import {
  AppBar,
  Card,
  CardContent,
  CommandTrigger,
  Icon,
  Inline,
  PageFrame,
  Sidebar,
  SidebarFooter,
  SidebarHeader,
  SidebarSearch,
  Text,
  AppBarIdentity,
  AppBarTitle,
  AppBarActions,
  PageFrameHeader,
  Button,
} from "meowtail";

export interface ConsoleShellProps {
  /** Workspace name beside the mark at the top of the sidebar. */
  workspace: string;
  navigationLabel: string;
  /** Sidebar groups (for example work, setup, projects); fixed for the mount. */
  navigation: readonly SidebarGroup[];
  /** The phone tab bar: at most five destinations, each with an icon and a short label. */
  tabs: readonly BlockNavigationItem[];
  /** The tab that stands for every destination the tab bar leaves out, such as More. */
  overflowTabId?: string;
  activeId?: MaybeSignal<string>;
  onSelect?: (item: BlockNavigationItem) => void;
  onCreate?: () => void;
  createLabel?: string;
  onCommand?: () => void;
  commandLabel?: string;
  /** Shortcut chord for the command trigger; defaults to mod+k. */
  commandShortcut?: string;
  title: Child;
  /** Header controls inside the panel, such as filters and the primary action. */
  actions?: Child;
  /** Pinned at the bottom of the sidebar, for example what agents are doing now. */
  footer?: Child;
  /** Width at or below which the sidebar becomes the bottom tab bar. */
  compactBelow?: number;
  children?: Child;
}

/**
 * An agent console frame: a labelled sidebar on the canvas and the content on one inset panel
 * whose header is the panel's top edge. On a narrow screen the sidebar gives way to a tab bar.
 */
export function ConsoleShell(props: ConsoleShellProps, context: ComponentRenderContext) {
  const compact = signal(false);
  if (typeof window !== "undefined" && window.matchMedia) {
    const query = window.matchMedia(`(max-width: ${props.compactBelow ?? 680}px)`);
    const sync = () => {
      compact.value = query.matches;
    };
    sync();
    query.addEventListener("change", sync);
    context.onCleanup(() => query.removeEventListener("change", sync));
  }
  const sidebar = (
    <Sidebar aria-label={props.workspace}>
      <SidebarHeader>
        <Inline gap="group" align="center" justify="between" style={{ flex: "1" }}>
          <Inline gap="group" align="center">
            <Icon name="box" size={18} />
            <Text variant="label">{props.workspace}</Text>
          </Inline>
          {props.onCreate ? (
            <Button
              variant="quiet"
              size="icon-small"
              aria-label={props.createLabel ?? "New"}
              onClick={props.onCreate}
            >
              <Icon name="plus" size={16} />
            </Button>
          ) : null}
        </Inline>
      </SidebarHeader>
      {
        // Without a command there is nothing to trigger, so the sidebar leaves the slot empty.
        props.onCommand ? (
          <SidebarSearch>
            <CommandTrigger shortcut={props.commandShortcut ?? "mod+k"} onClick={props.onCommand}>
              {props.commandLabel ?? "Search or command"}
            </CommandTrigger>
          </SidebarSearch>
        ) : null
      }
      <NavigationData
        label={props.navigationLabel}
        groups={props.navigation}
        activeId={props.activeId}
        onSelect={props.onSelect}
      />
      {props.footer ? (
        <SidebarFooter>
          <Card>
            <CardContent>{props.footer}</CardContent>
          </Card>
        </SidebarFooter>
      ) : null}
    </Sidebar>
  );
  const panel = (
    <PageFrame variant="inset" scrollOwner="layout" headerPlacement="panel" bodyInset="panel">
      <PageFrameHeader>
        <AppBar surface="none">
          <AppBarIdentity>
            <AppBarTitle>{props.title}</AppBarTitle>
          </AppBarIdentity>
          {props.actions ? <AppBarActions>{props.actions}</AppBarActions> : null}
        </AppBar>
      </PageFrameHeader>

      {props.children}
    </PageFrame>
  );
  const tabActive = (id: string) =>
    props.overflowTabId && !props.tabs.some((tab) => tab.id === id) ? props.overflowTabId : id;
  const tabActiveId = isSignal(props.activeId)
    ? mapSignal(props.activeId, tabActive)
    : props.activeId === undefined
      ? undefined
      : tabActive(props.activeId);
  // Both layouts stay mounted; the breakpoint only changes styles, so the page keeps its state.
  const when = <T,>(wide: T, narrow: T) => mapSignal(compact, (value) => (value ? narrow : wide));
  return (
    <div
      style={{
        display: "flex",
        flexDirection: when("row", "column"),
        height: "100%",
        minHeight: 0,
      }}
    >
      <div style={{ display: when("block", "none"), flex: "0 0 232px", minWidth: 0 }}>
        {sidebar}
      </div>
      <div style={{ flex: "1 1 0", minWidth: 0, minHeight: 0 }}>{panel}</div>
      <div style={{ display: when("none", "block"), flex: "none" }}>
        <NavigationData
          label={props.navigationLabel}
          layout="bar"
          groups={[{ items: props.tabs }]}
          activeId={tabActiveId}
          onSelect={props.onSelect}
        />
      </div>
    </div>
  );
}
