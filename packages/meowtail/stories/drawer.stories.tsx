import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Badge,
  Button,
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerClose,
  PageFrame,
  DialogHeader,
  DialogHeaderTitle,
  DialogHeaderIdentity,
  DialogHeaderActions,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuLabel,
  SidebarMenuBadge,
  Stack,
  StatusDot,
  PageFrameHeader,
} from "meowtail";
import { Icon } from "meowtail/icons";

export const InitiallyOpenDrawerStory = defineStory({
  id: "drawer-initially-open",
  title: "Drawer · Initially open",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Drawer",
  variant: "Controlled initial state",
  description: "An initially open drawer enters the native modal layer after mounting.",
  covers: ["Initial open state", "Escape", "controlled reopen"],
  render() {
    const open = signal(true);
    return (
      <Stack align="start">
        <Drawer
          open={open}
          onOpenChange={(next) => {
            open.value = next;
          }}
        >
          <DrawerTrigger render={(bindings) => <Button {...bindings}>Reopen drawer</Button>} />
          <DrawerContent aria-label="Initially open navigation">
            <PageFrame variant="workspace" scrollOwner="layout">
              <PageFrameHeader>
                <DialogHeader>
                  <DialogHeaderIdentity>
                    <DialogHeaderTitle>{"Navigation"}</DialogHeaderTitle>
                  </DialogHeaderIdentity>
                </DialogHeader>
              </PageFrameHeader>

              <SidebarMenuButton
                onClick={() => {
                  open.value = false;
                }}
                current
              >
                <SidebarMenuLabel>{"Current workspace"}</SidebarMenuLabel>
              </SidebarMenuButton>
            </PageFrame>
          </DrawerContent>
        </Drawer>
      </Stack>
    );
  },
});

export const DrawerStory = defineStory({
  id: "drawer",
  title: "Drawer · Narrow-screen navigation",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Drawer",
  variant: "Fixed header and independent reading",
  description:
    "The title and close button share a fixed region; the body scrolls independently. After choosing a destination, pressing Escape, or closing via the scrim, focus returns to the trigger button.",
  covers: ["Drawer header", "body scroll", "Escape", "scrim click", "focus return"],
  render() {
    const open = signal(false);
    return (
      <Stack align="start">
        <Drawer
          open={open}
          onOpenChange={(next) => {
            open.value = next;
          }}
        >
          <DrawerTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                <Icon name="menu" />
                Open navigation drawer
              </Button>
            )}
          />
          <DrawerContent aria-label="Main navigation">
            <PageFrame variant="workspace" scrollOwner="layout">
              <PageFrameHeader>
                <DialogHeader>
                  <DialogHeaderIdentity>
                    <DialogHeaderTitle>{"Meowland"}</DialogHeaderTitle>
                  </DialogHeaderIdentity>
                  <DialogHeaderActions>
                    {
                      <DrawerClose
                        render={(bindings) => (
                          <Button
                            variant="quiet"
                            size="icon"
                            {...bindings}
                            aria-label="Close navigation"
                          >
                            <Icon name="x" />
                          </Button>
                        )}
                      />
                    }
                  </DialogHeaderActions>
                </DialogHeader>
              </PageFrameHeader>

              <Stack gap="group">
                <SidebarMenuButton
                  onClick={() => {
                    open.value = false;
                  }}
                  current
                >
                  <SidebarMenuIcon>{<Icon name="message-square" />}</SidebarMenuIcon>
                  <SidebarMenuLabel>{"Chat"}</SidebarMenuLabel>
                </SidebarMenuButton>
                <SidebarMenuButton
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <SidebarMenuIcon>{<Icon name="file-text" />}</SidebarMenuIcon>
                  <SidebarMenuLabel>{"Memory and knowledge"}</SidebarMenuLabel>
                </SidebarMenuButton>
                <SidebarMenuButton
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <SidebarMenuIcon>{<Icon name="network" />}</SidebarMenuIcon>
                  <SidebarMenuLabel>{"Services"}</SidebarMenuLabel>
                </SidebarMenuButton>
                <SidebarMenuButton
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <SidebarMenuIcon>{<Icon name="message-square" />}</SidebarMenuIcon>
                  <SidebarMenuLabel>{"Messaging"}</SidebarMenuLabel>
                </SidebarMenuButton>
                <SidebarMenuButton
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <SidebarMenuIcon>{<Icon name="list-checks" />}</SidebarMenuIcon>
                  <SidebarMenuLabel>{"Reminders"}</SidebarMenuLabel>
                  <SidebarMenuBadge>
                    {
                      <Badge size="small" tone="warning">
                        1
                      </Badge>
                    }
                  </SidebarMenuBadge>
                </SidebarMenuButton>
                {Array.from({ length: 8 }, (_, i) => (
                  <SidebarMenuButton
                    onClick={() => {
                      open.value = false;
                    }}
                  >
                    <SidebarMenuIcon>{<Icon name="file-text" />}</SidebarMenuIcon>
                    <SidebarMenuLabel>{`Authorized sample extension ${i + 1}`}</SidebarMenuLabel>
                  </SidebarMenuButton>
                ))}
                <span>
                  <StatusDot status="success" /> Runtime connected
                </span>
                <SidebarMenuButton
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <SidebarMenuIcon>{<Icon name="settings" />}</SidebarMenuIcon>
                  <SidebarMenuLabel>{"Settings"}</SidebarMenuLabel>
                </SidebarMenuButton>
              </Stack>
            </PageFrame>
          </DrawerContent>
        </Drawer>
      </Stack>
    );
  },
});
