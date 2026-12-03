import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarProvider,
  SidebarTrigger,
  createSidebarProviderController,
} from "meowtail";

function Navigation() {
  return (
    <SidebarContent aria-label="Destinations">
      <SidebarGroup>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton>
              <SidebarMenuLabel>Inbox</SidebarMenuLabel>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton disabled>
              <SidebarMenuLabel>Archive</SidebarMenuLabel>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>
  );
}

/** One provider with a log of every reported change and buttons for the controller. */
export const SidebarProviderV2 = defineStory({
  id: "sidebar-provider-v2",
  title: "Sidebar provider contracts",
  component: "SidebarProvider",
  render() {
    const log = signal("");
    const refuse = signal(false);
    const controller = createSidebarProviderController();
    return (
      <div style={{ height: "320px" }}>
        <SidebarProvider
          controller={controller}
          onOpenChange={(open, details) => {
            log.value += `${open}:${details.reason}:${details.source};`;
            if (refuse.value) details.cancel();
          }}
        >
          <Sidebar aria-label="Workspace">
            <SidebarHeader>
              <input aria-label="Filter destinations" />
            </SidebarHeader>
            <Navigation />
          </Sidebar>
          <SidebarInset>
            <SidebarTrigger shortcut="mod+b" />
            <button id="outside">Outside</button>
            <Button id="controller-open" onClick={() => controller.open()}>
              Controller open
            </Button>
            <Button id="controller-close" onClick={() => controller.close()}>
              Controller close
            </Button>
            <Button id="controller-toggle" onClick={() => controller.toggle()}>
              Controller toggle
            </Button>
            <Button
              id="refuse"
              onClick={() => {
                refuse.value = true;
              }}
            >
              Refuse changes
            </Button>
            <Dialog>
              <DialogTrigger render={(props) => <Button {...props}>Open dialog</Button>} />
              <DialogContent keepMounted aria-label="Layer">
                <p>A layer above the shell.</p>
              </DialogContent>
            </Dialog>
            <output id="log">{log}</output>
          </SidebarInset>
        </SidebarProvider>
      </div>
    );
  },
});

/** Two providers on one page, each with a trigger that shares one shortcut chord. */
export const SidebarProviderPair = defineStory({
  id: "sidebar-provider-pair",
  title: "Sidebar provider pair",
  component: "SidebarProvider",
  render() {
    const log = signal("");
    return (
      <div>
        {["first", "second"].map((name) => (
          <div style={{ height: "160px" }}>
            <SidebarProvider
              onOpenChange={(open) => {
                log.value += `${name}:${open};`;
              }}
            >
              <Sidebar aria-label={`${name} sidebar`}>
                <SidebarHeader>{name}</SidebarHeader>
              </Sidebar>
              <SidebarInset>
                <SidebarTrigger aria-label={`Toggle ${name}`} shortcut="mod+b" />
              </SidebarInset>
            </SidebarProvider>
          </div>
        ))}
        <output id="log">{log}</output>
      </div>
    );
  },
});
