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
  Icon,
  IconButton,
  NavItem,
  Stack,
  StatusDot,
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
            <PageFrame
              variant="workspace"
              scrollOwner="layout"
              header={<DialogHeader title="Navigation" />}
            >
              <NavItem
                label="Current workspace"
                active
                onClick={() => {
                  open.value = false;
                }}
              />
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
            <PageFrame
              variant="workspace"
              scrollOwner="layout"
              header={
                <DialogHeader
                  title="Meowland"
                  actions={
                    <DrawerClose
                      render={(bindings) => (
                        <IconButton {...bindings} label="Close navigation">
                          <Icon name="x" />
                        </IconButton>
                      )}
                    />
                  }
                />
              }
            >
              <Stack gap="group">
                <NavItem
                  label="Chat"
                  icon={<Icon name="message-square" />}
                  active
                  onClick={() => {
                    open.value = false;
                  }}
                />
                <NavItem
                  label="Memory and knowledge"
                  icon={<Icon name="file-text" />}
                  onClick={() => {
                    open.value = false;
                  }}
                />
                <NavItem
                  label="Services"
                  icon={<Icon name="network" />}
                  onClick={() => {
                    open.value = false;
                  }}
                />
                <NavItem
                  label="Messaging"
                  icon={<Icon name="message-square" />}
                  onClick={() => {
                    open.value = false;
                  }}
                />
                <NavItem
                  label="Reminders"
                  icon={<Icon name="list-checks" />}
                  badge={
                    <Badge size="small" tone="warning">
                      1
                    </Badge>
                  }
                  onClick={() => {
                    open.value = false;
                  }}
                />
                {Array.from({ length: 8 }, (_, i) => (
                  <NavItem
                    label={`Authorized sample extension ${i + 1}`}
                    icon={<Icon name="file-text" />}
                    onClick={() => {
                      open.value = false;
                    }}
                  />
                ))}
                <span>
                  <StatusDot status="success" /> Runtime connected
                </span>
                <NavItem
                  label="Settings"
                  icon={<Icon name="settings" />}
                  onClick={() => {
                    open.value = false;
                  }}
                />
              </Stack>
            </PageFrame>
          </DrawerContent>
        </Drawer>
      </Stack>
    );
  },
});
