import type { WorkStatus } from "../../src/components/status-dot";
import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Tool } from "../../src/chat/tool";
import { OutputBlock, OutputBlockTitle } from "../../src/components/output-block";

const state = signal<WorkStatus>("queued");
const output = signal<string | undefined>(undefined);
const flag = signal(true);
const tool = (
  <Tool
    tool={signal("Read")}
    status={state}
    statusLabel={signal("Waiting for approval")}
    input="data"
    output={output}
    outputSummary={signal("No public reply sent")}
    canRetry={flag}
    canCancel={flag}
    retryDisabled={flag}
    cancelDisabled={flag}
    onRetry={() => {}}
    onCancel={() => {}}
    collapsible
    labels={{ retry: "Try again" }}
  />
);
const block = (
  <OutputBlock rows={signal<readonly string[]>(["one"])} copyText={signal("one")} wrap>
    <OutputBlockTitle>{"Result"}</OutputBlockTitle>
  </OutputBlock>
);
// @ts-expect-error Tool payloads are inert text, not executable or raw HTML objects.
const invalidPayload = <Tool tool="Read" output={{ html: "<b>unsafe</b>" }} />;
// @ts-expect-error Execution state is a finite display contract.
const invalidState = <Tool tool="Read" status="not-replied" />;
void tool;
void block;
void invalidPayload;
void invalidState;
