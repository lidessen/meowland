import { h, type ComponentRenderContext } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Collapsible,
  CollapsibleSummary,
  Message,
  Stack,
  Status,
  Terminal,
  Text,
  Tool,
} from "meowtail";
import { ReleaseChatFrame } from "./release-chat";

const command =
  "bun run release:check --release atlas-2.4 --notes docs/releases/atlas-2.4.md --verify-links --verify-audience --output artifacts/atlas-2.4-release-check.json";
const failedOutput = [
  "Checking Atlas 2.4 release notes",
  "✓ Release summary found",
  "✓ Customer-facing changes identified",
  "✓ Workspace search and CSV export documented",
  "✗ Shared-view permissions rollout reference missing",
  "The permissions section needs a rollout reference before publishing.",
  "Check docs/releases/atlas-2.4.md and retry.",
].join("\n");
const passedOutput = [
  "Checking Atlas 2.4 release notes",
  "✓ Release summary found",
  "✓ Customer-facing changes identified",
  "✓ Shared-view permissions rollout reference confirmed",
  "Release check passed.",
].join("\n");

/** Inspect one local tool result and simulate a retry. */
export function Chat06(_props: {}, context: ComponentRenderContext) {
  const state = signal<"error" | "running" | "success">("error");
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  context.onCleanup(() => {
    if (retryTimer !== undefined) clearTimeout(retryTimer);
  });
  return (
    <ReleaseChatFrame
      status={
        <Status status={state}>
          {derived(() =>
            state.value === "error"
              ? "Review needed"
              : state.value === "running"
                ? "Retrying"
                : "Check passed",
          )}
        </Status>
      }
    >
      <Message role="user" author="You" timestamp="10:18">
        <Text>Check the Atlas 2.4 release notes before we send them for approval.</Text>
      </Message>
      <Message role="assistant" author="Assistant" timestamp="10:19" surface="none">
        <Stack gap="section">
          <Text>
            {derived(() =>
              state.value === "success"
                ? "The rollout reference is confirmed. The notes are ready for review."
                : state.value === "running"
                  ? "Checking the updated release notes…"
                  : "The release check needs a rollout reference for the shared-view permission change.",
            )}
          </Text>
          <Tool
            tool="Run"
            summary="Check Atlas 2.4 release notes"
            icon="terminal"
            status={state}
            statusLabel={derived(() =>
              state.value === "error"
                ? "Rollout reference missing"
                : state.value === "running"
                  ? "Checking release notes"
                  : "Rollout reference confirmed",
            )}
            collapsible
            open
            canRetry={derived(() => state.value === "error")}
            onRetry={() => {
              state.value = "running";
              retryTimer = setTimeout(() => {
                state.value = "success";
                retryTimer = undefined;
              }, 700);
            }}
          >
            <Stack gap="group">
              <Collapsible>
                <CollapsibleSummary>Command</CollapsibleSummary>
                <Terminal output={command} labels={{ content: "Command" }} />
              </Collapsible>
              <Collapsible open>
                <CollapsibleSummary>Output</CollapsibleSummary>
                <Terminal
                  wrap
                  output={derived(() =>
                    state.value === "success"
                      ? passedOutput
                      : state.value === "running"
                        ? "Checking release notes…"
                        : failedOutput,
                  )}
                  labels={{ content: "Output" }}
                />
              </Collapsible>
            </Stack>
          </Tool>
        </Stack>
      </Message>
    </ReleaseChatFrame>
  );
}
