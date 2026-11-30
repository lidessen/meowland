import { h, type Child, type ComponentRenderContext } from "meowjsx";
import { isSignal, mapSignal, signal, type MaybeSignal } from "meowjsx/signal";
import {
  AppBar,
  Card,
  CardContent,
  CommandTrigger,
  Icon,
  IconButton,
  Inline,
  LayoutItem,
  NavList,
  PageFrame,
  Sidebar,
  Stack,
  Text,
  type NavListGroup,
  type NavListItem,
} from "meowtail";

export interface ConsoleShellProps {
  /** Workspace name beside the mark at the top of the sidebar. */
  workspace: string;
  navigationLabel: string;
  /** Sidebar groups (for example work, setup, projects); fixed for the mount. */
  navigation: readonly NavListGroup[];
  /** The phone tab bar: at most five destinations, each with an icon and a short label. */
  tabs: readonly NavListItem[];
  /** The tab that stands for every destination the tab bar leaves out, such as More. */
  overflowTabId?: string;
  activeId?: MaybeSignal<string>;
  onSelect?: (item: NavListItem) => void;
  onCreate?: () => void;
  createLabel?: string;
  onCommand?: () => void;
  commandLabel?: string;
  /** Shortcut labels for the command trigger; by default ⌘ K on Apple platforms, Ctrl K elsewhere. */
  commandShortcut?: readonly string[];
  title: Child;
  /** Header controls inside the panel, such as filters and the primary action. */
  actions?: Child;
  /** Pinned at the bottom of the sidebar, for example what agents are doing now. */
  footer?: Child;
  /** Width at or below which the sidebar becomes the bottom tab bar. */
  compactBelow?: number;
  children?: Child;
}

function defaultShortcut(): readonly string[] {
  const platform = typeof navigator === "undefined" ? "" : navigator.platform;
  return /Mac|iPhone|iPad/.test(platform) ? ["⌘", "K"] : ["Ctrl", "K"];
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
    <LayoutItem basis={232} shrink={false}>
      <Sidebar
        label={props.navigationLabel}
        header={
          <Inline gap="compact" align="center" justify="between" style={{ flex: "1" }}>
            <Inline gap="compact" align="center">
              <Icon name="box" size={18} />
              <Text variant="label">{props.workspace}</Text>
            </Inline>
            <IconButton size="small" label={props.createLabel ?? "New"} onClick={props.onCreate}>
              <Icon name="plus" size={16} />
            </IconButton>
          </Inline>
        }
        search={
          <CommandTrigger
            label={props.commandLabel ?? "Search or command"}
            shortcut={props.commandShortcut ?? defaultShortcut()}
            onClick={props.onCommand}
          />
        }
        footer={
          props.footer ? (
            <Card>
              <CardContent>{props.footer}</CardContent>
            </Card>
          ) : undefined
        }
      >
        <NavList
          label={props.navigationLabel}
          groups={props.navigation}
          activeId={props.activeId}
          onSelect={props.onSelect}
        />
      </Sidebar>
    </LayoutItem>
  );
  const panel = (
    <PageFrame
      variant="inset"
      scrollOwner="layout"
      headerPlacement="panel"
      bodyInset="panel"
      header={<AppBar surface="none" title={props.title} actions={props.actions} />}
    >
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
  return mapSignal(compact, (narrow) =>
    narrow ? (
      <Stack gap="none" style={{ height: "100%" }}>
        <LayoutItem grow shrink>
          {panel}
        </LayoutItem>
        <NavList
          label={props.navigationLabel}
          layout="bar"
          groups={[{ items: props.tabs }]}
          activeId={tabActiveId}
          onSelect={props.onSelect}
        />
      </Stack>
    ) : (
      <Inline gap="none" align="stretch" wrap={false} style={{ height: "100%" }}>
        {sidebar}
        <LayoutItem grow shrink>
          {panel}
        </LayoutItem>
      </Inline>
    ),
  );
}
