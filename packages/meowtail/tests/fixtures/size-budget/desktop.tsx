import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { applyTheme, mountStyles } from "meowcss/web";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarStatus,
  AppBarTitle,
  Avatar,
  Badge,
  Button,
  Collapsible,
  CollapsibleSummary,
  Command,
  CommandContent,
  CommandOpener,
  CommandTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
  Menu,
  MenuContent,
  MenuIcon,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  PageFrame,
  PageFrameFooter,
  PageFrameHeader,
  PageFrameNotice,
  SearchInput,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarProvider,
  SidebarSearch,
  SidebarTrigger,
  ToastRegion,
  WindowTitleBar,
  WindowTitleBarLeading,
  WindowTitleBarTitle,
  WindowTitleBarTrailing,
  type CommandItem,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme } from "meowtail/theme";
import { installFocusModality } from "meowtail/web";

const commands: readonly CommandItem[] = [
  { id: "open", label: "Open project", group: "Workspace", icon: "folder" },
];

export function mountDesktop(root: HTMLElement): () => void {
  const doc = root.ownerDocument;
  const theme = defineMeowtailTheme();
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const web = createWebRenderer(runtime);
  const stopStyles = mountStyles(doc, theme.cssText);
  const stopTheme = applyTheme(root, theme);
  const stopFocus = installFocusModality(doc);

  const query = signal("");
  const commandOpen = signal(false);
  const drawerOpen = signal(false);

  try {
    const view = web.render(
      <SidebarProvider>
        <WindowTitleBar>
          <WindowTitleBarLeading>
            <SidebarTrigger />
          </WindowTitleBarLeading>
          <WindowTitleBarTitle>Workspace</WindowTitleBarTitle>
          <WindowTitleBarTrailing>
            <Command
              open={commandOpen}
              onOpenChange={(next) => {
                commandOpen.value = next;
              }}
              items={commands}
              onRun={() => {
                commandOpen.value = false;
              }}
            >
              <CommandOpener
                render={(bindings) => <CommandTrigger {...bindings}>Search</CommandTrigger>}
              />
              <CommandContent />
            </Command>
          </WindowTitleBarTrailing>
        </WindowTitleBar>
        <Sidebar aria-label="Workspace navigation">
          <SidebarHeader>
            <Badge>Alpha</Badge>
          </SidebarHeader>
          <SidebarSearch>
            <SearchInput
              value={query}
              onValueChange={(next) => {
                query.value = next;
              }}
            />
          </SidebarSearch>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Projects</SidebarGroupLabel>
              <Collapsible>
                <CollapsibleSummary>Pinned</CollapsibleSummary>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton current>
                      <SidebarMenuIcon>
                        <Icon name="folder" />
                      </SidebarMenuIcon>
                      <SidebarMenuLabel>Meowland</SidebarMenuLabel>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </Collapsible>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <Menu>
              <MenuTrigger
                render={(bindings) => (
                  <Button variant="quiet" {...bindings}>
                    <Avatar name="Alex" />
                  </Button>
                )}
              />
              <MenuContent>
                <MenuItem onAction={() => {}}>
                  <MenuIcon>
                    <Icon name="settings" />
                  </MenuIcon>
                  <MenuLabel>Settings</MenuLabel>
                </MenuItem>
                <MenuSeparator />
              </MenuContent>
            </Menu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <PageFrame variant="page" scrollOwner="layout">
            <PageFrameHeader>
              <AppBar>
                <AppBarIdentity>
                  <AppBarTitle>Home</AppBarTitle>
                  <AppBarStatus>Synced</AppBarStatus>
                </AppBarIdentity>
                <AppBarActions>
                  <Drawer
                    open={drawerOpen}
                    onOpenChange={(next) => {
                      drawerOpen.value = next;
                    }}
                  >
                    <DrawerTrigger
                      render={(bindings) => <Button {...bindings}>Inspector</Button>}
                    />
                    <DrawerContent aria-label="Inspector">
                      <DrawerTitle>Details</DrawerTitle>
                      <DrawerDescription>Inspector panel.</DrawerDescription>
                      <DrawerClose>Close</DrawerClose>
                    </DrawerContent>
                  </Drawer>
                </AppBarActions>
              </AppBar>
            </PageFrameHeader>
            <PageFrameNotice>Connected to local workspace.</PageFrameNotice>
            <PageFrameFooter>Ready</PageFrameFooter>
          </PageFrame>
        </SidebarInset>
        <ToastRegion />
      </SidebarProvider>,
      root,
    );

    return () => {
      view.unmount();
      stopFocus();
      stopTheme();
      stopStyles();
    };
  } catch (error) {
    stopFocus();
    stopTheme();
    stopStyles();
    throw error;
  }
}
