import { h, keyed, type ComponentRenderContext } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarTitle,
  Button,
  ComposerPanel,
  Conversation,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  Icon,
  Message,
  MessageList,
  PageFrame,
  PageFrameFooter,
  PageFrameHeader,
  PromptInputSubmitContent,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuLabel,
  Text,
} from "meowtail";

/* Scenario data. A real app loads the history and streams replies from its own model. */
const history = [
  {
    id: "today",
    label: "Today",
    items: [
      { id: "launch", label: "Launch email for the spring range" },
      { id: "pricing", label: "Explain our tiered pricing" },
    ],
  },
  {
    id: "week",
    label: "Previous 7 days",
    items: [
      { id: "returns", label: "Draft a returns policy" },
      { id: "faq", label: "Rewrite the shipping FAQ" },
      { id: "photos", label: "Caption ideas for product photos" },
    ],
  },
] as const;

interface Turn {
  id: number;
  role: "user" | "assistant";
  author: string;
  text: string;
}

const opening: readonly Turn[] = [
  {
    id: 1,
    role: "user",
    author: "You",
    text: "Can you help me write the launch email for the spring range? It goes out Thursday.",
  },
  {
    id: 2,
    role: "assistant",
    author: "Assistant",
    text: "Happily. Lead with the new colours and keep the first paragraph to two sentences. Who is the email for: existing customers or people on the waitlist?",
  },
];

function History(props: { activeId: string; onSelect?: () => void }) {
  return (
    <Sidebar aria-label="Conversation history">
      <SidebarHeader>
        <Button variant="outline" size="small" onClick={props.onSelect}>
          <Icon name="plus" size={14} />
          New chat
        </Button>
      </SidebarHeader>
      <SidebarContent aria-label="Conversations">
        {history.map((group) => (
          <SidebarGroup id={group.id}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    current={item.id === props.activeId}
                    render={(bindings) => <a {...bindings} href={`#${item.id}`} />}
                  >
                    <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

/**
 * A chat page: conversation history in a sidebar, the open conversation and a prompt input. On a
 * narrow screen the history moves into a drawer. The host owns the history and the model; this
 * block appends a canned reply so the composer can be tried.
 */
export function ChatWithHistory(_props: unknown, context: ComponentRenderContext) {
  const compact = signal(false);
  const open = signal(false);
  const draft = signal("");
  const turns = signal<readonly Turn[]>(opening);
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
  const send = (event: Event) => {
    event.preventDefault();
    const text = draft.value.trim();
    if (!text) return;
    const next = turns.value.length + 1;
    turns.value = [
      ...turns.value,
      { id: next, role: "user", author: "You", text },
      {
        id: next + 1,
        role: "assistant",
        author: "Assistant",
        text: "Thanks. I will draft a first version and keep the subject line under 50 characters.",
      },
    ];
    draft.value = "";
  };
  return (
    <div style={{ display: "flex", height: "100%", minHeight: 0 }}>
      <div
        style={{
          display: mapSignal(compact, (value) => (value ? "none" : "block")),
          flex: "0 0 248px",
          minWidth: 0,
        }}
      >
        <History activeId="launch" />
      </div>
      <div style={{ flex: "1 1 0", minWidth: 0, minHeight: 0 }}>
        <PageFrame variant="workspace">
          <PageFrameHeader>
            <AppBar>
              <AppBarIdentity>
                <AppBarTitle>Launch email for the spring range</AppBarTitle>
              </AppBarIdentity>
              <AppBarActions>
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
                        aria-label="Open conversation history"
                        hidden={mapSignal(compact, (value) => !value)}
                      >
                        <Icon name="history" />
                      </Button>
                    )}
                  />
                  <DrawerContent aria-label="Conversation history">
                    <History
                      activeId="launch"
                      onSelect={() => {
                        open.value = false;
                      }}
                    />
                  </DrawerContent>
                </Drawer>
              </AppBarActions>
            </AppBar>
          </PageFrameHeader>
          <PageFrameFooter>
            <ComposerPanel
              labels={{ input: "Message", submit: "Send message" }}
              placeholder="Ask anything"
              value={draft}
              onValueChange={(value) => {
                draft.value = value;
              }}
              submitOn="enter"
              onSubmit={send}
            >
              <PromptInputSubmitContent>
                <Icon name="arrow-up" />
              </PromptInputSubmitContent>
            </ComposerPanel>
          </PageFrameFooter>
          <Conversation labels={{ viewport: "Conversation" }}>
            <MessageList aria-label="Messages">
              {keyed(
                turns,
                (turn) => turn.id,
                (turn) => (
                  <Message role={turn.value.role} author={turn.value.author}>
                    <Text>{turn.value.text}</Text>
                  </Message>
                ),
              )}
            </MessageList>
          </Conversation>
        </PageFrame>
      </div>
    </div>
  );
}
