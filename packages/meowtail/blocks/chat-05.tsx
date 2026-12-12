import { h, keyed } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  ChatProcess,
  ComposerPanel,
  Icon,
  Inline,
  Message,
  PromptInputSubmitContent,
  Reasoning,
  Stack,
  Status,
  Text,
  Tool,
} from "meowtail";
import { ReleaseChatFrame } from "./release-chat";

/** A locally stepped assistant transcript, with a working follow-up draft. */
export function Chat05() {
  const step = signal(0);
  const draft = signal("");
  const followups = signal<readonly { id: number; text: string }[]>([]);
  return (
    <ReleaseChatFrame
      status={
        <Status status={derived(() => (step.value < 3 ? "running" : "success"))}>
          {derived(() => (step.value < 3 ? "Preparing" : "Draft ready"))}
        </Status>
      }
      footer={
        <ComposerPanel
          labels={{ input: "Message", submit: "Send message" }}
          placeholder="Add a follow-up"
          value={draft}
          onValueChange={(value) => {
            draft.value = value;
          }}
          submitOn="enter"
          onSubmit={(event) => {
            event.preventDefault();
            const text = draft.value.trim();
            if (!text) return;
            followups.value = [...followups.value, { id: followups.value.length + 1, text }];
            draft.value = "";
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
          Draft release notes for Atlas 2.4. Highlight the changes customers will notice and flag
          anything that needs review.
        </Text>
      </Message>
      <Message role="assistant" author="Assistant" timestamp="10:15" surface="none">
        <Stack gap="group">
          <ChatProcess summary="Found 3 changes in 2 sources" open>
            <Stack gap="group">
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
                summary="docs/releases/rollout.md"
                status="success"
                duration="0.3s"
                collapsible
                output="Workspace search and exports ship Thursday. The permissions rollout date is pending review."
              />
            </Stack>
          </ChatProcess>
          <Reasoning
            activity="Reviewing the release scope"
            doneActivity="Reviewed the release scope"
            text="Start with customer-visible changes. Check the release summary for items that still need confirmation."
            active={derived(() => step.value === 0)}
          />
          <div hidden={derived(() => step.value < 1)}>
            <Tool
              tool="Read"
              summary="Atlas 2.4 release summary"
              status="success"
              icon="file-text"
              collapsible
              input="docs/releases/atlas-2.4.md"
              output={
                "New workspace search\nCSV export improvements\nUpdated permissions for shared views"
              }
            />
          </div>
          <div hidden={derived(() => step.value < 2)}>
            <Reasoning
              activity="Organizing the customer changes"
              doneActivity="Organized the customer changes"
              text="Group search and exports as improvements. Call out the permission change so the team can confirm its rollout wording."
              active={derived(() => step.value === 2)}
            />
          </div>
          <div hidden={derived(() => step.value < 3)}>
            <Text>
              Atlas 2.4 makes workspace search faster to use and improves CSV exports. Shared-view
              permissions have changed. Please confirm the rollout details before publishing.
            </Text>
          </div>
          <div hidden={derived(() => step.value >= 3)}>
            <Inline gap="group">
              <Button
                size="small"
                variant="outline"
                onClick={() => {
                  step.value = Math.min(step.value + 1, 3);
                }}
              >
                {derived(
                  () =>
                    ["Read release summary", "Continue reasoning", "Show draft"][step.value] ??
                    "Show draft",
                )}
              </Button>
              <Text variant="caption">{derived(() => `${step.value + 1} of 4`)}</Text>
            </Inline>
          </div>
        </Stack>
      </Message>
      {keyed(
        followups,
        (item) => item.id,
        (item) => (
          <Message role="user" author="You">
            <Text>{derived(() => item.value.text)}</Text>
          </Message>
        ),
      )}
    </ReleaseChatFrame>
  );
}
