import { defineJsonComponent, jsonSchema as s } from "meowjsx/json";
import { AssistantView } from "../../chat/assistant";
import type { AssistantViewProps } from "../../chat/assistant-types";
import { activity, choice, draft, message, question, work } from "../schemas";
import { action, binding, changeSource, value } from "./shared";

/** JSON admission metadata for the existing AssistantView component. */
export const assistantJsonDefinition = /* @__PURE__ */ defineJsonComponent<AssistantViewProps>(
  AssistantView,
  {
    title: value(s.string()),
    description: value(s.string()),
    messages: { ...binding(s.array(message)), required: true },
    readState: binding(s.enum("ready", "loading", "error")),
    readFeedback: binding(s.string()),
    activity: binding(s.optional(activity)),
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
  },
);
