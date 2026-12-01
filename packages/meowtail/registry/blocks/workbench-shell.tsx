import {
  NavigationData,
  type BlockNavigationGroup as NavListGroup,
  type BlockNavigationItem as NavListItem,
} from "./navigation-data";
import { h, type Child } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import {
  AppBar,
  Grid,
  PageFrame,
  Toolbar,
  AppBarIdentity,
  AppBarTitle,
  AppBarStatus,
  AppBarActions,
  PageFrameHeader,
  PageFrameToolbar,
} from "meowtail";

export interface WorkbenchShellProps {
  title: Child;
  status?: Child;
  actions?: Child;
  navigationLabel: string;
  /** Navigation groups are fixed for the mount. */
  navigation: readonly NavListGroup[];
  activeId?: MaybeSignal<string>;
  onSelect?: (item: NavListItem) => void;
  toolbarLabel: string;
  toolbar?: Child;
  children?: Child;
}

/** A workbench frame; the host owns navigation, actions and the main content. */
export function WorkbenchShell(props: WorkbenchShellProps) {
  return (
    <PageFrame variant="workspace">
      <PageFrameHeader>
        <AppBar>
          <AppBarIdentity>
            <AppBarTitle>{props.title}</AppBarTitle>
            {props.status !== undefined && props.status !== null ? (
              <AppBarStatus>{props.status}</AppBarStatus>
            ) : null}
          </AppBarIdentity>
          {props.actions ? <AppBarActions>{props.actions}</AppBarActions> : null}
        </AppBar>
      </PageFrameHeader>
      <PageFrameToolbar>
        {props.toolbar ? (
          <Toolbar aria-label={props.toolbarLabel}>{props.toolbar}</Toolbar>
        ) : undefined}
      </PageFrameToolbar>

      <Grid minColumnWidth="compact">
        <NavigationData
          label={props.navigationLabel}
          groups={props.navigation}
          activeId={props.activeId}
          onSelect={props.onSelect}
        />
        <main>{props.children}</main>
      </Grid>
    </PageFrame>
  );
}
