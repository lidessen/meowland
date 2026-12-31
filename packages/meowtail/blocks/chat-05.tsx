import { Fragment, h, keyed, type ComponentRenderContext } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  ChatProcess,
  ComposerPanel,
  Message,
  PromptInputSubmitContent,
  Reasoning,
  Tool,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { Markdown } from "meowtail/content";
import { Stack, Status, Text } from "meowtail";
import { ReleaseChatFrame } from "./release-chat";
import { ReleaseDraft } from "./release-draft";

function answer(question: string) {
  if (/permission|shared|AT-268/i.test(question))
    return "AT-268 has no confirmed date. Only workspace search and CSV exports ship Thursday. The draft suggestion keeps those timelines separate.";
  if (/csv|export|AT-252/i.test(question))
    return "AT-252 keeps the saved view’s column order in CSV exports. Reopen the view before exporting to verify the order persists.";
  if (/search|AT-241/i.test(question))
    return "AT-241 adds workspace-wide search. Each result includes its project path so readers can tell similarly named pages apart.";
  if (/when|date|rollout|thursday/i.test(question))
    return "Thursday covers workspace search and CSV exports. The team is still reviewing the date for shared views.";
  return "This local example can answer questions about search, CSV exports and shared-view permissions from the Atlas 2.4 release files.";
}

/** Local source data and simulated replies. The host supplies real activity and delivery. */
export function Chat05(_props: {}, context: ComponentRenderContext) {
  const draft = signal("");
  const followups = signal<readonly { id: number; text: string }[]>([]);
  const pending = signal<number | undefined>(undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  context.onCleanup(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
  return (
    <ReleaseChatFrame
      status={<Status status="success">Draft ready</Status>}
      document={<ReleaseDraft />}
      footer={
        <ComposerPanel
          labels={{ input: "Message", submit: "Send message" }}
          placeholder="Ask about this release"
          value={draft}
          onValueChange={(value) => {
            draft.value = value;
          }}
          submitDisabled={derived(() => !draft.value.trim() || pending.value !== undefined)}
          submitOn="enter"
          onSubmit={(event) => {
            event.preventDefault();
            const text = draft.value.trim();
            if (!text || pending.value !== undefined) return;
            const id = followups.value.length + 1;
            pending.value = id;
            followups.value = [...followups.value, { id, text }];
            draft.value = "";
            timer = setTimeout(() => {
              pending.value = undefined;
            }, 1000);
          }}
        >
          <PromptInputSubmitContent>
            <Icon name="arrow-up" />
          </PromptInputSubmitContent>
        </ComposerPanel>
      }
    >
      <Message role="user" author="You" timestamp="10:14">
        <Text>
          Draft the Atlas 2.4 announcement. Highlight what’s changing for customers and flag
          anything uncertain.
        </Text>
      </Message>
      <Message role="assistant" author="Assistant" timestamp="10:15" surface="none">
        <Stack gap="section">
          <ChatProcess summary="Reviewed 3 changes in 2 files" open>
            <Stack gap="group">
              <Reasoning
                activity="Reviewing the release scope"
                doneActivity="Reviewed the release scope"
                text="Start with customer-visible changes. Check each release item against the rollout schedule before including a date."
              />
              <Tool
                density="row"
                tool="Search"
                summary="Merged changes · Atlas 2.4"
                status="success"
                duration="1.2s"
                collapsible
                output={
                  "AT-241  Workspace search\nAT-252  CSV column order\nAT-268  Shared-view permissions"
                }
              />
              <Tool
                density="row"
                tool="Read"
                summary="docs/releases/atlas-2.4.md"
                status="success"
                duration="0.4s"
                collapsible
                output={
                  "Workspace search shows the full project path.\nCSV exports preserve saved column order.\nShared views have new permissions."
                }
              />
              <Tool
                density="row"
                tool="Read"
                summary="docs/releases/rollout.md"
                status="success"
                duration="0.3s"
                collapsible
                output="Workspace search and exports ship Thursday. The permissions rollout date is pending review."
              />
              <Reasoning
                activity="Checking dates"
                doneActivity="Checked rollout dates"
                text="Search and CSV exports share a release date. Shared views have a separate rollout, so the announcement needs a separate note."
              />
            </Stack>
          </ChatProcess>
          <Markdown
            text={
              "The draft covers **workspace search** and **CSV exports**. Both ship Thursday.\n\nShared-view permissions are still under review. I suggested a separate note so readers won’t expect that change on Thursday."
            }
          />
        </Stack>
      </Message>
      {keyed(
        followups,
        (item) => item.id,
        (item) => {
          const active = derived(() => pending.value === item.value.id);
          return (
            <Fragment>
              <Message role="user" author="You">
                <Text>{item.value.text}</Text>
              </Message>
              <Message role="assistant" author="Assistant" surface="none">
                <Stack gap="group">
                  <Reasoning
                    active={active}
                    activity="Checking release files"
                    doneActivity="Checked release files"
                    text="Comparing the release summary with the current rollout schedule."
                  />
                  <div hidden={active}>
                    <Text>{answer(item.value.text)}</Text>
                  </div>
                </Stack>
              </Message>
            </Fragment>
          );
        },
      )}
    </ReleaseChatFrame>
  );
}
