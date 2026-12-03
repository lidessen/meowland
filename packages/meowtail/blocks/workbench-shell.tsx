import {
  NavigationData,
  type BlockNavigationGroup as SidebarGroup,
  type BlockNavigationItem,
} from "./navigation-data";
import { h, type Child } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import {
  AppBar,
  PageFrame,
  AppBarIdentity,
  AppBarTitle,
  AppBarStatus,
  AppBarActions,
  PageFrameHeader,
  Sidebar,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "meowtail";

export interface WorkbenchShellProps {
  /** The product mark and name at the top of the sidebar. */
  brand?: Child;
  title: Child;
  status?: Child;
  actions?: Child;
  navigationLabel: string;
  /** Navigation groups are fixed for the mount. */
  navigation: readonly SidebarGroup[];
  activeId?: MaybeSignal<string>;
  onSelect?: (item: BlockNavigationItem) => void;
  children?: Child;
}

/**
 * A workbench frame; the host owns navigation, actions and the main content. The navigation sits
 * in a sidebar beside the page and opens as a drawer when the frame is narrow.
 */
export function WorkbenchShell(props: WorkbenchShellProps) {
  return (
    <SidebarProvider>
      <Sidebar aria-label={props.navigationLabel}>
        {props.brand !== undefined && props.brand !== null ? (
          <SidebarHeader>{props.brand}</SidebarHeader>
        ) : null}
        <NavigationData
          label={`${props.navigationLabel} sections`}
          groups={props.navigation}
          activeId={props.activeId}
          onSelect={props.onSelect}
        />
      </Sidebar>
      <SidebarInset>
        <PageFrame variant="page" scrollOwner="layout">
          <PageFrameHeader>
            <AppBar>
              <SidebarTrigger />
              <AppBarIdentity>
                <AppBarTitle>{props.title}</AppBarTitle>
                {props.status !== undefined && props.status !== null ? (
                  <AppBarStatus>{props.status}</AppBarStatus>
                ) : null}
              </AppBarIdentity>
              {props.actions ? <AppBarActions>{props.actions}</AppBarActions> : null}
            </AppBar>
          </PageFrameHeader>
          {props.children}
        </PageFrame>
      </SidebarInset>
    </SidebarProvider>
  );
}
