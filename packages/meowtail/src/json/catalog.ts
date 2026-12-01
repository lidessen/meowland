import {
  defineJsonComponent,
  jsonSchema as s,
  type JsonComponentDefinition,
  type JsonSchema,
} from "meowjsx/json";
import { AssistantView } from "../chat/assistant";
import type {
  AssistantViewProps,
  AssistantDraft,
  AssistantMessagePart,
} from "../chat/assistant-types";
import { Button, type ButtonProps } from "../components/button";
import { Input, inputTypes, type InputProps } from "../components/input";
import { Stack } from "../components/stack";

const optional = s.optional;
const workStatus = s.enum(
  "queued",
  "running",
  "waiting",
  "success",
  "returned",
  "warning",
  "error",
  "canceled",
  "idle",
  "unknown",
);
const attachment = s.object({
  id: s.string(),
  name: s.string(),
  url: s.string(),
  mediaType: s.string(),
  sizeBytes: optional(s.number()),
});
const step = s.object({
  id: s.string(),
  title: s.string(),
  description: optional(s.string()),
  statusText: optional(s.string()),
  status: optional(workStatus),
});
const steps = s.array(step);
const taskProgress = s.object({ value: s.number(), max: s.number(), label: s.string() });
const part = s.union(
  s.object({ id: s.string(), kind: s.enum("text"), text: s.string() }),
  s.object({
    id: s.string(),
    kind: s.enum("code"),
    code: s.string(),
    language: optional(s.string()),
  }),
  s.object({
    id: s.string(),
    kind: s.enum("process"),
    title: s.string(),
    status: optional(workStatus),
    statusText: optional(s.string()),
    steps,
    defaultOpen: optional(s.boolean()),
  }),
  s.object({ id: s.string(), kind: s.enum("attachments"), items: s.array(attachment) }),
  s.object({
    id: s.string(),
    kind: s.enum("tool"),
    label: s.string(),
    summary: optional(s.string()),
    status: optional(workStatus),
    statusLabel: optional(s.string()),
    input: optional(s.string()),
    output: optional(s.string()),
    outputSummary: optional(s.string()),
    maxLines: optional(s.number()),
    defaultOpen: optional(s.boolean()),
    canRetry: optional(s.boolean()),
    canCancel: optional(s.boolean()),
    retryDisabled: optional(s.boolean()),
    cancelDisabled: optional(s.boolean()),
  }),
  s.object({
    id: s.string(),
    kind: s.enum("task"),
    title: s.string(),
    status: workStatus,
    statusLabel: optional(s.string()),
    description: optional(s.string()),
    executionText: optional(s.string()),
    replyText: optional(s.string()),
    progress: optional(taskProgress),
    steps: optional(steps),
  }),
) satisfies JsonSchema<AssistantMessagePart>;
const message = s.object({
  id: s.string(),
  role: s.enum("user", "assistant", "system", "tool"),
  author: s.string(),
  timestamp: optional(s.string()),
  status: optional(s.enum("complete", "streaming", "error", "pending")),
  parts: s.array(part),
});
const draft = s.object({
  text: s.string(),
  attachments: s.array(attachment),
}) satisfies JsonSchema<AssistantDraft>;
const activity = s.object({
  title: s.string(),
  statusText: s.string(),
  status: optional(workStatus),
  description: optional(s.string()),
  steps: optional(steps),
});
const work = s.object({
  id: s.string(),
  title: s.string(),
  summary: optional(s.string()),
  statusText: s.string(),
  status: optional(workStatus),
  executionText: optional(s.string()),
  replyText: optional(s.string()),
  detail: optional(s.string()),
  readState: optional(s.enum("ready", "loading", "error", "unavailable")),
  feedback: optional(s.string()),
  steps: optional(steps),
});
const question = s.object({
  id: s.string(),
  title: s.string(),
  description: optional(s.string()),
  options: optional(s.array(s.object({ value: s.string(), label: s.string() }))),
  state: s.enum("open", "submitting", "answered", "unavailable"),
  feedback: optional(s.string()),
});
const choice = s.object({ value: s.string(), label: s.string(), disabled: optional(s.boolean()) });

/** Serializable data only. Local File objects and attachment callbacks stay in the JSX host API. */
export const assistantJsonSchemas = Object.freeze({
  attachment,
  step,
  part,
  message,
  draft,
  activity,
  work,
  question,
  choice,
  workStatus,
  taskProgress,
});
const value = <T>(schema: JsonSchema<T>) => ({ kind: "value" as const, schema });
const binding = <T>(schema: JsonSchema<T>) => ({
  kind: "value" as const,
  schema,
  bindable: true as const,
});
const action = <const S extends readonly JsonSchema<unknown>[]>(...args: S) => ({
  kind: "action" as const,
  args,
});

const changeSource = s.enum(
  "mouse",
  "touch",
  "pen",
  "keyboard",
  "virtual",
  "programmatic",
  "agent",
);

const assistant = defineJsonComponent<AssistantViewProps>(AssistantView, {
  title: value(s.string()),
  description: value(s.string()),
  messages: { ...binding(s.array(message)), required: true },
  readState: binding(s.enum("ready", "loading", "error")),
  readFeedback: binding(s.string()),
  activity: binding(optional(activity)),
  work: binding(s.array(work)),
  questions: binding(s.array(question)),
  draft: binding(draft),
  defaultDraft: value(draft),
  readOnly: value(s.boolean()),
  allowAttachments: { kind: "value", schema: s.enum(false), default: false },
  onDraftChange: {
    ...action(
      s.object({
        value: draft,
        reason: s.enum(
          "input-edit",
          "suggestion-accept",
          "imperative",
          "attachment-add",
          "attachment-remove",
          "submit-accepted",
        ),
        source: changeSource,
      }),
    ),
    mapArgs: (next, { reason, source }) => [{ value: next, reason, source }],
  },
  onSubmit: action(draft),
  disabled: binding(s.boolean()),
  disabledReason: binding(s.string()),
  models: binding(s.array(choice)),
  model: binding(s.string()),
  onModelChange: {
    ...action(
      s.object({
        value: s.string(),
        reason: s.enum("item-press", "arrow-key", "imperative"),
        source: changeSource,
      }),
    ),
    mapArgs: (next, { reason, source }) => [{ value: next, reason, source }],
  },
  reasoningOptions: binding(s.array(choice)),
  reasoning: binding(s.string()),
  onReasoningChange: {
    ...action(
      s.object({
        value: s.string(),
        reason: s.enum("item-press", "arrow-key", "imperative"),
        source: changeSource,
      }),
    ),
    mapArgs: (next, { reason, source }) => [{ value: next, reason, source }],
  },
  onAnswer: action(s.string(), s.string()),
  onDismissQuestion: action(s.string()),
  onToolAction: action(s.string(), s.string(), s.enum("retry", "cancel")),
  onRefreshWork: action(s.string()),
  onLoadOlder: action(),
  loadingOlder: binding(s.boolean()),
  className: value(s.string()),
});

const button = defineJsonComponent<ButtonProps>(Button, {
  variant: value(s.enum("solid", "soft", "outline", "quiet")),
  tone: value(s.enum("neutral", "accent", "danger")),
  size: value(s.enum("small", "default", "large")),
  className: value(s.string()),
  disabled: binding(s.boolean()),
  onAction: {
    ...action(
      s.object({
        value: s.enum(null),
        reason: s.enum("action-press", "imperative"),
        source: changeSource,
      }),
    ),
    mapArgs: ({ reason, source }) => [{ value: null, reason, source }],
  },
});
const input = defineJsonComponent<InputProps>(Input, {
  type: value(s.enum(...inputTypes)),
  className: value(s.string()),
  value: binding(s.string()),
  defaultValue: value(s.string()),
  placeholder: value(s.string()),
  disabled: binding(s.boolean()),
  readOnly: binding(s.boolean()),
  onValueChange: {
    ...action(
      s.object({
        value: s.string(),
        reason: s.enum("input-edit", "imperative"),
        source: changeSource,
      }),
    ),
    mapArgs: (next, { reason, source }) => [{ value: next, reason, source }],
  },
});
const stack = defineJsonComponent(Stack, {
  gap: value(s.enum("none", "group", "section", "panel")),
  rowGap: value(s.enum("auto", "none", "group", "section", "panel")),
  columnGap: value(s.enum("auto", "none", "group", "section", "panel")),
  align: value(s.enum("start", "center", "end", "stretch", "baseline")),
  justify: value(s.enum("start", "center", "end", "between")),
  className: value(s.string()),
});

/** A finite catalog of the original public components, not an alternate UI implementation. */
export function createMeowtailCatalog(): ReadonlyMap<string, JsonComponentDefinition> {
  return new Map<string, JsonComponentDefinition>([
    ["AssistantView", assistant],
    ["Button", button],
    ["Input", input],
    ["Stack", stack],
  ]);
}
