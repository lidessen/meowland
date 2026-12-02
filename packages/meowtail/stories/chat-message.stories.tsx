// oxlint-disable-next-line no-unused-vars -- Fragment is the JSX fragment factory.
import { h, Fragment, signal, type Child } from "meowjsx/runtime";
import { defineStory } from "meowbook";
import {
  Button,
  ChatAttachments,
  ChatBubble,
  ChatFrame,
  ChatMessage,
  ChatMessageActionGroup,
  ChatMessageActions,
  ChatMessageList,
  ChatMessageListContent,
  ChatMessageListItem,
  ChatProcess,
  ChatSources,
  ChatToolCall,
  Stack,
  AssistantMark,
  ChatMessageFooter,
  ChatMessageHeader,
  ChatToolCallDetail,
  ChatMessageAvatar,
} from "meowtail";
import { Measure, Note } from "./specimen";

const reference = {
  title: "AbortController",
  url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortController",
  description: "Browser interface for canceling async requests.",
};

export const ChatToolSequenceStory = defineStory({
  id: "chat-tool-sequence",
  title: "Chat Tool Call · Tool call sequence",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatToolCall",
  description:
    "Each tool call is one row: the action, its target and its state. Results expand on demand, and every reported state is labeled.",
  render: () => (
    <Measure>
      <ChatFrame>
        <ChatMessageList aria-label="Tool call sequence">
          <ChatMessage role="user" author="You" surface="none">
            <ChatBubble>
              Check whether an old response still writes to the list after a request is canceled.
            </ChatBubble>
          </ChatMessage>
          <ChatMessage role="assistant" author="Assistant" surface="none">
            <ChatBubble>
              <p>I'll first look at where requests and results are submitted.</p>
            </ChatBubble>
            <ChatProcess summary="Read, search · 3 calls" icon="search">
              <ChatToolCall
                tool="Read"
                summary="src/search/request.ts"
                status="success"
                icon="file-text"
                collapsible
              >
                <pre>
                  <code>const request = await fetch(url, options);</code>
                </pre>
              </ChatToolCall>
              <ChatToolCall
                tool="Search"
                summary="currentRequest · src/search"
                status="success"
                icon="search"
                collapsible
              >
                <p>Found 2 request identity checks.</p>
              </ChatToolCall>
              <ChatToolCall
                tool="Read"
                summary="src/search/results.ts"
                status="success"
                icon="file-text"
                collapsible
              >
                <p>The request identity is not checked before submitting results.</p>
              </ChatToolCall>
            </ChatProcess>
            <ChatBubble>
              <p>
                The result write path is missing an identity check; the verification states follow.
              </p>
            </ChatBubble>
            <ChatProcess summary="Run verification · 4 items" open>
              <ChatToolCall
                icon="terminal"
                tool="Run"
                summary="bun test search/request.test.ts"
                status="running"
                collapsible
              >
                <p>Waiting for process output.</p>
              </ChatToolCall>
              <ChatToolCall
                icon="file-text"
                tool="Read"
                summary="Restricted workspace configuration"
                status="waiting"
                collapsible
              >
                <p>Waiting for permission confirmation.</p>
              </ChatToolCall>
              <ChatToolCall
                icon="terminal"
                tool="Run"
                summary="Remote connection check"
                status="error"
                collapsible
              >
                <p>The connection failed; nothing on the remote was changed.</p>
              </ChatToolCall>
              <ChatToolCall
                icon="terminal"
                tool="Run"
                summary="Previous interrupted verification"
                status="unknown"
                collapsible
              >
                <p>There is no final receipt, so the execution result cannot be confirmed.</p>
              </ChatToolCall>
            </ChatProcess>
          </ChatMessage>
        </ChatMessageList>
      </ChatFrame>
    </Measure>
  ),
});

export const ChatToolCallActionStory = defineStory({
  id: "chat-tool-call-action",
  title: "Chat Tool Call · Actions and expansion",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatToolCall",
  variant: "Host actions",
  description:
    "A row either expands its own result or hands an action, such as retry, to the host. Both are one focusable control with the same row geometry.",
  covers: ["onActivate", "button header", "collapsible body", "row geometry"],
  render: () => {
    const feedback = signal("Not activated yet");
    return (
      <Measure>
        <Stack>
          <ChatFrame>
            <ChatMessageList aria-label="The two interactions of a tool row">
              <ChatToolCall
                tool="Run command"
                summary="bun test search/request.test.ts"
                icon="terminal"
                onActivate={() => {
                  feedback.value = "Activated: the host opens the record for this command.";
                }}
                data-tool-action="demo"
              ></ChatToolCall>
              <ChatToolCall
                tool="Read"
                summary="src/search/request.ts"
                icon="file-text"
                collapsible
              >
                <p>The expanded row leaves the result in place.</p>
              </ChatToolCall>
              <ChatToolCall
                tool="Run"
                summary="Remote connection check"
                icon="terminal"
                status="error"
              ></ChatToolCall>
            </ChatMessageList>
          </ChatFrame>
          <Note role="status" data-tool-action-result>
            {feedback}
          </Note>
        </Stack>
      </Measure>
    );
  },
});

export const ChatMessageCompositionStory = defineStory({
  id: "chat-message-composition",
  title: "Chat Message · Text, files and evidence",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatMessage",
  variant: "Composition and surface",
  description:
    "A message keeps its author, arrangement and actions while bubbles carry the text. Attachments, process and sources sit beside the bubbles in the same message.",
  covers: [
    "ChatMessage header/footer/surface",
    "ChatBubble auto/plain/filled",
    "ChatMessageActions",
    "mixed content",
  ],
  render: () => (
    <Measure>
      <Stack>
        <ChatFrame>
          <ChatMessageList aria-label="Message composition example">
            <ChatMessage role="user" author="You" timestamp="14:20" surface="none">
              <ChatMessageFooter>
                <span>Delivered</span>
              </ChatMessageFooter>

              <ChatAttachments
                items={[
                  {
                    id: "log",
                    name: "search-request.log",
                    url: "data:text/plain,Search%20request%20example",
                    mediaType: "text/plain",
                    sizeBytes: 22,
                  },
                ]}
              />
              <ChatBubble>
                <p>
                  This is the log from continuous searches. Help me understand why an old result
                  overwrote a new one; give me a suggestion first.
                </p>
              </ChatBubble>
            </ChatMessage>
            <ChatMessage role="assistant" author="Assistant" surface="none">
              <ChatMessageHeader>
                <>
                  <strong>Assistant</strong>
                  <span>Investigation record · Static example</span>
                </>
              </ChatMessageHeader>
              <ChatMessageFooter>
                <span>No real request ran; the suggestion waits for your confirmation.</span>
              </ChatMessageFooter>

              <ChatBubble>
                <p>
                  <strong>
                    The old request returned later, and the write did not confirm that it was still
                    the current request.
                  </strong>
                  Keep the interface and check the request identity before submitting results.
                </p>
              </ChatBubble>
              <ChatProcess summary="View investigation evidence · 2 items">
                <ChatToolCall icon="file-text" tool="Read request log" status="success" collapsible>
                  <ChatToolCallDetail>
                    In this example the second request finished first.
                  </ChatToolCallDetail>

                  <p>
                    14:20:01 searched for “components”; 14:20:02 searched for “component library”.
                  </p>
                </ChatToolCall>
                <ChatToolCall
                  icon="file-text"
                  tool="Check the result write path"
                  status="success"
                  collapsible
                >
                  <ChatToolCallDetail>
                    The callback replaces the list directly, without an identity check.
                  </ChatToolCallDetail>

                  <p>Fix location: the result submission callback.</p>
                </ChatToolCall>
              </ChatProcess>
              <ChatBubble variant="plain">
                <p>
                  Canceling the old request can reduce work, but a final check before writing is
                  still needed:
                </p>
                <pre tabIndex={0} aria-label="Suggested code">
                  <code>{`if (currentRequest === request) {
  renderResults(results);
}`}</code>
                </pre>
              </ChatBubble>
              <ChatSources items={[reference]} />
              <ChatMessageActionGroup>
                <ChatMessageActions>
                  <Button
                    variant="outline"
                    size="small"
                    data-message-choice="Kept the fix suggestion"
                  >
                    Keep suggestion
                  </Button>
                  <Button
                    variant="quiet"
                    size="small"
                    data-message-choice="Marked for further checking"
                  >
                    Keep checking
                  </Button>
                </ChatMessageActions>
              </ChatMessageActionGroup>
            </ChatMessage>
            <ChatMessage role="user" author="You" status="error" surface="none">
              <ChatMessageFooter>
                <span>Send failed; the draft is still local.</span>
              </ChatMessageFooter>

              <ChatBubble variant="filled">
                <p>Apply this fix, and add a test for out-of-order responses while you're at it.</p>
              </ChatBubble>
              <ChatMessageActionGroup>
                <ChatMessageActions>
                  <Button
                    variant="quiet"
                    size="small"
                    data-message-choice="Kept the retry content (local example)"
                  >
                    Retry send
                  </Button>
                </ChatMessageActions>
              </ChatMessageActionGroup>
            </ChatMessage>
          </ChatMessageList>
        </ChatFrame>
        <Note role="status" data-message-result>
          Actions only report back to the local example.
        </Note>
      </Stack>
    </Measure>
  ),
  setup({ root, onCleanup }) {
    const click = (event: Event) => {
      const button = (event.target as Element).closest<HTMLElement>("[data-message-choice]");
      if (button)
        root.querySelector("[data-message-result]")!.textContent = button.dataset.messageChoice!;
    };
    root.addEventListener("click", click);
    onCleanup(() => root.removeEventListener("click", click));
  },
});

export const ChatProcessDetailStory = defineStory({
  id: "chat-process-detail",
  title: "Chat Process · Summary and execution detail",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatProcess",
  variant: "Collapse and expand",
  description:
    "A summary row for work that happened between messages. It keeps its place in the conversation, and its details open on demand.",
  render: () => (
    <Measure>
      <Stack>
        <ChatProcess summary="Check request order · Completed">
          <p>Queries are sent in input order, but responses return in network completion order.</p>
          <p>Submit only the current request's results to avoid overwrites from old responses.</p>
        </ChatProcess>
        <ChatProcess summary="Waiting for verification · 1 item" open>
          <ChatToolCall
            icon="search"
            tool="Verify quick successive input and list recovery after clearing the search term"
            status="waiting"
          >
            <ChatToolCallDetail>Requires a connection to the real service.</ChatToolCallDetail>
          </ChatToolCall>
        </ChatProcess>
      </Stack>
    </Measure>
  ),
});

export const ChatSourcesDetailStory = defineStory({
  id: "chat-sources-detail",
  title: "Chat Sources · Titles and descriptions",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatSources",
  variant: "Expanded sources",
  description:
    "Sources are layered away from the answer; the title locates the source and the description helps judge why to open it.",
  render: () => (
    <Measure>
      <Stack>
        <p>
          When checking request cancellation and response handling, you can open the references
          below.
        </p>
        <ChatSources
          open
          items={[
            reference,
            {
              title: "Fetch API: Handling requests and responses",
              url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API",
              description: "The request lifecycle and the meaning of returned results.",
            },
          ]}
        />
      </Stack>
    </Measure>
  ),
});

const rows = (wrap: boolean): Child[] => {
  const shape = (item: Child): Child =>
    wrap ? <div style={{ display: "contents" }}>{item}</div> : item;
  return [
    shape(
      <ChatMessageListItem>
        <ChatMessage role="user" author="You" surface="none">
          <ChatBubble>Consecutive replies don't need that much space.</ChatBubble>
        </ChatMessage>
      </ChatMessageListItem>,
    ),
    shape(
      <ChatMessageListItem>
        <ChatMessage role="assistant" author="Assistant" surface="none">
          <ChatMessageAvatar>
            <AssistantMark />
          </ChatMessageAvatar>

          <ChatBubble>
            <p>Consecutive messages stay compact.</p>
          </ChatBubble>
        </ChatMessage>
      </ChatMessageListItem>,
    ),
    shape(
      <ChatMessageListItem continuation>
        <ChatMessage role="assistant" author="Assistant" continuation surface="none">
          <ChatMessageAvatar>
            <AssistantMark />
          </ChatMessageAvatar>

          <ChatBubble>
            <p>The next part of the same answer is only a small step away.</p>
          </ChatBubble>
        </ChatMessage>
      </ChatMessageListItem>,
    ),
    shape(
      <ChatMessageListItem>
        <ChatMessage role="tool" author="worker" surface="none">
          <ChatBubble variant="plain">
            <p>A delegated row sits close to the work it reports.</p>
          </ChatBubble>
        </ChatMessage>
      </ChatMessageListItem>,
    ),
  ];
};

export const ChatMessageRowsStory = defineStory({
  id: "chat-message-rows",
  title: "Chat Message List · Turns and continued replies",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatMessageList",
  variant: "Two mounting shapes",
  description:
    "Spacing follows the conversation: a new question starts a new turn, a continued reply sits close to the one before, and a tool row sits close to the work it reports.",
  covers: [
    "ChatMessageListItem",
    "ChatMessageListContent",
    "continuation",
    "tool row pitch",
    "layout-neutral wrapper",
  ],
  render: () => (
    <Measure>
      <Stack>
        <ChatFrame>
          <ChatMessageList aria-label="Message list with direct children">
            <ChatMessageListContent>{rows(false)}</ChatMessageListContent>
          </ChatMessageList>
        </ChatFrame>
        <ChatFrame>
          <ChatMessageList aria-label="Message list mounted row by row">
            <ChatMessageListContent>{rows(true)}</ChatMessageListContent>
          </ChatMessageList>
        </ChatFrame>
      </Stack>
    </Measure>
  ),
});
