import { h, keyed } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarTitle,
  Button,
  ComposerPanel,
  Conversation,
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
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarProvider,
  SidebarTrigger,
  Text,
  createSidebarProviderController,
  type SidebarProviderController,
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

function History(props: { activeId: string; onNewChat?: () => void }) {
  return (
    <Sidebar aria-label="Conversation history">
      <SidebarHeader>
        <Button variant="outline" size="small" onClick={props.onNewChat}>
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
 * A chat page: conversation history in a sidebar, the open conversation and a prompt input. The
 * sidebar collapses behind a toggle, and when the shell is narrow the same history opens as a
 * drawer. The host owns the history and the model; this block appends a canned reply so the
 * composer can be tried.
 */
export function ChatWithHistory() {
  const draft = signal("");
  const turns = signal<readonly Turn[]>(opening);
  const shell: SidebarProviderController = createSidebarProviderController();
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
    <SidebarProvider controller={shell}>
      <History
        activeId="launch"
        onNewChat={() => {
          // A new chat leaves the drawer; the inline sidebar stays as it is.
          if (shell.isCompact()) shell.close();
        }}
      />
      <SidebarInset>
        <PageFrame variant="workspace">
          <PageFrameHeader>
            <AppBar>
              <AppBarIdentity>
                <AppBarTitle>Launch email for the spring range</AppBarTitle>
              </AppBarIdentity>
              <AppBarActions>
                <SidebarTrigger aria-label="Conversation history">
                  <Icon name="history" />
                </SidebarTrigger>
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
      </SidebarInset>
    </SidebarProvider>
  );
}
