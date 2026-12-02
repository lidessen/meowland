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
  Icon,
  NavItem,
  NavItemIcon,
  NavItemLabel,
  NavItemBadge,
  Stack,
  StatusDot,
  PageFrameHeader,
} from "meowtail";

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

              <NavItem
                onClick={() => {
                  open.value = false;
                }}
                current
              >
                <NavItemLabel>{"Current workspace"}</NavItemLabel>
              </NavItem>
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
                <NavItem
                  onClick={() => {
                    open.value = false;
                  }}
                  current
                >
                  <NavItemIcon>{<Icon name="message-square" />}</NavItemIcon>
                  <NavItemLabel>{"Chat"}</NavItemLabel>
                </NavItem>
                <NavItem
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <NavItemIcon>{<Icon name="file-text" />}</NavItemIcon>
                  <NavItemLabel>{"Memory and knowledge"}</NavItemLabel>
                </NavItem>
                <NavItem
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <NavItemIcon>{<Icon name="network" />}</NavItemIcon>
                  <NavItemLabel>{"Services"}</NavItemLabel>
                </NavItem>
                <NavItem
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <NavItemIcon>{<Icon name="message-square" />}</NavItemIcon>
                  <NavItemLabel>{"Messaging"}</NavItemLabel>
                </NavItem>
                <NavItem
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <NavItemIcon>{<Icon name="list-checks" />}</NavItemIcon>
                  <NavItemLabel>{"Reminders"}</NavItemLabel>
                  <NavItemBadge>
                    {
                      <Badge size="small" tone="warning">
                        1
                      </Badge>
                    }
                  </NavItemBadge>
                </NavItem>
                {Array.from({ length: 8 }, (_, i) => (
                  <NavItem
                    onClick={() => {
                      open.value = false;
                    }}
                  >
                    <NavItemIcon>{<Icon name="file-text" />}</NavItemIcon>
                    <NavItemLabel>{`Authorized sample extension ${i + 1}`}</NavItemLabel>
                  </NavItem>
                ))}
                <span>
                  <StatusDot status="success" /> Runtime connected
                </span>
                <NavItem
                  onClick={() => {
                    open.value = false;
                  }}
                >
                  <NavItemIcon>{<Icon name="settings" />}</NavItemIcon>
                  <NavItemLabel>{"Settings"}</NavItemLabel>
                </NavItem>
              </Stack>
            </PageFrame>
          </DrawerContent>
        </Drawer>
      </Stack>
    );
  },
});
