import { jsonSchema as s, type JsonSchema } from "meowjsx/json";
import type { AssistantDraft, AssistantMessagePart } from "../chat/assistant-types";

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
export { activity, attachment, choice, draft, message, part, question, work, workStatus };
