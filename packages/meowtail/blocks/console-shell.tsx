import {
  NavigationData,
  type BlockNavigationGroup as SidebarGroup,
  type BlockNavigationItem,
} from "./navigation-data";
import { h, type Child } from "meowjsx";
import { isSignal, mapSignal, type MaybeSignal } from "meowjsx/signal";
import {
  AppBar,
  Card,
  CardContent,
  CommandTrigger,
  Inline,
  PageFrame,
  Sidebar,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarSearch,
  Text,
  AppBarIdentity,
  AppBarTitle,
  AppBarActions,
  PageFrameHeader,
  Button,
} from "meowtail";
import { Icon } from "meowtail/icons";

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
  children?: Child;
}

/**
 * An agent console frame: a labelled sidebar on the canvas and the content on one inset panel
 * whose header is the panel's top edge. When the shell is narrow, under the theme's breakpoint, the
 * sidebar gives way to a tab bar after the content. The provider decides compact; the host owns
 * the tab bar.
 */
export function ConsoleShell(props: ConsoleShellProps) {
  const sidebar = (
    <Sidebar aria-label={props.workspace} collapsible="none">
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
  // Both layouts stay mounted; the provider's state only hides one, so the page keeps its state.
  return (
    <SidebarProvider compactLayout="none">
      {sidebar}
      <SidebarInset
        render={(bindings, state) => (
          <main {...bindings}>
            {bindings.children}
            <div hidden={mapSignal(state.compact, (compact) => !compact)}>
              <NavigationData
                label={props.navigationLabel}
                layout="bar"
                groups={[{ items: props.tabs }]}
                activeId={tabActiveId}
                onSelect={props.onSelect}
              />
            </div>
          </main>
        )}
      >
        {panel}
      </SidebarInset>
    </SidebarProvider>
  );
}
