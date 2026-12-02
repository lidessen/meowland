import { h, type Child, type ComponentRenderContext } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import {
  Alert,
  AlertActions,
  AlertDescription,
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarStatus,
  AppBarTitle,
  Avatar,
  Badge,
  Button,
  ChatStatus,
  Collapsible,
  CollapsibleSummary,
  ComposerPanel,
  Conversation,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  Icon,
  Inline,
  Menu,
  MenuContent,
  MenuIcon,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  Message,
  MessageList,
  MessageListDate,
  PageFrame,
  PageFrameFooter,
  PageFrameHeader,
  PageFrameNotice,
  PromptInputSubmitContent,
  SearchInput,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarSearch,
  Text,
} from "meowtail";

/* Scenario data. A real app supplies its own groups, user and messages. */
const groups = [
  {
    id: "workspace",
    label: "Workspace",
    items: [
      { id: "inbox", label: "Inbox", icon: "message-square", badge: "3" },
      { id: "drafts", label: "Drafts", icon: "file-text" },
      { id: "archive", label: "Archive", icon: "box" },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      { id: "desk", label: "Desk setup", icon: "folder" },
      { id: "reading", label: "Reading list", icon: "notebook-tabs" },
      { id: "travel", label: "Travel plans", icon: "map" },
    ],
  },
] as const;

const user = { name: "Maya Ortiz", email: "maya@northwind.example" };

function AppSidebar(props: { activeId: string }) {
  return (
    <Sidebar aria-label="Workspace">
      <SidebarHeader>
        <Inline gap="group" align="center">
          <Icon name="box" size={18} />
          <Text variant="label">Northwind</Text>
        </Inline>
      </SidebarHeader>
      <SidebarSearch>
        <SearchInput aria-label="Search conversations" placeholder="Search conversations" />
      </SidebarSearch>
      <SidebarContent aria-label="Conversations">
        {groups.map((group) => (
          <SidebarGroup id={group.id}>
            <Collapsible open>
              <CollapsibleSummary>{group.label}</CollapsibleSummary>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      current={item.id === props.activeId}
                      render={(bindings) => <a {...bindings} href={`#${item.id}`} />}
                    >
                      <SidebarMenuIcon>
                        <Icon name={item.icon} />
                      </SidebarMenuIcon>
                      <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
                      {"badge" in item ? (
                        <SidebarMenuBadge>
                          <Badge tone="accent">{item.badge}</Badge>
                        </SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </Collapsible>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <Menu id="sidebar-02-user">
          <MenuTrigger
            render={(bindings) => (
              <Button variant="quiet" {...bindings} aria-label={`Account menu for ${user.name}`}>
                <Avatar name={user.name} />
                <span>{user.name}</span>
                <Icon name="chevron-up" />
              </Button>
            )}
          />
          <MenuContent>
            <MenuItem>
              <MenuIcon>
                <Icon name="user-round" />
              </MenuIcon>
              <MenuLabel>Profile</MenuLabel>
            </MenuItem>
            <MenuItem>
              <MenuIcon>
                <Icon name="settings" />
              </MenuIcon>
              <MenuLabel>Settings</MenuLabel>
            </MenuItem>
            <MenuSeparator />
            <MenuItem>
              <MenuLabel>Sign out</MenuLabel>
            </MenuItem>
          </MenuContent>
        </Menu>
      </SidebarFooter>
    </Sidebar>
  );
}

function Page(props: { navigation: Child }) {
  return (
    <PageFrame variant="workspace">
      <PageFrameHeader>
        <AppBar>
          <AppBarIdentity>
            <AppBarTitle>Desk setup</AppBarTitle>
            <AppBarStatus>
              <ChatStatus presence="waiting">Offline · Draft saved</ChatStatus>
            </AppBarStatus>
          </AppBarIdentity>
          <AppBarActions>
            {[
              <Button variant="quiet" size="small">
                Reconnect
              </Button>,
              props.navigation,
            ]}
          </AppBarActions>
        </AppBar>
      </PageFrameHeader>
      <PageFrameNotice>
        <Alert layout="bar" tone="warning">
          <AlertDescription>Last submission unverified; draft kept.</AlertDescription>
          <AlertActions>
            <Button variant="quiet" size="small">
              View receipt
            </Button>
          </AlertActions>
        </Alert>
      </PageFrameNotice>
      <PageFrameFooter>
        <ComposerPanel
          labels={{ input: "Message", submit: "Send message" }}
          placeholder="Type a message"
        >
          <PromptInputSubmitContent>
            <Icon name="arrow-up" />
          </PromptInputSubmitContent>
          <Button variant="quiet" size="icon" aria-label="Add">
            <Icon name="plus" />
          </Button>
        </ComposerPanel>
      </PageFrameFooter>
      <Conversation labels={{ viewport: "Conversation" }}>
        <MessageList aria-label="Messages">
          <MessageListDate>Today 20:40</MessageListDate>
          <Message role="assistant" author="Assistant" timestamp="20:40">
            <p>
              You do not have to clear the desk completely. Keep a small “in progress” area so
              things have a fixed home without having to dig them out every time.
            </p>
            <p>
              Leave a book-sized area on the other side of your dominant hand for the two or three
              books you are reading; keep the cable you are using in place and tuck the extra length
              behind the desk.
            </p>
          </Message>
          <Message role="user" author="You" timestamp="20:41">
            <p>
              A few more conditions: the desk is by the window and gets afternoon sun; I want my
              usual pen, headphones and two current books within reach.
            </p>
          </Message>
          <Message role="assistant" author="Assistant" timestamp="20:42">
            <p>
              That works. Keep the window side for the pen, headphones and those two books; split
              cables into “in use / spare / archive” in three places.
            </p>
          </Message>
        </MessageList>
      </Conversation>
    </PageFrame>
  );
}

/**
 * An app shell: a sidebar with collapsible groups, a search field and an account menu, beside a
 * conversation page. On a narrow screen the sidebar moves into a drawer behind a menu button.
 */
export function SidebarWithSearch(_props: unknown, context: ComponentRenderContext) {
  const compact = signal(false);
  const open = signal(false);
  const query =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(max-width: 720px)")
      : undefined;
  if (query) {
    const sync = () => {
      compact.value = query.matches;
      if (!query.matches) open.value = false;
    };
    sync();
    query.addEventListener("change", sync);
    context.onCleanup(() => query.removeEventListener("change", sync));
  }
  const menu = (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        open.value = next;
      }}
    >
      <DrawerTrigger
        render={(bindings) => (
          <Button
            {...bindings}
            variant="quiet"
            size="icon"
            aria-label="Open navigation"
            hidden={mapSignal(compact, (value) => !value)}
          >
            <Icon name="menu" />
          </Button>
        )}
      />
      <DrawerContent aria-label="Navigation">
        <AppSidebar activeId="desk" />
      </DrawerContent>
    </Drawer>
  );
  return (
    <div style={{ display: "flex", height: "100%", minHeight: 0 }}>
      <div
        style={{
          display: mapSignal(compact, (value) => (value ? "none" : "block")),
          flex: "0 0 248px",
          minWidth: 0,
        }}
      >
        <AppSidebar activeId="desk" />
      </div>
      <div style={{ flex: "1 1 0", minWidth: 0, minHeight: 0 }}>
        <Page navigation={menu} />
      </div>
    </div>
  );
}
