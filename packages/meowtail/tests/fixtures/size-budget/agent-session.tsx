import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { applyTheme, mountStyles } from "meowcss/web";
import { Button } from "meowtail";
import { Icon } from "meowtail/icons";
import { createMeowtail } from "meowtail/registry";
import {
  AssistantView,
  ChatFrame,
  ChatHeader,
  ChatHeaderActions,
  ChatHeaderControls,
  ChatHeaderStatus,
  ChatStatus,
  createAssistantViewController,
  type AssistantDraft,
  type AssistantMessage,
} from "meowtail/chat";
import { chatStyles, defineMeowtailTheme } from "meowtail/theme";
import { installFocusModality } from "meowtail/web";

const initialMessages: readonly AssistantMessage[] = [
  {
    id: "m1",
    role: "assistant",
    author: "Assistant",
    parts: [{ id: "p1", kind: "text", text: "Ready to inspect the build." }],
  },
];

export function mountAgentSession(root: HTMLElement): () => void {
  const doc = root.ownerDocument;
  const theme = defineMeowtailTheme({ families: [chatStyles] });
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const web = createWebRenderer(runtime);
  const stopStyles = mountStyles(doc, theme.cssText);
  const stopTheme = applyTheme(root, theme);
  const stopFocus = installFocusModality(doc);

  const controller = createAssistantViewController();
  const messages = signal<readonly AssistantMessage[]>(initialMessages);
  const draft = signal<AssistantDraft>({ text: "", attachments: [] });

  try {
    const view = web.render(
      <ChatFrame>
        <ChatHeader title="Build assistant" description="Inspects local workspace checks.">
          <ChatHeaderControls>
            <ChatHeaderStatus>
              <ChatStatus presence="idle">Idle</ChatStatus>
            </ChatHeaderStatus>
            <ChatHeaderActions>
              <Button variant="quiet" aria-label="Toggle sidebar">
                <Icon name="panel-left" />
              </Button>
              <Button
                onClick={() => {
                  controller.focus();
                }}
              >
                New
              </Button>
            </ChatHeaderActions>
          </ChatHeaderControls>
        </ChatHeader>
        <AssistantView
          controller={controller}
          messages={messages}
          draft={draft}
          onDraftChange={(next) => {
            draft.value = next;
          }}
          onSubmit={(submitted) => {
            messages.value = [
              ...messages.value,
              {
                id: `m${messages.value.length + 1}`,
                role: "user",
                author: "You",
                parts: [{ id: "text", kind: "text", text: submitted.text }],
              },
            ];
            return { accepted: true };
          }}
        />
      </ChatFrame>,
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
