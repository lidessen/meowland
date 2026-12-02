import { h, signal } from "meowjsx/runtime";
import { derived } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  createButtonController,
  ChatAttachments,
  ChatComposer,
  ChatFrame,
  ChatHeader,
  ChatHeaderActions,
  ChatHeaderControls,
  ChatHeaderStatus,
  ChatMessage,
  ChatMessageActionGroup,
  ChatMessageActions,
  ChatMessageList,
  ChatProcess,
  ChatSources,
  ChatStatus,
  ChatToolCall,
  Icon,
  IconButton,
  AssistantMark,
  ChatMessageAvatar,
  ChatComposerHint,
  ChatToolCallDetail,
} from "meowtail";
import { Note } from "./specimen";

export const MessagePartsStory = defineStory({
  id: "message-parts",
  title: "Chat Message · Avatar, long title, and actions",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatMessage",
  variant: "Avatar and actions",
  description:
    "Avatar, author, time, body and actions of one message. Long names and long content wrap without crowding out the actions.",
  covers: [
    "ChatHeader all parts",
    "ChatMessage avatar/time/actions",
    "ChatFrame",
    "ChatMessageList custom label",
    "long text",
  ],
  render: () => (
    <div className="workshop-composition">
      <ChatFrame>
        <ChatHeader
          eyebrow="Current project"
          title="Review the component's text, icons, dark surfaces, and narrow-screen interactions"
          description="The title and description wrap when space runs out without hiding the work context."
        >
          <ChatHeaderControls>
            <ChatHeaderStatus>
              <ChatStatus presence="waiting">Waiting for review</ChatStatus>
            </ChatHeaderStatus>
            <ChatHeaderActions>
              <IconButton aria-label="View conversation information" data-message-info>
                <Icon name="eye" />
              </IconButton>
            </ChatHeaderActions>
          </ChatHeaderControls>
        </ChatHeader>
        <ChatMessageList aria-label="Component review sample messages">
          <ChatMessage
            role="assistant"
            author="Assistant handling the component review"
            timestamp="09:41"
          >
            <ChatMessageAvatar>
              <AssistantMark />
            </ChatMessageAvatar>

            <p>
              The title, author, and actions must keep the reading order together. Longer paths
              should also stay inside the current container:
            </p>
            <p>
              packages/meowtail/stories/review-of-typography-and-component-interaction-states.tsx
            </p>
            <ChatMessageActionGroup>
              <ChatMessageActions>
                <Button variant="quiet" size="small" data-message-action="Marked this reply.">
                  Mark reply
                </Button>
                <IconButton aria-label="Reply details" data-message-info>
                  <Icon name="eye" />
                </IconButton>
                <Button variant="quiet" size="small" disabled>
                  Waiting for check results
                </Button>
              </ChatMessageActions>
            </ChatMessageActionGroup>
          </ChatMessage>
          <ChatMessage
            role="assistant"
            author="Assistant handling the component review"
            continuation
            timestamp="09:42"
          >
            <ChatMessageAvatar>
              <AssistantMark />
            </ChatMessageAvatar>
            Continues the previous reply in the same column: the avatar slot stays but goes blank,
            and the author line keeps the turn attributed.
          </ChatMessage>
          <ChatMessage role="user" author="You" timestamp="09:43">
            <ChatMessageAvatar>
              <Icon name="user-round" />
            </ChatMessageAvatar>
            Keep the relationship between input, messages, and attachments, and make sure long
            content stays fully readable.
          </ChatMessage>
          <ChatMessage role="assistant" author="Assistant" timestamp="09:44">
            <p>
              The check record is ready. You can review the suggestion first and then decide whether
              to adopt it, or keep the record and handle it later.
            </p>
            <ChatMessageActionGroup>
              <ChatMessageActions>
                <Button data-message-action="Opened the local suggestion sample.">
                  Review suggestion
                </Button>
                <Button variant="outline" data-message-action="Opened the local diff sample.">
                  View diff
                </Button>
                <button
                  type="button"
                  data-message-action="Kept the check record; you can come back later"
                >
                  Handle later
                </button>
              </ChatMessageActions>
            </ChatMessageActionGroup>
          </ChatMessage>
        </ChatMessageList>
      </ChatFrame>
      <ChatHeader title="Compact conversation with a title only" />
      <Note role="status" data-message-feedback>
        Actions only report back to the local sample.
      </Note>
    </div>
  ),
  setup({ root, onCleanup }) {
    const click = (event: Event) => {
      const target = (event.target as Element).closest<HTMLElement>(
        "[data-message-action], [data-message-info]",
      );
      if (target)
        root.querySelector("[data-message-feedback]")!.textContent =
          target.dataset.messageAction ??
          "This is a component review sample with no real conversation data.";
    };
    root.addEventListener("click", click);
    onCleanup(() => root.removeEventListener("click", click));
  },
});

export const ComposerRecoveryStory = defineStory({
  id: "composer-recovery",
  title: "Chat Composer · Sending, failure and recovery",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatComposer",
  variant: "Sending and recovery",
  description:
    "Send the draft, then use the buttons to play out a failure or a success. You can keep writing while a send is pending, and what you sent stays separate from what you are editing.",
  covers: [
    "ChatComposer value/placeholder/hint/submitLabel/submitDisabled",
    "onInput/onSubmit",
    "pending/error/recovery",
    "long hint",
  ],
  render: () => {
    const initialDraft =
      "Check component states in light and dark themes, and keep this input I am editing.";
    const phase = signal<"editing" | "pending" | "result">("editing");
    const draft = signal(initialDraft);
    const submitted = signal("No content submitted yet.");
    const feedback = signal("Waiting for submission. Local demo only.");
    const recovery = createButtonController();
    let composer: HTMLFormElement | undefined;
    const focusDraft = () =>
      (composer?.elements.namedItem("message") as HTMLTextAreaElement | null)?.focus();
    const submit = (event: SubmitEvent) => {
      event.preventDefault();
      if (phase.value !== "editing") return;
      if (!draft.value.trim()) {
        feedback.value = "Enter the check request first.";
        focusDraft();
        return;
      }
      submitted.value = `This submission: ${draft.value}`;
      phase.value = "pending";
      feedback.value =
        "Accepted the local send simulation and waiting for a result. You can keep editing the next draft.";
    };
    const edit = (text: string) => {
      draft.value = text;
      feedback.value =
        phase.value === "editing"
          ? "Editing; the latest changes have not been submitted."
          : "Editing the latest draft; the previously submitted content is unchanged, and you can submit again after the result or recovery.";
    };
    const receive = (result: "failure" | "success") => {
      phase.value = "result";
      feedback.value =
        result === "failure"
          ? "Simulated connection failure. Not completed yet; you can recover and retry."
          : "The local check sample completed; you can keep editing.";
      queueMicrotask(() => recovery.focus());
    };
    const restore = () => {
      phase.value = "editing";
      feedback.value = "Recovered; the input is unchanged.";
      focusDraft();
    };
    return (
      <div className="workshop-composition">
        <ChatComposer
          labels={{ submit: "Submit check" }}
          ref={(element: HTMLFormElement) => {
            composer = element;
          }}
          value={draft}
          submitDisabled={derived(() => phase.value !== "editing")}
          onValueChange={edit}
          onSubmit={submit}
        >
          <ChatComposerHint id="recovery-hint">
            Local send simulation: you can keep writing while waiting, and the latest draft is not
            cleared.
          </ChatComposerHint>

          <IconButton aria-label="Attachments not available yet" disabled>
            <Icon name="plus" />
          </IconButton>
        </ChatComposer>
        <Note data-composer-submitted>{submitted}</Note>
        <div className="workshop-row">
          <Button
            variant="outline"
            disabled={derived(() => phase.value !== "pending")}
            onAction={() => receive("failure")}
          >
            Simulate failure
          </Button>
          <Button
            variant="outline"
            disabled={derived(() => phase.value !== "pending")}
            onAction={() => receive("success")}
          >
            Simulate success
          </Button>
          <Button
            variant="quiet"
            controller={recovery}
            disabled={derived(() => phase.value !== "result")}
            onAction={restore}
          >
            Recover and keep editing
          </Button>
        </div>
        <Note role="status" data-composer-feedback>
          {feedback}
        </Note>
      </div>
    );
  },
});

export const ExecutionDetailsStory = defineStory({
  id: "execution-details",
  title: "Chat Tool Call · States and expandable details",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatToolCall",
  variant: "Execution and evidence",
  description:
    "Running, done, waiting and failed, each as a plain row and as a row whose details expand.",
  covers: [
    "ChatToolCall running/complete/waiting/error × collapsible",
    "ChatProcess open/closed",
    "ChatSources open/closed/custom label/no description/empty",
  ],
  render: () => (
    <div className="workshop-composition">
      <ChatProcess summary="Expanded check evidence" open>
        <p>
          This content shows only component states; it does not mean a real project was checked.
        </p>
      </ChatProcess>
      <ChatProcess summary="Supporting process you expand when needed">
        <p>Tab to the heading, then use Enter or Space to expand and the same keys to collapse.</p>
      </ChatProcess>
      {(["running", "success", "waiting", "error"] as const).map((state) => (
        <section className="workshop-section" aria-label={`${state} execution state`}>
          <ChatToolCall icon="list-checks" tool={`Component check · ${state}`} status={state}>
            <ChatToolCallDetail>The plain carrier shows the evidence directly.</ChatToolCallDetail>
          </ChatToolCall>
          <ChatToolCall
            icon="list-checks"
            tool={`Expand the full check details and follow-up notes for ${state}`}
            status={state}
            collapsible
          >
            <ChatToolCallDetail>
              The summary and details belong to the same execution.
            </ChatToolCallDetail>

            <p>
              Continue checking how the long path
              packages/meowtail/src/theme/components-and-conversation-state-review.ts is displayed.
            </p>
          </ChatToolCall>
        </section>
      ))}
      <ChatSources
        open
        items={[
          {
            title: "Apple's typography roles on desktop and the boundary of local Web adaptation",
            url: "https://developer.apple.com/design/human-interface-guidelines/typography",
            description:
              "Source titles and descriptions can wrap; opening the link leaves the local sample.",
          },
          {
            title: "Source without a supporting description",
            url: "https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html",
          },
        ]}
      >
        Design evidence
      </ChatSources>
      <ChatSources items={[]} />
    </div>
  ),
});

export const ExecutionWorkflowStory = defineStory({
  id: "execution-workflow",
  title: "Chat Tool Call · Inside a reply with progress and results",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatToolCall",
  variant: "Execution within a conversation",
  description:
    "A reply that runs commands: collapsed rows say what was done, expanded rows show the command and its output, and running, waiting and failed rows each say where things stand.",
  covers: [
    "ChatToolCall concrete task and result",
    "running/complete/waiting/error",
    "collapsed and initially open",
    "long command/output on narrow viewport",
    "ChatProcess grouped execution",
  ],
  render: () => (
    <ChatFrame>
      <ChatMessageList aria-label="Order summary fix sample">
        <ChatMessage role="user" author="You">
          Fix how the order summary handles special SKUs, add regression tests, and update the
          changelog.
        </ChatMessage>
        <ChatMessage role="assistant" author="Assistant">
          <p>
            I'll check the summary logic first, then review the test results for special key names
            and empty orders.
          </p>
          <ChatProcess summary="Checks and changes · 3 items" open>
            <ChatToolCall
              icon="file-text"
              tool="Read the order summary and tests"
              status="success"
              collapsible
            >
              <p>
                Read <code>orders.ts</code> and <code>orders.test.ts</code>. The summary object uses
                a plain object, so <code>__proto__</code> and <code>constructor</code> hit prototype
                properties.
              </p>
            </ChatToolCall>
            <ChatToolCall
              icon="file-text"
              tool="Fix the summary for special SKUs"
              status="success"
              collapsible
            >
              <p>
                Store SKU counts with <code>Object.create(null)</code> while keeping the existing
                return fields. Added regression tests for special key names and updated{" "}
                <code>CHANGELOG.md</code>.
              </p>
            </ChatToolCall>
            <ChatToolCall
              icon="terminal"
              tool="Run the order summary tests"
              status="success"
              collapsible
              open
            >
              <pre>
                <code>{`$ bun test orders.test.ts

✓ empty orders return zero counts
✓ counts only paid orders
✓ merges quantities for duplicate SKUs
✓ supports __proto__, constructor, toString

4 pass · 0 fail · 10 expect calls
Exit code 0`}</code>
              </pre>
            </ChatToolCall>
          </ChatProcess>
          <p>
            The fix and regression tests are complete. Expand the process to check the change
            evidence and test output.
          </p>
        </ChatMessage>
        <ChatMessage role="assistant" author="Assistant" continuation>
          <ChatToolCall
            icon="file-text"
            tool="Check component library types"
            status="running"
            collapsible
            open
          >
            <ChatToolCallDetail>Started checking Meowtail; no final result yet.</ChatToolCallDetail>

            <pre>
              <code>{`$ bun run --filter meowtail typecheck
Checking packages/meowtail/src/chat/tool-call.tsx`}</code>
            </pre>
          </ChatToolCall>
          <ChatToolCall
            icon="terminal"
            tool="Install project dependencies"
            status="waiting"
            collapsible
          >
            <ChatToolCallDetail>
              Waiting for permission to access the dependency repository; nothing installed yet.
            </ChatToolCallDetail>

            <p>
              <code>bun install</code> needs to download the missing dependencies. During the wait,
              file changes that are already done are kept.
            </p>
          </ChatToolCall>
          <ChatToolCall
            icon="terminal"
            tool="Check formatting across the repository"
            status="error"
            collapsible
            open
          >
            <pre>
              <code>{`$ bun run format:check
[warn] packages/meowtail/stories/conversation/long-running-execution-and-recovery.stories.tsx
[warn] Code style issues found in the above file.
Exit code 1`}</code>
            </pre>
            <p>
              The format check did not pass; this result is not a typecheck or test failure. Recheck
              after fixing the formatting.
            </p>
          </ChatToolCall>
        </ChatMessage>
      </ChatMessageList>
    </ChatFrame>
  ),
});

export const AttachmentScaleStory = defineStory({
  id: "attachment-scales",
  title: "Chat Attachments · Unusual ratios and missing details",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "ChatAttachments",
  variant: "Ratios and missing information",
  description:
    "Very wide images, very tall images and files without a known size each get a seat that fits them.",
  covers: [
    "ChatAttachments image/file",
    "host download callback/default link",
    "wide/tall image",
    "zero/KB/MB/unknown size",
    "long filename",
    "empty list/custom label",
  ],
  render: () => {
    const downloadFeedback = signal("Host download callback sample; no service is connected.");
    return (
      <div className="workshop-composition">
        <ChatAttachments
          aria-label="Image ratio samples"
          items={[
            {
              id: "wide",
              name: "wide-structure-diagram.svg",
              mediaType: "image/svg+xml",
              url:
                "data:image/svg+xml," +
                encodeURIComponent(
                  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="120" viewBox="0 0 600 120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0e7ff"/><stop offset="1" stop-color="#fae8ff"/></linearGradient></defs><rect width="600" height="120" fill="url(#bg)"/><text x="300.0" y="60.0" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif" font-size="22" font-weight="500" fill="#4f46e5" fill-opacity="0.7">600 × 120</text></svg>',
                ),
            },
            {
              id: "tall",
              name: "tall-structure-diagram.svg",
              mediaType: "image/svg+xml",
              url:
                "data:image/svg+xml," +
                encodeURIComponent(
                  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="360" viewBox="0 0 120 360"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0e7ff"/><stop offset="1" stop-color="#fae8ff"/></linearGradient></defs><rect width="120" height="360" fill="url(#bg)"/><text x="60.0" y="180.0" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="500" fill="#4f46e5" fill-opacity="0.7">120 × 360</text></svg>',
                ),
            },
          ]}
        />
        <ChatAttachments
          aria-label="File size samples"
          items={[
            {
              id: "zero",
              name: "empty.txt",
              mediaType: "text/plain",
              sizeBytes: 0,
              url: "data:text/plain,",
            },
            {
              id: "kb",
              name: "component-design-language-and-all-interaction-state-check-records-with-follow-up-change-suggestions.md",
              mediaType: "text/markdown",
              sizeBytes: 2860,
              url: "data:text/plain,Example",
            },
            {
              id: "mb",
              name: "reference.pdf",
              mediaType: "application/pdf",
              sizeBytes: 1572864,
              url: "data:text/plain,Fixture%20metadata%20only",
            },
            {
              id: "unknown",
              name: "size-not-provided.txt",
              mediaType: "text/plain",
              url: "data:text/plain,Unknown%20size",
            },
          ]}
        />
        <Note>
          File sizes are fixed display data and do not claim to match the actual byte count of the
          downloaded content.
        </Note>
        <ChatAttachments
          aria-label="Host download callback sample"
          items={[
            {
              id: "host-download",
              name: "protected-document.txt",
              mediaType: "text/plain",
              url: "data:text/plain,Host%20download%20example",
              onDownload: () =>
                downloadFeedback.set("The host took over the download; local sample only."),
            },
          ]}
        />
        <Note role="status" data-attachment-download-feedback>
          {downloadFeedback}
        </Note>
        <ChatAttachments aria-label="No attachments" items={[]} />
      </div>
    );
  },
});
