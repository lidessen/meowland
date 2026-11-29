import { h, type Child, type ComponentRenderContext } from "meowjsx";
import { mapSignal, signal, type MaybeSignal } from "meowjsx/signal";
import {
  AppBar,
  Button,
  Card,
  CardContent,
  Icon,
  IconButton,
  Inline,
  LayoutItem,
  NavList,
  PageFrame,
  ShortcutKeys,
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
  activeId?: MaybeSignal<string>;
  onSelect?: (item: NavListItem) => void;
  onCreate?: () => void;
  createLabel?: string;
  onCommand?: () => void;
  commandLabel?: string;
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
 * An agent console frame: a labelled sidebar on the canvas and the content on one inset panel.
 * On a narrow screen the sidebar gives way to a tab bar at the bottom.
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
  const createLabel = props.createLabel ?? "New";
  const sidebar = (
    <LayoutItem basis={232} shrink={false}>
      <Stack gap="normal">
        <Inline gap="compact" align="center" justify="between">
          <Inline gap="compact" align="center">
            <Icon name="box" size={18} />
            <Text variant="label">{props.workspace}</Text>
          </Inline>
          <IconButton size="small" label={createLabel} onClick={props.onCreate}>
            <Icon name="plus" size={16} />
          </IconButton>
        </Inline>
        <Button variant="outline" onClick={props.onCommand}>
          <Icon name="search" size={14} />
          {props.commandLabel ?? "Search or command"}
          <ShortcutKeys keys={["Mod", "K"]} />
        </Button>
        <NavList
          label={props.navigationLabel}
          groups={props.navigation}
          activeId={props.activeId}
          onSelect={props.onSelect}
        />
        {props.footer ? (
          <Card>
            <CardContent>{props.footer}</CardContent>
          </Card>
        ) : null}
      </Stack>
    </LayoutItem>
  );
  const panel = (
    <PageFrame
      variant="inset"
      scrollOwner="layout"
      style={{ height: "100%" }}
      header={<AppBar title={props.title} actions={props.actions} />}
    >
      {props.children}
    </PageFrame>
  );
  return mapSignal(compact, (narrow) =>
    narrow ? (
      <Stack gap="none" style={{ height: "100%" }}>
        <LayoutItem grow shrink>
          {panel}
        </LayoutItem>
        <LayoutItem shrink={false}>
          <NavList
            label={props.navigationLabel}
            layout="bar"
            groups={[{ items: props.tabs }]}
            activeId={props.activeId}
            onSelect={props.onSelect}
          />
        </LayoutItem>
      </Stack>
    ) : (
      <Inline gap="normal" align="stretch" wrap={false} style={{ height: "100%" }}>
        {sidebar}
        <LayoutItem grow shrink>
          {panel}
        </LayoutItem>
      </Inline>
    ),
  );
}
